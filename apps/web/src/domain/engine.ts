// Игровой движок «Мафия: Тёмные улицы» — чистые функции над GameState.
// Все функции, меняющие состояние, ожидают получить «владеющую» копию (structuredClone).
import {
  LobbyConfig, Player, GameState, NightAction, NightIntent,
  RoleKey, Side, Winner, CheckResult,
} from './types'

// ---------- Роли ----------
export interface RoleDef {
  key: RoleKey
  side: Side
  /** порядок ночного хода (меньше = раньше); null = без ночного действия */
  nightOrder: number | null
  action: NightAction | null
  bank: 'core' | 'extended' | 'chaos'
}

export const ROLES: Record<RoleKey, RoleDef> = {
  civilian:  { key: 'civilian',  side: 'town',   nightOrder: null, action: null,    bank: 'core' },
  sheriff:   { key: 'sheriff',   side: 'town',   nightOrder: 30,   action: 'check', bank: 'core' },
  doctor:    { key: 'doctor',    side: 'town',   nightOrder: 60,   action: 'heal',  bank: 'core' },
  commissar: { key: 'commissar', side: 'town',   nightOrder: 35,   action: 'check', bank: 'extended' },
  mafia:     { key: 'mafia',     side: 'mafia',  nightOrder: 50,   action: 'kill',  bank: 'core' },
  don:       { key: 'don',       side: 'mafia',  nightOrder: 20,   action: 'check', bank: 'extended' },
  putana:    { key: 'putana',    side: 'mafia',  nightOrder: 10,   action: 'block', bank: 'chaos' },
  kamikaze:  { key: 'kamikaze',  side: 'mafia',  nightOrder: null, action: null,    bank: 'chaos' },
  maniac:    { key: 'maniac',    side: 'maniac', nightOrder: 45,   action: 'kill',  bank: 'extended' },
  werewolf:  { key: 'werewolf',  side: 'maniac', nightOrder: 40,   action: 'kill',  bank: 'chaos' },
  lover:     { key: 'lover',     side: 'town',   nightOrder: null, action: null,    bank: 'extended' },
}

export const ROLE_KEYS = Object.keys(ROLES) as RoleKey[]

// ---------- RNG (mulberry32) ----------
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------- Баланс / автосостав ----------
export function defaultRoleCounts(playerCount: number): Record<RoleKey, number> {
  const counts = Object.fromEntries(ROLE_KEYS.map(k => [k, 0])) as Record<RoleKey, number>
  if (playerCount < 6) {
    counts.mafia = 1; counts.sheriff = 1; counts.doctor = 1; counts.civilian = playerCount - 3
    return counts
  }
  const mafia = Math.min(4, Math.max(1, Math.floor((playerCount - 1) / 4)))
  counts.mafia = mafia - (playerCount >= 9 ? 1 : 0) // один из них — Дон
  if (playerCount >= 9) counts.don = 1
  counts.sheriff = 1
  counts.doctor = 1
  const assigned = Object.values(counts).reduce((a, b) => a + b, 0)
  counts.civilian = playerCount - assigned
  return counts
}

export function sportRoleCounts(playerCount: number): Record<RoleKey, number> {
  // Спортивный пресет: строго классика без дополнений
  const counts = Object.fromEntries(ROLE_KEYS.map(k => [k, 0])) as Record<RoleKey, number>
  const mafia = Math.min(4, Math.max(1, Math.floor((playerCount - 1) / 4)))
  counts.mafia = mafia
  counts.sheriff = 1
  counts.doctor = 1
  const assigned = Object.values(counts).reduce((a, b) => a + b, 0)
  counts.civilian = playerCount - assigned
  return counts
}

// ---------- Создание партии ----------
export function createGame(
  config: LobbyConfig,
  names: string[],
  roleCounts?: Record<RoleKey, number>,
  seed?: number,
): GameState {
  const counts = roleCounts ?? defaultRoleCounts(names.length)
  const rng = mulberry32(seed ?? (Date.now() & 0xffffffff))

  const deck: RoleKey[] = []
  for (const key of ROLE_KEYS) for (let i = 0; i < (counts[key] ?? 0); i++) deck.push(key)
  while (deck.length < names.length) deck.push('civilian')
  if (deck.length > names.length) deck.length = names.length
  // тасование Фишера–Йейтса
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }

  // влюблённые: связываем первую встретившуюся пару
  const loverIdx = deck.map((r, i) => (r === 'lover' ? i : -1)).filter(i => i >= 0)
  const players: Player[] = names.map((name, i) => ({
    id: i, name, role: deck[i], alive: true, loverId: null,
  }))
  if (loverIdx.length >= 2) {
    players[loverIdx[0]].loverId = loverIdx[1]
    players[loverIdx[1]].loverId = loverIdx[0]
  }

  const state: GameState = {
    config,
    phase: 'night',
    day: 1,
    players,
    nightQueue: [],
    nightCursor: 0,
    nightActions: [],
    checks: {},
    votes: {},
    events: [{ id: 1, day: 1, key: 'game.started' }],
    winner: null,
    coinsEarned: 0,
    lastWords: [],
    voteResult: null,
    rngState: (seed ?? Date.now()) >>> 0,
  }
  beginNight(state)
  return state
}

function nextRng(state: GameState): number {
  state.rngState = (Math.imul(state.rngState, 1664525) + 1013904223) >>> 0
  return state.rngState / 4294967296
}

function pushEvent(state: GameState, key: string, params?: Record<string, string | number>) {
  const id = state.events.length + 1
  state.events.push({ id, day: state.day, key, params })
}

// ---------- Ночь ----------
export function beginNight(state: GameState) {
  state.phase = 'night'
  state.votes = {}
  state.voteResult = null
  state.nightActions = []
  state.checks = {}
  state.nightQueue = state.players
    .filter(p => p.alive && ROLES[p.role].nightOrder !== null)
    .sort((a, b) => (ROLES[a.role].nightOrder ?? 99) - (ROLES[b.role].nightOrder ?? 99))
    .map(p => p.id)
  state.nightCursor = 0
  pushEvent(state, 'night.falls', { day: state.day })
}

export function currentNightActor(state: GameState): Player | null {
  if (state.nightCursor >= state.nightQueue.length) return null
  const id = state.nightQueue[state.nightCursor]
  return state.players.find(p => p.id === id) ?? null
}

export function submitNightAction(
  state: GameState,
  action: NightIntent['action'],
  targetId: number | null,
) {
  const actor = currentNightActor(state)
  if (!actor) return
  state.nightActions.push({ actorId: actor.id, role: actor.role, action, targetId: action === 'skip' ? null : targetId })
  state.nightCursor += 1
  if (state.nightCursor >= state.nightQueue.length) resolveNight(state)
}

/** применить цепочку смертей: камикадзе → влюблённые; вызывается после любых смертей */
function applyDeathChains(state: GameState, deadIds: number[]) {
  const dead = new Set(deadIds)
  // камикадзе: каждый погибший камикадзе забирает случайного живого
  for (const id of [...dead]) {
    const p = state.players[id]
    if (p && p.role === 'kamikaze') {
      const candidates = state.players.filter(q => q.alive && !dead.has(q.id))
      if (candidates.length > 0) {
        const victim = candidates[Math.floor(nextRng(state) * candidates.length)]
        victim.alive = false
        dead.add(victim.id)
        pushEvent(state, 'kamikaze.boom', { name: victim.name })
      }
    }
  }
  // влюблённые: смерть одного убивает другого
  for (const id of [...dead]) {
    const p = state.players[id]
    if (p?.loverId != null && !dead.has(p.loverId)) {
      const partner = state.players[p.loverId]
      if (partner.alive) {
        partner.alive = false
        dead.add(partner.id)
        pushEvent(state, 'lovers.together', { name: partner.name })
      }
    }
  }
}

function resolveNight(state: GameState) {
  // сортируем интенты в порядке ночного хода (дублируем защиту)
  const intents = [...state.nightActions].sort(
    (a, b) => (ROLES[a.role].nightOrder ?? 99) - (ROLES[b.role].nightOrder ?? 99),
  )

  // 1) блоки (путана)
  const blocked = new Set<number>()
  for (const i of intents) {
    if (i.action === 'block' && i.targetId != null && !blocked.has(i.actorId)) {
      blocked.add(i.targetId)
    }
  }

  // 2) проверки (шериф / допрос комиссара / дон) — только если не заблокирован
  for (const i of intents) {
    if (i.action !== 'check' || i.targetId == null || blocked.has(i.actorId)) continue
    const target = state.players[i.targetId]
    if (!target) continue
    const verdict: CheckResult = {
      targetId: target.id,
      verdict: ROLES[target.role].side === 'mafia' ? 'mafia' : 'town',
    }
    state.checks[i.actorId] = verdict
  }

  // 3) удары (мафия, маньяк, оборотень)
  const attackers = intents.filter(i => i.action === 'kill' && !blocked.has(i.actorId) && i.targetId != null)
  const healIntent = intents.find(i => i.action === 'heal' && !blocked.has(i.actorId))
  const healedId = healIntent?.targetId ?? null

  const deadIds: number[] = []
  for (const i of attackers) {
    const t = i.targetId as number
    if (t === healedId) continue // вылечен
    const victim = state.players[t]
    if (victim && victim.alive) { victim.alive = false; deadIds.push(t) }
  }
  if (healedId != null && attackers.some(i => i.targetId === healedId)) {
    pushEvent(state, 'doctor.saved')
  }
  for (const id of new Set(deadIds)) {
    pushEvent(state, 'night.killed', { name: state.players[id].name })
  }

  applyDeathChains(state, [...new Set(deadIds)])

  state.winner = computeWinner(state)
  if (state.winner) {
    finishGame(state)
    return
  }
  state.phase = 'morning'
}

// ---------- День и голосование ----------
export function startDay(state: GameState) {
  state.phase = 'day'
  pushEvent(state, 'day.begins', { day: state.day })
}

export function speechOrder(state: GameState): Player[] {
  const alive = state.players.filter(p => p.alive)
  // сдвиг очереди по дню, чтобы каждый раз первым был другой игрок
  const offset = state.day % Math.max(alive.length, 1)
  return [...alive.slice(offset), ...alive.slice(0, offset)]
}

export function startVote(state: GameState) {
  state.phase = 'vote'
  state.votes = {}
  state.voteResult = null
  pushEvent(state, 'vote.begins', { day: state.day })
}

export function alivePlayers(state: GameState): Player[] {
  return state.players.filter(p => p.alive)
}

export function castVote(state: GameState, voterId: number, targetId: number | null) {
  state.votes[voterId] = targetId
}

export function allVotesCast(state: GameState): boolean {
  return alivePlayers(state).every(p => p.id in state.votes)
}

export function resolveVote(state: GameState, shoutEliminatedId: number | null = null) {
  const tally: Record<number, number> = {}
  if (state.config.votingMode === 'shout') {
    applyElimination(state, shoutEliminatedId)
    // voteResult выставляем ПОСЛЕ смены фазы, т.к. beginNight сбрасывает его
    state.voteResult = { eliminatedId: shoutEliminatedId, tally, tie: false }
    return
  }
  for (const target of Object.values(state.votes)) {
    if (target == null) continue
    tally[target] = (tally[target] ?? 0) + 1
  }
  const aliveCount = alivePlayers(state).length
  const entries = Object.entries(tally).map(([id, n]) => [Number(id), n] as const)
  const max = entries.reduce((m, [, n]) => Math.max(m, n), 0)
  const leaders = entries.filter(([, n]) => n === max).map(([id]) => id)
  // Исключение — только строгим большинством от ВСЕХ живых игроков.
  // Воздержавшиеся/единичный голос ничего не решают (классика Мафии).
  const required = Math.floor(aliveCount / 2) + 1
  let eliminatedId: number | null = null
  let tie = false
  if (max >= required) {
    eliminatedId = leaders[Math.floor(nextRng(state) * leaders.length)]
  } else {
    tie = leaders.length > 1 || max > 0 // «не набралось большинства» — никого не исключаем
  }
  applyElimination(state, eliminatedId)
  state.voteResult = { eliminatedId, tally, tie, required, aliveCount }
}

function applyElimination(state: GameState, eliminatedId: number | null) {
  if (eliminatedId == null) {
    pushEvent(state, 'vote.nobody', {})
  } else {
    const victim = state.players[eliminatedId]
    victim.alive = false
    pushEvent(state, 'vote.eliminated', { name: victim.name })
    applyDeathChains(state, [eliminatedId])
  }
  state.winner = computeWinner(state)
  if (state.winner) { finishGame(state); return }
  state.day += 1
  beginNight(state)
}

// ---------- Победа ----------
export function computeWinner(state: GameState): Winner | null {
  const alive = state.players.filter(p => p.alive)
  const mafiaAlive = alive.filter(p => ROLES[p.role].side === 'mafia').length
  const townAlive = alive.filter(p => ROLES[p.role].side === 'town').length
  const maniacAlive = alive.some(p => p.role === 'maniac' || p.role === 'werewolf')

  // влюблённые одни против всех
  if (alive.length === 2 && alive.every(p => p.role === 'lover')) return 'lovers'
  // все мертвы — маньяк (если был в партии), иначе город
  if (alive.length === 0) return maniacAlive ? 'maniac' : 'town'
  // мафия сравнилась с городом или перевесила — мафия побеждает
  if (mafiaAlive > 0 && mafiaAlive >= townAlive) return 'mafia'
  // мафия уничтожена
  if (mafiaAlive === 0 && townAlive > 0) return 'town'
  if (mafiaAlive === 0 && townAlive === 0 && maniacAlive) return 'maniac'
  if (mafiaAlive === 0 && townAlive === 0) return 'town'
  return null
}

// ---------- Финал и награды ----------
export function finishGame(state: GameState) {
  state.phase = 'gameover'
  const winner = state.winner
  pushEvent(state, 'game.over', { winner: winner ?? 'town' })
  // начисления локальному игроку (если задано место за столом)
  if (state.config.localSeat != null) {
    const me = state.players[state.config.localSeat]
    if (me) {
      const mySide = ROLES[me.role].side
      const iWon =
        (winner === 'town' && mySide === 'town') ||
        (winner === 'mafia' && mySide === 'mafia') ||
        (winner === 'maniac' && (me.role === 'maniac' || me.role === 'werewolf')) ||
        (winner === 'lovers' && me.role === 'lover')
      state.coinsEarned = iWon ? 50 : 10
    }
  }
}

export function defaultLobbyConfig(): LobbyConfig {
  return {
    preset: 'classic',
    discussion: {
      circleSpeeches: true,
      freeDiscussion: true,
      chat: false,
      lastWord: true,
      microphonesMuted: true,
      speechSeconds: 45,
    },
    votingMode: 'buttons',
    timerMode: 'fixed',
    nightSeconds: 60,
    sheriffVerdict: 'mafia',
    roleReveal: 'reveal',
    minigames: true,
    difficulty: 'normal',
    aiNarrator: true,
    localSeat: null,
  }
}

/** победа ли локального места за столом (для начисления монет/статистики) */
export function playerWon(state: GameState, seatId: number): boolean | null {
  if (state.winner == null) return null
  const p = state.players[seatId]
  if (!p) return null
  const side = ROLES[p.role].side
  switch (state.winner) {
    case 'town': return side === 'town'
    case 'mafia': return side === 'mafia'
    case 'maniac': return p.role === 'maniac' || p.role === 'werewolf'
    case 'lovers': return p.role === 'lover'
  }
}
