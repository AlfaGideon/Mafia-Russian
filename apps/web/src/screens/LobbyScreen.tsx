import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { defaultRoleCounts, sportRoleCounts, ROLES, ROLE_KEYS } from '../domain/engine'
import { defaultLobbyConfig } from '../domain/engine'
import { randomNames } from '../domain/names'
import type { LobbyConfig, RoleKey, VotingMode } from '../domain/types'

export default function LobbyScreen({ onBack, onStart }: {
  onBack: () => void
  onStart: (config: LobbyConfig, names: string[], roleCounts: Record<RoleKey, number>) => void
}) {
  const { t, i18n } = useTranslation()
  const [count, setCount] = useState(8)
  const [names, setNames] = useState<string[]>(() => randomNames(8, 'ru'))
  const [config, setConfig] = useState<LobbyConfig>(() => defaultLobbyConfig())
  const [counts, setCounts] = useState<Record<RoleKey, number>>(() => defaultRoleCounts(8))

  // подгоняем имена под count
  const setPlayerCount = (n: number) => {
    const clamped = Math.min(20, Math.max(6, n))
    setCount(clamped)
    setNames(prev => {
      const base = [...prev]
      while (base.length < clamped) base.push(`${t('lobby.players')} ${base.length + 1}`)
      return base.slice(0, clamped)
    })
    // пересчитываем автосостав под новый размер (упрощение: всегда авто по пресету)
    setCounts(config.preset === 'sport' ? sportRoleCounts(clamped) : defaultRoleCounts(clamped))
  }

  const setPreset = (preset: LobbyConfig['preset']) => {
    setConfig(c => ({ ...c, preset }))
    setCounts(preset === 'sport' ? sportRoleCounts(count) : defaultRoleCounts(count))
  }

  const changeCount = (role: RoleKey, delta: number) => {
    setConfig(c => ({ ...c, preset: 'custom' }))
    setCounts(c => ({ ...c, [role]: Math.max(0, (c[role] ?? 0) + delta) }))
  }
  const autoBalance = () => setCounts(config.preset === 'sport' ? sportRoleCounts(count) : defaultRoleCounts(count))
  const assigned = useMemo(() => Object.values(counts).reduce((a, b) => a + b, 0), [counts])

  const randomize = () => setNames(randomNames(count, i18n.language))

  const start = () => {
    const trimmed = names.map((n, i) => n.trim() || `${t('lobby.players')} ${i + 1}`)
    const cfg: LobbyConfig = {
      ...config,
      discussion: { ...config.discussion },
    }
    onStart(cfg, trimmed, counts)
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <h1 className="screen-title">🎭 {t('lobby.title')}</h1>
        <button className="btn btn-ghost" onClick={onBack}>← {t('common.back')}</button>
      </div>
      <div className="lobby-grid">
        {/* Игроки */}
        <div className="panel panel-pad">
          <div className="field">
            <label className="label" htmlFor="pcount">{t('lobby.players')} — {count}</label>
            <input id="pcount" type="range" min={6} max={20} value={count} onChange={e => setPlayerCount(Number(e.target.value))} style={{ accentColor: 'var(--gold)' }} />
          </div>
          <div style={{ maxHeight: 340, overflow: 'auto' }}>
            {names.map((n, i) => (
              <div className="player-row" key={i}>
                <div className="player-id">{i + 1}</div>
                <input type="text" value={n} maxLength={24} onChange={e => setNames(prev => prev.map((x, j) => (j === i ? e.target.value : x)))} />
                <button className="icon-btn" title="✕" onClick={() => setPlayerCount(count - 1)} disabled={count <= 6}>✕</button>
              </div>
            ))}
          </div>
          <div className="toolbar">
            <button className="btn" onClick={() => setPlayerCount(count + 1)} disabled={count >= 20}>＋ {t('lobby.addPlayer')}</button>
            <button className="btn" onClick={randomize}>🎲 {t('lobby.randomNames')}</button>
          </div>

          <label className="label" style={{ marginTop: 16 }} htmlFor="seat">{t('lobby.localSeat')}</label>
          <select id="seat" value={config.localSeat ?? -1} onChange={e => setConfig(c => ({ ...c, localSeat: Number(e.target.value) === -1 ? null : Number(e.target.value) }))}>
            <option value={-1}>{t('lobby.localSeatNone')}</option>
            {names.map((n, i) => <option key={i} value={i}>{i + 1}. {n || `…${i + 1}`}</option>)}
          </select>
        </div>

        {/* Настройки правил */}
        <div className="panel panel-pad">
          <div className="field">
            <label className="label" htmlFor="preset">{t('lobby.preset')}</label>
            <select id="preset" value={config.preset} onChange={e => setPreset(e.target.value as LobbyConfig['preset'])}>
              <option value="classic">{t('lobby.presetClassic')}</option>
              <option value="sport">{t('lobby.presetSport')}</option>
              <option value="custom">{t('lobby.presetCustom')}</option>
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="voting">{t('lobby.voting')}</label>
            <select id="voting" value={config.votingMode} onChange={e => setConfig(c => ({ ...c, votingMode: e.target.value as VotingMode }))}>
              <option value="buttons">{t('lobby.votingButtons')}</option>
              <option value="open">{t('lobby.votingOpen')}</option>
              <option value="secret">{t('lobby.votingSecret')}</option>
              <option value="shout">{t('lobby.votingShout')}</option>
            </select>
          </div>

          <div className="field">
            <span className="label">{t('lobby.discussion')}</span>
            <div className="checks">
              {([
                ['circleSpeeches', 'discSpeeches'],
                ['freeDiscussion', 'discFree'],
                ['chat', 'discChat'],
                ['lastWord', 'discLastWord'],
                ['microphonesMuted', 'discMute'],
              ] as const).map(([key, label]) => (
                <label key={key} className="check">
                  <input type="checkbox" checked={config.discussion[key]} onChange={e => setConfig(c => ({ ...c, discussion: { ...c.discussion, [key]: e.target.checked } }))} />
                  {t(`lobby.${label}`)}
                </label>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="label" htmlFor="speech">{t('lobby.speechSeconds')} — {config.discussion.speechSeconds}</label>
            <input id="speech" type="range" min={15} max={120} step={5} value={config.discussion.speechSeconds} onChange={e => setConfig(c => ({ ...c, discussion: { ...c.discussion, speechSeconds: Number(e.target.value) } }))} style={{ accentColor: 'var(--gold)' }} />
          </div>

          <div className="field">
            <label className="label" htmlFor="tmode">{t('lobby.timerMode')}</label>
            <select id="tmode" value={config.timerMode} onChange={e => setConfig(c => ({ ...c, timerMode: e.target.value as LobbyConfig['timerMode'] }))}>
              <option value="fixed">{t('lobby.timerFixed')}</option>
              <option value="manual">{t('lobby.timerManual')}</option>
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="verdict">{t('lobby.sheriffVerdict')}</label>
            <select id="verdict" value={config.sheriffVerdict} onChange={e => setConfig(c => ({ ...c, sheriffVerdict: e.target.value as LobbyConfig['sheriffVerdict'] }))}>
              <option value="mafia">{t('lobby.sheriffShort')}</option>
              <option value="suspicious">{t('lobby.sheriffSuspicious')}</option>
              <option value="ambiguous">{t('lobby.sheriffAmbiguous')}</option>
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="reveal">{t('lobby.roleReveal')}</label>
            <select id="reveal" value={config.roleReveal} onChange={e => setConfig(c => ({ ...c, roleReveal: e.target.value as LobbyConfig['roleReveal'] }))}>
              <option value="reveal">{t('lobby.roleRevealYes')}</option>
              <option value="hide">{t('lobby.roleRevealNo')}</option>
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="diff">{t('lobby.difficulty')}</label>
            <select id="diff" value={config.difficulty} onChange={e => setConfig(c => ({ ...c, difficulty: e.target.value as LobbyConfig['difficulty'] }))}>
              <option value="beginner">{t('lobby.diffBeginner')}</option>
              <option value="normal">{t('lobby.diffNormal')}</option>
              <option value="expert">{t('lobby.diffExpert')}</option>
            </select>
          </div>

          <label className="check">
            <input type="checkbox" checked={config.tieEliminates} onChange={e => setConfig(c => ({ ...c, tieEliminates: e.target.checked }))} />
            {t('lobby.tieEliminates')}
          </label>
        </div>
      </div>

      {/* Состав ролей */}
      <div className="panel panel-pad" style={{ marginTop: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ margin: 0 }}>🃏 {t('lobby.rolesTitle')} <span className="muted">({assigned}/{count})</span></h2>
          <button className="btn" onClick={autoBalance}>⚖️ {t('lobby.autoBalance')}</button>
        </div>
        <div className="role-counts" style={{ marginTop: 10 }}>
          {ROLE_KEYS.map(role => (
            <div className="role-count-row" key={role}>
              <span>{t(`roles.${role}`)} <span className="muted">· {ROLES[role].bank}</span></span>
              <button onClick={() => changeCount(role, -1)} aria-label="−">−</button>
              <strong style={{ textAlign: 'center' }}>{counts[role] ?? 0}</strong>
              <button onClick={() => changeCount(role, +1)} aria-label="+">+</button>
            </div>
          ))}
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: 22 }}>
        <button className="btn btn-primary btn-big" onClick={start}>🃏 {t('lobby.start')}</button>
      </div>
    </div>
  )
}
