// Доменные типы «Мафия: Тёмные улицы» (чистый TypeScript, без React)
export type RoleKey =
  | 'civilian' | 'sheriff' | 'doctor' | 'commissar'
  | 'mafia' | 'don' | 'putana' | 'kamikaze'
  | 'maniac' | 'werewolf' | 'lover'

export type Side = 'town' | 'mafia' | 'maniac'

export type Winner = 'town' | 'mafia' | 'maniac' | 'lovers'

export type NightAction = 'kill' | 'heal' | 'check' | 'block'

export type VotingMode = 'buttons' | 'open' | 'secret' | 'shout'

export interface DiscussionConfig {
  circleSpeeches: boolean
  freeDiscussion: boolean
  chat: boolean
  lastWord: boolean
  microphonesMuted: boolean
  speechSeconds: number
}

export interface LobbyConfig {
  preset: 'classic' | 'sport' | 'custom'
  discussion: DiscussionConfig
  votingMode: VotingMode
  timerMode: 'fixed' | 'manual'
  nightSeconds: number
  /** true: при равенстве голосов исключают случайного из равных; false: ничья = никого не исключаем */
  tieEliminates: boolean
  sheriffVerdict: 'mafia' | 'suspicious' | 'ambiguous'
  roleReveal: 'reveal' | 'hide'
  minigames: boolean
  difficulty: 'beginner' | 'normal' | 'expert'
  aiNarrator: boolean
  /** Имя/id места за столом локального игрока на этом устройстве (null = общий экран, монеты не начисляем) */
  localSeat: number | null
}

export interface Player {
  id: number
  name: string
  role: RoleKey
  alive: boolean
  loverId: number | null
}

export interface GameEvent {
  id: number
  day: number
  key: string
  params?: Record<string, string | number>
}

export interface NightIntent {
  actorId: number
  role: RoleKey
  action: NightAction | 'skip'
  targetId: number | null
}

export type CheckVerdict = 'mafia' | 'town'

export interface CheckResult {
  targetId: number
  verdict: CheckVerdict
}

export type Phase = 'night' | 'morning' | 'day' | 'vote' | 'gameover'

export interface VoteResult {
  eliminatedId: number | null
  tally: Record<number, number>
  tie: boolean
}

export interface GameState {
  config: LobbyConfig
  phase: Phase
  day: number
  players: Player[]
  nightQueue: number[]
  nightCursor: number
  nightActions: NightIntent[]
  /** результаты ночных проверок: actorId -> CheckResult (секретно для этого игрока) */
  checks: Record<number, CheckResult>
  votes: Record<number, number | null>
  events: GameEvent[]
  winner: Winner | null
  /** сколько монет начислить локальному игроку в конце (0 если localSeat не задан) */
  coinsEarned: number
  lastWords: { playerId: number; text: string }[]
  voteResult: VoteResult | null
  /** внутренний сидер для детерминированных цепочек (камилкадзe и т.п.) */
  rngState: number
}
