import { useTranslation } from 'react-i18next'
import { useProfile, levelOf, xpIntoLevel } from '../state/profileStore'
import { ACHIEVEMENTS } from '../domain/achievements'
import type { Winner } from '../domain/types'

export default function ProfileScreen({ onBack }: { onBack: () => void }) {
  const { t, i18n } = useTranslation()
  const p = useProfile()
  const winrate = p.games > 0 ? Math.round((p.wins / p.games) * 100) : 0
  const winnerLabel = (w: Winner) => t(`game.gameover.${w}Wins`)
  return (
    <div>
      <h1 className="screen-title">🪪 {t('profile.title')}</h1>
      <div className="profile-grid">
        <div className="panel panel-pad">
          <label className="label" htmlFor="nick">{t('profile.nick')}</label>
          <input id="nick" type="text" value={p.nick} placeholder={t('profile.noNick')} onChange={e => p.setNick(e.target.value)} />
          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '16px 0 4px' }}>
            <strong>⭐ {t('profile.level', { level: levelOf(p.xp) })}</strong>
            <span className="muted">{t('profile.xpNext', { into: xpIntoLevel(p.xp) })}</span>
          </div>
          <div className="xp-bar"><div className="xp-fill" style={{ width: `${(xpIntoLevel(p.xp) / 150) * 100}%` }} /></div>
          <div style={{ display: 'flex', gap: 18, margin: '16px 0', flexWrap: 'wrap' }}>
            <div><div style={{ fontSize: 24, fontWeight: 900, color: 'var(--gold)' }}>{p.coins}</div><div className="muted">🪙</div></div>
            <div><div style={{ fontSize: 24, fontWeight: 900 }}>{p.games}</div><div className="muted">🎲 {t('profile.games', { n: p.games }).split(':')[0]}</div></div>
            <div><div style={{ fontSize: 24, fontWeight: 900 }}>{p.wins}</div><div className="muted">🏆 {t('profile.wins', { n: p.wins }).split(':')[0]}</div></div>
            <div><div style={{ fontSize: 24, fontWeight: 900 }}>{winrate}%</div><div className="muted">📈</div></div>
          </div>
          <button className="btn btn-ghost" onClick={onBack}>← {t('common.back')}</button>
        </div>
        <div className="panel panel-pad">
          <h2 style={{ marginTop: 0 }}>🏅 {t('profile.achievements')}</h2>
          <div className="achv-grid">
            {ACHIEVEMENTS.map(a => {
              const got = p.achievements.includes(a.id)
              return (
                <div key={a.id} className={`achv ${got ? '' : 'locked'}`} title={got ? t(a.descKey) : ''}>
                  <div style={{ fontSize: 26 }}>{got ? '🏆' : '🔒'}</div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>{got ? t(a.titleKey) : t('profile.achievementLocked')}</div>
                  <div className="muted" style={{ fontSize: 11 }}>{got ? t(a.descKey) : ''}</div>
                  <div className="price" style={{ fontSize: 12 }}>+{a.coins} 🪙</div>
                </div>
              )
            })}
          </div>
          <h2>📜 {t('profile.history')}</h2>
          {p.history.length === 0 && <p className="muted">{t('profile.historyEmpty')}</p>}
          <div className="history-list">
            {p.history.map((h, i) => (
              <div key={i} className="history-row">
                <span>{new Date(h.date).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'ru-RU')}</span>
                <span>{h.result === 'win' ? '🏆' : h.result === 'loss' ? '💀' : '🤝'} {winnerLabel(h.winner)}</span>
                <span className="muted">{h.size} 👤</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
