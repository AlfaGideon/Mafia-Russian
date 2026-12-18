import { describe, it, expect } from 'vitest'
import {
  createGame, defaultLobbyConfig, defaultRoleCounts, ROLES, submitNightAction,
  currentNightActor, startVote, castVote, resolveVote, startDay, alivePlayers,
} from '../src/domain/engine'
import type { GameState, RoleKey } from '../src/domain/types'

const names = ['Аня', 'Борис', 'Вера', 'Гена', 'Дина', 'Егор', 'Женя', 'Зина']

function makeConfig() {
  return { ...defaultLobbyConfig(), localSeat: null }
}

function makeGame(seed = 42, forceRoles?: Partial<Record<RoleKey, number>>): GameState {
  const counts = defaultRoleCounts(names.length)
  if (forceRoles) {
    for (const k of Object.keys(counts) as RoleKey[]) counts[k] = 0
    for (const [k, v] of Object.entries(forceRoles)) counts[k as RoleKey] = v!
  }
  return createGame(makeConfig(), names, counts, seed)
}

describe('автосостав по числу игроков', () => {
  it('6 игроков: 1 мафия без дона, шериф и доктор', () => {
    const c = defaultRoleCounts(6)
    expect(c.mafia).toBe(1); expect(c.don).toBe(0); expect(c.sheriff).toBe(1); expect(c.doctor).toBe(1); expect(c.civilian).toBe(3)
  })
  it('10 игроков: 2 мафии (1 дон + 1 рядовая)', () => {
    const c = defaultRoleCounts(10)
    expect(c.mafia).toBe(1); expect(c.don).toBe(1); expect(c.sheriff).toBe(1); expect(c.doctor).toBe(1)
  })
  it('ровно столько ролей, сколько игроков', () => {
    for (const n of [6, 7, 8, 9, 10, 12, 14, 16, 18, 20]) {
      const c = defaultRoleCounts(n)
      expect(Object.values(c).reduce((a, b) => a + b, 0)).toBe(n)
    }
  })
})

describe('ночная фаза', () => {
  it('очередь ночи содержит только живых актёров в порядке ролей', () => {
    const g = makeGame(1)
    expect(g.phase).toBe('night')
    const orders = g.nightQueue.map(id => ROLES[g.players[id].role].nightOrder)
    expect(orders).toEqual([...orders].sort((a, b) => a! - b!))
  })

  it('доктор спасает от убийства мафии', () => {
    const g = makeGame(7, { mafia: 1, sheriff: 0, doctor: 1, civilian: 6 })
    const victimId = 0
    const doctorId = g.players.findIndex(p => p.role === 'doctor')
    const mafiaId = g.players.findIndex(p => p.role === 'mafia')
    // лобби: идём по очереди текущих актёров
    while (currentNightActor(g)) {
      const actor = currentNightActor(g)!
      if (actor.role === 'doctor') submitNightAction(g, 'heal', victimId)
      else if (actor.role === 'mafia') submitNightAction(g, 'kill', victimId)
      else submitNightAction(g, 'skip', null)
    }
    expect(g.players[victimId].alive).toBe(true)
    expect(g.phase).toBe('morning')
    expect(g.events.some(e => e.key === 'doctor.saved')).toBe(true)
    void doctorId; void mafiaId
  })

  it('убийство проходит без доктора', () => {
    const g = makeGame(7, { mafia: 1, sheriff: 0, doctor: 0, civilian: 7 })
    const victimId = 3
    while (currentNightActor(g)) {
      const actor = currentNightActor(g)!
      if (actor.role === 'mafia') submitNightAction(g, 'kill', victimId)
      else submitNightAction(g, 'skip', null)
    }
    expect(g.players[victimId].alive).toBe(false)
  })

  it('путана блокирует действие мафии', () => {
    const g = makeGame(7, { mafia: 1, sheriff: 0, doctor: 0, civilian: 5, putana: 1 })
    const mafiaId = g.players.findIndex(p => p.role === 'mafia')
    const victimId = 3
    while (currentNightActor(g)) {
      const actor = currentNightActor(g)!
      if (actor.role === 'putana') submitNightAction(g, 'block', mafiaId)
      else if (actor.role === 'mafia') submitNightAction(g, 'kill', victimId)
      else submitNightAction(g, 'skip', null)
    }
    expect(g.players[victimId].alive).toBe(true)
  })

  it('шериф получает верный вердикт о мафии', () => {
    const g = makeGame(7, { mafia: 1, sheriff: 1, doctor: 0, civilian: 6 })
    const mafiaId = g.players.findIndex(p => p.role === 'mafia')
    while (currentNightActor(g)) {
      const actor = currentNightActor(g)!
      if (actor.role === 'sheriff') submitNightAction(g, 'check', mafiaId)
      else submitNightAction(g, 'skip', null)
    }
    // вердикт хранится приватно за шерифом
    const sheriffId = g.players.findIndex(p => p.role === 'sheriff')
    expect(g.checks[sheriffId]?.verdict).toBe('mafia')
  })
})

describe('голосование', () => {
  it('тайное голосование исключает лидера по голосам', () => {
    const g = makeGame(5, { mafia: 1, sheriff: 1, doctor: 1, civilian: 5 })
    // примем день сразу
    startDay(g); startVote(g)
    const alive = alivePlayers(g)
    const targetId = alive.find(p => p.name === 'Аня')!.id
    for (const voter of alive) castVote(g, voter.id, targetId)
    resolveVote(g)
    expect(g.players[targetId].alive).toBe(false)
    expect(g.voteResult?.eliminatedId).toBe(targetId)
  })

  it('ничья по умолчанию никого не исключает', () => {
    const g = makeGame(5, { mafia: 1, sheriff: 1, doctor: 1, civilian: 5 })
    startDay(g); startVote(g)
    const alive = alivePlayers(g)
    alive.forEach((voter, i) => castVote(g, voter.id, alive[i % 2].id)) // сплит голосов
    resolveVote(g)
    expect(g.voteResult?.tie).toBe(true)
    expect(g.voteResult?.eliminatedId).toBeNull()
    expect(g.phase).toBe('night') // партия продолжается
  })

  it('один голос против множества воздержавшихся никого не исключает', () => {
    const g = makeGame(5, { mafia: 1, sheriff: 1, doctor: 1, civilian: 5 })
    startDay(g); startVote(g)
    const alive = alivePlayers(g)
    const targetId = alive[0].id
    for (const voter of alive) castVote(g, voter.id, voter.id === alive[1].id ? targetId : null)
    resolveVote(g)
    expect(g.voteResult?.eliminatedId).toBeNull()
    expect(g.phase).toBe('night') // исключаем никого
  })

  it('строгое большинство живых голосов исключает кандидата', () => {
    const g = makeGame(5, { mafia: 1, sheriff: 1, doctor: 1, civilian: 5 })
    startDay(g); startVote(g)
    const alive = alivePlayers(g)
    const targetId = alive[0].id
    const majority = Math.floor(alive.length / 2) + 1
    alive.forEach((voter, i) => castVote(g, voter.id, i < majority ? targetId : null))
    resolveVote(g)
    expect(g.voteResult?.eliminatedId).toBe(targetId)
    expect(g.players[targetId].alive).toBe(false)
  })

})

describe('условия победы', () => {
  it('город побеждает, когда вся мафия мертва', () => {
    const g = makeGame(9, { mafia: 1, sheriff: 1, doctor: 1, civilian: 5 })
    const mafiaId = g.players.findIndex(p => p.role === 'mafia')
    g.players[mafiaId].alive = false
    // имитируем конец ночи без погибших
    startDay(g); startVote(g)
    // проголосовать никого нельзя — используем ветку "shout: никого"
    resolveVote(g, null)
    expect(g.winner).toBe('town')
    expect(g.phase).toBe('gameover')
  })

  it('мафия сравнивается по числу с городом и побеждает', () => {
    // 4 игрока: 1 мафия + 3 мирных; двое мирных умирают ночью/цепочкой
    const few = ['Аня', 'Борис', 'Вера', 'Гена']
    const counts = { ...defaultRoleCounts(4) }
    for (const k of Object.keys(counts)) (counts as Record<string, number>)[k] = 0
    counts.mafia = 1
    counts.civilian = 3
    const g = createGame(makeConfig(), few, counts, 3)
    const mafiaId = g.players.findIndex(p => p.role === 'mafia')
    const others = g.players.filter(p => p.id !== mafiaId).map(p => p.id)
    g.players[others[1]].alive = false
    g.players[others[2]].alive = false
    // alive: mafia + 1 civilian → 1 >= 1 → мафия побеждает
    startDay(g); startVote(g); resolveVote(g, null) // 'shout': никого не исключаем, просто пересчёт
    expect(g.winner).toBe('mafia')
  })
})
