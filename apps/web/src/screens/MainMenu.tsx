import { useTranslation } from 'react-i18next'
import { useProfile, levelOf } from '../state/profileStore'

export default function MainMenu({ onNavigate }: { onNavigate: (s: 'lobby' | 'profile' | 'shop' | 'rules') => void }) {
  const { t } = useTranslation()
  const { nick, coins, xp, games } = useProfile()
  return (
    <div>
      <div className="menu-hero">
        <div className="hero-icon">🎩</div>
        <h1>{t('app.title')}</h1>
        <p>{t('app.tagline')}</p>
        <div className="menu-grid">
          <button className="menu-btn" onClick={() => onNavigate('lobby')}><span>🎮</span><span>{t('menu.play')}</span></button>
          <button className="menu-btn" onClick={() => onNavigate('profile')}><span>🪪</span><span>{t('menu.profile')}</span></button>
          <button className="menu-btn" onClick={() => onNavigate('shop')}><span>🛒</span><span>{t('menu.shop')}</span></button>
          <button className="menu-btn" onClick={() => onNavigate('rules')}><span>📖</span><span>{t('menu.rules')}</span></button>
        </div>
      </div>
      <div className="panel panel-pad" style={{ maxWidth: 640, margin: '18px auto 0', display: 'flex', justifyContent: 'space-around', textAlign: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div><div style={{ fontSize: 22, fontWeight: 900, color: 'var(--gold)' }}>{coins}</div><div className="muted">🪙 {t('common.coins')}</div></div>
        <div><div style={{ fontSize: 22, fontWeight: 900 }}>{levelOf(xp)}</div><div className="muted">⭐ {t('profile.level', { level: levelOf(xp) })}</div></div>
        <div><div style={{ fontSize: 22, fontWeight: 900 }}>{games}</div><div className="muted">🎲 {t('profile.title')}</div></div>
        {nick && <div><div style={{ fontSize: 22, fontWeight: 900 }}>{nick}</div><div className="muted">🪪</div></div>}
      </div>
    </div>
  )
}
