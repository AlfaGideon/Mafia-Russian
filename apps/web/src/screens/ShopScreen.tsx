import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { SHOP_ITEMS, type ShopSection } from '../domain/shop'
import { useProfile } from '../state/profileStore'

const SECTIONS: ShopSection[] = ['costumes', 'city', 'emotions', 'frames', 'titles', 'palettes']

export default function ShopScreen({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  const { coins, owned, buy, equipPalette, equippedPalette } = useProfile()
  const [toast, setToast] = useState<string | null>(null)

  const onBuy = (id: string) => {
    const ok = buy(id)
    setToast(ok ? '✅' : t('shop.notEnough'))
    window.setTimeout(() => setToast(null), 1800)
  }

  return (
    <div>
      <h1 className="screen-title">🛒 {t('shop.title')}</h1>
      <div className="panel panel-pad" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <strong>🪙 {t('shop.balance', { n: coins })}</strong>
        <button className="btn btn-ghost" onClick={onBack}>← {t('common.back')}</button>
      </div>
      {SECTIONS.map(section => (
        <div key={section}>
          <div className="section-title">{t(`shop.section.${section}`)}</div>
          <div className="shop-grid">
            {SHOP_ITEMS.filter(i => i.section === section).map(item => {
              const isOwned = owned.includes(item.id)
              const isEquipped = item.id === 'palette_redblack' && equippedPalette === item.id
              return (
                <div key={item.id} className="panel panel-pad shop-item">
                  <div className="icon">{item.icon}</div>
                  <div style={{ fontWeight: 800, minHeight: 38 }}>{t(item.titleKey)}</div>
                  {!isOwned && <div className="price">{item.price} 🪙</div>}
                  {!isOwned ? (
                    <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => onBuy(item.id)}>{t('shop.buy')}</button>
                  ) : item.section === 'palettes' ? (
                    <button className="btn" style={{ width: '100%' }} onClick={() => equipPalette(isEquipped ? null : item.id)}>
                      {isEquipped ? t('shop.equipped') : t('shop.equip')}
                    </button>
                  ) : (
                    <button className="btn" style={{ width: '100%' }} disabled>{t('shop.owned')}</button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
