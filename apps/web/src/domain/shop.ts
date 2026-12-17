// Каталог магазина (всё за игровые монеты, реальных денег нет)
export type ShopSection = 'costumes' | 'city' | 'emotions' | 'frames' | 'titles' | 'palettes'

export interface ShopItem {
  id: string
  section: ShopSection
  icon: string
  price: number
  titleKey: string
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'suit_bandit',   section: 'costumes', icon: '🕴️', price: 300, titleKey: 'shop.items.suit_bandit' },
  { id: 'coat_commissar',section: 'costumes', icon: '🧥', price: 250, titleKey: 'shop.items.coat_commissar' },
  { id: 'robe_doctor',   section: 'costumes', icon: '🥼', price: 200, titleKey: 'shop.items.robe_doctor' },
  { id: 'wolf_werewolf', section: 'costumes', icon: '🐺', price: 350, titleKey: 'shop.items.wolf_werewolf' },
  { id: 'skin_embankment', section: 'city',   icon: '🌉', price: 400, titleKey: 'shop.items.skin_embankment' },
  { id: 'skin_soviet_yard',section: 'city',   icon: '🏚️', price: 300, titleKey: 'shop.items.skin_soviet_yard' },
  { id: 'skin_astoria',  section: 'city',     icon: '🎷', price: 500, titleKey: 'shop.items.skin_astoria' },
  { id: 'emoji_laugh',   section: 'emotions', icon: '😂', price: 75,  titleKey: 'shop.items.emoji_laugh' },
  { id: 'emoji_smoke',   section: 'emotions', icon: '🚬', price: 75,  titleKey: 'shop.items.emoji_smoke' },
  { id: 'frame_gold',    section: 'frames',   icon: '🖼️', price: 150, titleKey: 'shop.items.frame_gold' },
  { id: 'title_legend',  section: 'titles',   icon: '🏆', price: 500, titleKey: 'shop.items.title_legend' },
  { id: 'title_smotreshy',section: 'titles',  icon: '🕶️', price: 250, titleKey: 'shop.items.title_smotreshy' },
  { id: 'palette_redblack',section: 'palettes',icon: '🔴', price: 100, titleKey: 'shop.items.palette_redblack' },
]
