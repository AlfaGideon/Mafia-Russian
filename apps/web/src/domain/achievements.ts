// Достижения (разблокируются локальным профилем)
export interface AchievementDef { id: string; titleKey: string; descKey: string; coins: number }
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_game', titleKey: 'achv.first_game.t', descKey: 'achv.first_game.d', coins: 25 },
  { id: 'first_win',  titleKey: 'achv.first_win.t',  descKey: 'achv.first_win.d',  coins: 50 },
  { id: 'games_10',   titleKey: 'achv.games_10.t',   descKey: 'achv.games_10.d',   coins: 50 },
  { id: 'games_25',   titleKey: 'achv.games_25.t',   descKey: 'achv.games_25.d',   coins: 100 },
  { id: 'wins_5',     titleKey: 'achv.wins_5.t',     descKey: 'achv.wins_5.d',     coins: 100 },
  { id: 'coins_300',  titleKey: 'achv.coins_300.t',  descKey: 'achv.coins_300.d',  coins: 50 },
]

export function checkAchievements(stats: { games: number; wins: number; earnedTotal: number }): string[] {
  const unlocked: string[] = []
  if (stats.games >= 1) unlocked.push('first_game')
  if (stats.wins >= 1) unlocked.push('first_win')
  if (stats.games >= 10) unlocked.push('games_10')
  if (stats.games >= 25) unlocked.push('games_25')
  if (stats.wins >= 5) unlocked.push('wins_5')
  if (stats.earnedTotal >= 300) unlocked.push('coins_300')
  return unlocked
}
