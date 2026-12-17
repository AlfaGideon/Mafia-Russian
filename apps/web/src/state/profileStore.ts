// Локальный профиль игрока: монеты, опыт, достижения, история, покупки.
// Позже синхронизируется с Supabase (см. GDD §13).
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SHOP_ITEMS } from '../domain/shop'
import { ACHIEVEMENTS, checkAchievements } from '../domain/achievements'
import type { Winner } from '../domain/types'

export interface GameRecord {
  date: string
  winner: Winner
  size: number
  result: 'win' | 'loss' | null
}

interface ProfileState {
  nick: string
  coins: number
  xp: number
  games: number
  wins: number
  earnedTotal: number
  achievements: string[]
  owned: string[]
  equippedPalette: string | null
  history: GameRecord[]
  setNick: (nick: string) => void
  recordGame: (winner: Winner, size: number, didWin: boolean | null, coinsEarned: number) => { newAchievements: string[] }
  buy: (itemId: string) => boolean
  equipPalette: (id: string | null) => void
}

export const useProfile = create<ProfileState>()(
  persist(
    (set, get) => ({
      nick: '',
      coins: 100, // стартовый бонус новичка
      xp: 0,
      games: 0,
      wins: 0,
      earnedTotal: 0,
      achievements: [],
      owned: [],
      equippedPalette: null,
      history: [],
      setNick: (nick) => set({ nick }),
      recordGame: (winner, size, didWin, coinsEarned) => {
        const s = get()
        const games = s.games + 1
        const wins = s.wins + (didWin === true ? 1 : 0)
        const earnedTotal = s.earnedTotal + coinsEarned
        const xp = s.xp + (didWin === true ? 100 : didWin === null ? 60 : 40)
        const unlockedNow = checkAchievements({ games, wins, earnedTotal }).filter(id => !s.achievements.includes(id))
        const achievementCoins = unlockedNow.reduce((sum, id) => sum + (ACHIEVEMENTS.find(a => a.id === id)?.coins ?? 0), 0)
        const entry: GameRecord = { date: new Date().toISOString(), winner, size, result: didWin == null ? null : didWin ? 'win' : 'loss' }
        set({
          games,
          wins,
          earnedTotal,
          xp,
          coins: s.coins + coinsEarned + achievementCoins,
          achievements: [...s.achievements, ...unlockedNow],
          history: [entry, ...s.history].slice(0, 20),
        })
        return { newAchievements: unlockedNow }
      },
      buy: (itemId) => {
        const s = get()
        const item = SHOP_ITEMS.find(i => i.id === itemId)
        if (!item || s.owned.includes(itemId) || s.coins < item.price) return false
        set({ coins: s.coins - item.price, owned: [...s.owned, itemId] })
        return true
      },
      equipPalette: (id) => set({ equippedPalette: id }),
    }),
    { name: 'mafia-dark-streets-profile' },
  ),
)

export const levelOf = (xp: number) => Math.floor(xp / 150) + 1
export const xpIntoLevel = (xp: number) => xp % 150
