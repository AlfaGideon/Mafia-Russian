import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  createGame, currentNightActor, submitNightAction, startDay, startVote, alivePlayers,
  castVote, resolveVote, playerWon, ROLES, speechOrder,
} from '../domain/engine'
import type { GameState, LobbyConfig, RoleKey, Winner } from '../domain/types'
import { lazy, Suspense } from 'react'
const NightScene = lazy(() => import('../three/NightScene'))
const DayScene = lazy(() => import('../three/DayScene'))
import { useProfile } from '../state/profileStore'
import { ACHIEVEMENTS } from '../domain/achievements'

interface Props {
  config: LobbyConfig
  names: string[]
  roleCounts: Record<RoleKey, number>
  onExit: () => void
  onRematch: (config: LobbyConfig, names: string[], roleCounts: Record<RoleKey, number>) => void
}

const EVENT_ICONS: Record<string, string> = {
  'game.started': '🎬', 'night.falls': '🌃', 'night.killed': '☠️', 'doctor.saved': '💊',
  'lovers.together': '💔', 'kamikaze.boom': '💥', 'day.begins': '☀️', 'vote.begins': '🗳️',
  'vote.nobody': '🤷', 'vote.eliminated': '🚫', 'game.over': '🏁',
}

export default function GameScreen({ config, names, roleCounts, onExit, onRematch }: Props) {
  const { t } = useTranslation()
  const [game, setGame] = useState<GameState>(() => createGame(config, names, roleCounts))
  const [gate, setGate] = useState(true)
  const [selected, setSelected] = useState<number | null>(null)
  const [checkFlavor, setCheckFlavor] = useState<string | null>(null)
  const [speechIdx, setSpeechIdx] = useState(0)
  const [speechLeft, setSpeechLeft] = useState(config.discussion.speechSeconds)
  const [freeLeft, setFreeLeft] = useState(90)
  const [voteIdx, setVoteIdx] = useState(0)
  const [voteGate, setVoteGate] = useState(true)
  const [voteSelected, setVoteSelected] = useState<number | null>(null)
  const [postVote, setPostVote] = useState<null | 'result' | 'lastword'>(null)
  const [lastWordText, setLastWordText] = useState('')
  const [newAchv, setNewAchv] = useState<string[]>([])
  const recorded = useRef(false)
  const recordGame = useProfile(s => s.recordGame)

  const g = game
  const update = (fn: (draft: GameState) => void) => {
    setGame(prev => {
      const draft = structuredClone(prev)
      fn(draft)
      return draft
    })
  }

  // сброс гейта при смене хода/фазы
  useEffect(() => { setGate(true); setSelected(null) }, [g.nightCursor, g.phase])

  // рекорд партии один раз
  useEffect(() => {
    if (g.phase === 'gameover' && !recorded.current) {
      recorded.current = true
      const seat = config.localSeat
      const didWin = seat != null ? playerWon(g, seat) : null
      const res = recordGame(g.winner as Winner, g.players.length, didWin, g.coinsEarned)
      setNewAchv(res.newAchievements)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.phase])

  const alive = alivePlayers(g)
  const total = g.players.length

  const phaseLabel =
    g.phase === 'night' ? t('game.night.title', { day: g.day }) :
    g.phase === 'morning' ? t('game.morning.title', { day: g.day }) :
    g.phase === 'day' ? t('game.day.title', { day: g.day }) :
    g.phase === 'vote' ? t('game.vote.title') : t('game.gameover.title')

  // ---------- ночь ----------
  const renderNight = () => {
    const actor = currentNightActor(g)
    if (!actor) return null // резолв уже произошёл
    const actorDef = ROLES[actor.role]
    const action = actorDef.action!
    if (gate) {
      return (
        <div className="pass-screen" role="button" onClick={() => setGate(false)}>
          <div className="big-icon">🌙</div>
          <h2>{t('game.night.passTo')} <span style={{ color: 'var(--gold)' }}>{actor.name}</span></h2>
          <p className="muted">{t('game.night.tapContinue')}</p>
        </div>
      )
    }
    const sceneText =
      action === 'kill' ? (actor.role === 'mafia' ? 'Пистолет в кармане. Город ничего не слышит.' : actor.role === 'maniac' ? 'Нож блеснул в темноте…' : 'Когти точут луну…')
      : action === 'heal' ? 'Чемоданчик с медикаментами открыт.'
      : action === 'check' ? 'Лупа и досье. Кто он на самом деле?'
      : 'Улыбка, диван и лишние обещания…'
    const targets = alive.filter(p => (action === 'heal' ? true : p.id !== actor.id))
    const confirm = () => {
      if (selected == null) return
      const wasCheck = action === 'check'
      update(d => { submitNightAction(d, action, selected) })
      if (wasCheck) {
        // покажем приватный вердикт этому игроку
        setTimeout(() => {
          setGame(prev => {
            const res = prev.checks[actor.id]
            if (res) {
              const verdict = res.verdict
              if (config.sheriffVerdict === 'ambiguous') setCheckFlavor(t('game.checkAmbiguous'))
              else if (verdict === 'mafia') setCheckFlavor(t(config.sheriffVerdict === 'suspicious' ? 'game.checkSuspicious' : 'game.checkMafia'))
              else setCheckFlavor(t('game.checkTown'))
            }
            return prev
          })
        }, 0)
      }
    }
    return (
      <div>
        <div className="canvas-wrap night">
          <Suspense fallback={<div className="scene-loading">🌙…</div>}>
            <NightScene action={action} actorRole={actor.role} />
          </Suspense>
          <div className="scene-overlay">
            <h2 style={{ margin: 0 }}>{actor.name} — {t(`roles.${actor.role}`)}</h2>
            <p className="muted" style={{ margin: 0 }}>{sceneText}</p>
          </div>
        </div>
        <p className="label" style={{ marginTop: 12 }}>{t('game.night.pick')} · {t(`game.action.${action}`)}</p>
        <div className="target-grid">
          {targets.map(p => (
            <button key={p.id} className={`target-btn ${selected === p.id ? 'selected' : ''}`} onClick={() => setSelected(p.id)}>
              <span className="avatar">🙂</span>
              <span>{p.name}</span>
            </button>
          ))}
        </div>
        <div className="toolbar" style={{ justifyContent: 'center', marginTop: 16 }}>
          <button className="btn btn-primary" disabled={selected == null} onClick={confirm}>{t(`game.action.${action}`)}</button>
          <button className="btn btn-ghost" onClick={() => update(d => submitNightAction(d, 'skip', null))}>{t('common.skip')}</button>
        </div>
      </div>
    )
  }

  // ---------- утро ----------
  const renderMorning = () => {
    const todays = g.events.filter(e => e.day === g.day)
    const deathKeys = ['night.killed', 'kamikaze.boom', 'lovers.together']
    const hasDeath = todays.some(e => deathKeys.includes(e.key))
    return (
      <div className="panel panel-pad">
        <h2 style={{ marginTop: 0 }}>{t('game.morning.title', { day: g.day })}</h2>
        <h3 className="muted" style={{ textTransform: 'uppercase', fontSize: 13, letterSpacing: '.06em' }}>{t('game.morning.report')}</h3>
        <ul className="event-list">
          {todays.filter(e => e.key !== 'night.falls').map(e => (
            <li key={e.id}><span>{EVENT_ICONS[e.key] ?? '•'}</span><span>{t(`game.events.${e.key}`, e.params)}</span></li>
          ))}
          {!hasDeath && <li><span>😌</span><span>{t('game.morning.calmNight')}</span></li>}
        </ul>
        <button className="btn btn-primary btn-big" onClick={() => update(d => startDay(d))}>{t('game.morning.toDay')} →</button>
      </div>
    )
  }

  // ---------- день ----------
  const order = speechOrder(g)
  const speaking = g.phase === 'day' && config.discussion.circleSpeeches && speechIdx < order.length ? order[speechIdx] : null

  useEffect(() => {
    if (!speaking) return
    if (config.timerMode !== 'fixed') return
    if (speechLeft <= 0) { setSpeechIdx(i => i + 1); setSpeechLeft(config.discussion.speechSeconds); return }
    const id = window.setInterval(() => setSpeechLeft(s => s - 1), 1000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speaking?.id, speechLeft, g.phase])

  const renderDay = () => {
    const toVote = (
      <div className="toolbar" style={{ justifyContent: 'center' }}>
        {config.discussion.chat && <div className="muted" style={{ width: '100%', textAlign: 'center' }}>💬 {t('game.day.chatSoon')}</div>}
        {config.discussion.freeDiscussion && (
          <FreeDiscussion seconds={90} left={freeLeft} setLeft={setFreeLeft} t={t} />
        )}
        <button className="btn btn-primary btn-big" onClick={() => update(d => startVote(d))}>🗳️ {t('game.day.toVote')}</button>
      </div>
    )
    if (speaking) {
      return (
        <div>
        <div className="canvas-wrap day"><Suspense fallback={<div className="scene-loading">🕯️…</div>}><DayScene seats={alive.length} /></Suspense></div>
        <div className="panel panel-pad speech-card">
          <div className="muted" style={{ textTransform: 'uppercase', letterSpacing: '.1em' }}>{t('game.day.title', { day: g.day })}</div>
          <p className="label" style={{ marginTop: 10 }}>{t('game.day.speechOf', { name: speaking.name })}</p>
          <div className="speech-name">{speaking.name}</div>
          {config.timerMode === 'fixed'
            ? <div className="timer-pill" style={{ display: 'inline-block', margin: '12px auto' }}>{t('game.day.speechTimer', { seconds: speechLeft })}</div>
            : <p className="muted">🎤</p>}
          {config.discussion.microphonesMuted && <p className="muted">🎙️ 🔇</p>}
          <button className="btn btn-primary" onClick={() => { setSpeechIdx(i => i + 1); setSpeechLeft(config.discussion.speechSeconds) }}>{t('game.day.nextSpeaker')} →</button>
        </div>
        </div>
      )
    }
    return (
      <div>
        <div className="canvas-wrap day"><Suspense fallback={<div className="scene-loading">🕯️…</div>}><DayScene seats={alive.length} /></Suspense></div>
        <div className="panel panel-pad" style={{ textAlign: 'center' }}>
          <h2 style={{ marginTop: 0 }}>{t('game.day.title', { day: g.day })}</h2>
          <p className="muted">{t('game.day.silence')}</p>
          {toVote}
        </div>
      </div>
    )
  }

  // ---------- голосование ----------
  const renderVote = () => {
    if (postVote === 'result') return renderVoteResult()
    if (postVote === 'lastword') return renderLastWord()

    if (config.votingMode === 'shout') {
      return (
        <div className="panel panel-pad" style={{ textAlign: 'center' }}>
          <h2 style={{ marginTop: 0 }}>📢 {t('game.vote.title')}</h2>
          <p className="muted">{t('game.vote.hintShout')}</p>
          <div className="vote-grid">
            {alive.map(p => (
              <button key={p.id} className="target-btn" onClick={() => doResolveVote(p.id)}>
                <span className="avatar">🙂</span><span>{p.name}</span>
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => doResolveVote(null)}>{t('game.vote.noEliminate')}</button>
        </div>
      )
    }

    const voter = alive[voteIdx]
    if (!voter) return null
    if (voteGate) {
      return (
        <div className="pass-screen" role="button" onClick={() => setVoteGate(false)}>
          <div className="big-icon">🗳️</div>
          <h2>{t('game.vote.passVote')}: <span style={{ color: 'var(--gold)' }}>{voter.name}</span></h2>
          <p className="muted">{config.votingMode === 'secret' ? t('game.vote.hintSecret') : t('game.vote.hint')}</p>
        </div>
      )
    }
    const candidates = alive.filter(p => p.id !== voter.id)
    return (
      <div className="panel panel-pad" style={{ textAlign: 'center' }}>
        <h2 style={{ marginTop: 0 }}>🗳️ {voter.name}</h2>
        <p className="muted">{config.votingMode === 'secret' ? t('game.vote.hintSecret') : t('game.vote.hint')}</p>
        <div className="vote-grid">
          {candidates.map(p => (
            <button key={p.id} className={`target-btn ${voteSelected === p.id ? 'selected' : ''}`} onClick={() => setVoteSelected(p.id)}>
              <span className="avatar">🙂</span><span>{p.name}</span>
            </button>
          ))}
        </div>
        <div className="toolbar" style={{ justifyContent: 'center' }}>
          <button className="btn btn-primary" style={{ minWidth: 180 }} onClick={() => castOne(voteSelected)} disabled={voteSelected == null}>{t('game.vote.confirmCast', { name: voteSelected != null ? g.players[voteSelected].name : '' })}</button>
          <button className="btn btn-ghost" onClick={() => castOne(null)}>{t('game.vote.abstain')}</button>
        </div>
      </div>
    )
  }

  const castOne = (targetId: number | null) => {
    const voter = alive[voteIdx]
    update(d => castVote(d, voter.id, targetId))
    setVoteSelected(null)
    if (voteIdx + 1 < alive.length) {
      setVoteIdx(i => i + 1)
      setVoteGate(true)
    } else {
      update(d => { resolveVote(d) })
      setPostVote('result')
    }
  }

  const doResolveVote = (shoutId: number | null) => {
    update(d => { resolveVote(d, shoutId) })
    setPostVote('result')
  }

  const renderVoteResult = () => {
    const res = g.voteResult
    const eliminated = res?.eliminatedId != null ? g.players[res.eliminatedId] : null
    const tallyRows = res ? Object.entries(res.tally).map(([id, n]) => ({ player: g.players[Number(id)], n })) : []
    const max = tallyRows.reduce((m, r) => Math.max(m, r.n), 1)
    return (
      <div className="panel panel-pad" style={{ textAlign: 'center' }}>
        <h2 style={{ marginTop: 0 }}>📊 {t('game.vote.result')}</h2>
        {res?.tie && <p style={{ color: 'var(--gold)' }}>{t('game.vote.tie')}</p>}
        {res?.required != null && <p className="muted">{t('game.vote.needMajority', { n: res.required, total: res.aliveCount })}</p>}
        {tallyRows.map(r => (
          <div className="tally-row" key={r.player.id}>
            <div style={{ textAlign: 'left' }}>
              <div>{r.player.name}</div>
              <div className="tally-bar" style={{ width: `${(r.n / max) * 100}%` }} />
            </div>
            <strong>{r.n}</strong>
          </div>
        ))}
        {eliminated && <p style={{ fontSize: 20 }}>🚫 <b>{t('game.events.vote.eliminated', { name: eliminated.name })}</b></p>}
        <button className="btn btn-primary btn-big" onClick={() => {
          if (eliminated && config.discussion.lastWord) { setLastWordText(''); setPostVote('lastword') }
          else continueAfterVote()
        }}>{t('common.next')} →</button>
      </div>
    )
  }

  const renderLastWord = () => {
    const eliminatedId = g.voteResult?.eliminatedId
    const name = eliminatedId != null ? g.players[eliminatedId].name : ''
    return (
      <div className="panel panel-pad" style={{ textAlign: 'center' }}>
        <h2 style={{ marginTop: 0 }}>🕯️ {t('game.lastWord.title', { name })}</h2>
        <textarea rows={3} autoFocus placeholder={t('game.lastWord.placeholder')} value={lastWordText} onChange={e => setLastWordText(e.target.value)} />
        <div style={{ marginTop: 12 }}>
          <button className="btn btn-primary" onClick={() => {
            if (eliminatedId != null && lastWordText.trim()) {
              update(d => { d.lastWords.push({ playerId: eliminatedId, text: lastWordText.trim() }) })
            }
            continueAfterVote()
          }}>{t('game.lastWord.save')}</button>
        </div>
      </div>
    )
  }

  const continueAfterVote = () => {
    setPostVote(null)
    setVoteIdx(0)
    setVoteGate(true)
    setVoteSelected(null)
  }

  // ---------- конец игры ----------
  const renderGameOver = () => {
    const winnerClass = g.winner === 'mafia' ? 'win-mafia' : g.winner === 'maniac' ? 'win-maniac' : g.winner === 'lovers' ? 'win-lovers' : 'win-town'
    const winnerKey = g.winner === 'mafia' ? 'mafiaWins' : g.winner === 'maniac' ? 'maniacWins' : g.winner === 'lovers' ? 'loversWins' : 'townWins'
    return (
      <div>
        <div className="gameover-hero">
          <div className="big-icon" style={{ fontSize: 72 }}>🏁</div>
          <h1 className={winnerClass}>{t(`game.gameover.${winnerKey}`)}</h1>
          {g.coinsEarned > 0 && <div className="coins-earn">🪙 {t('game.gameover.coinsEarned', { coins: g.coinsEarned })}</div>}
          {newAchv.length > 0 && (
            <div className="panel panel-pad" style={{ maxWidth: 420, margin: '12px auto' }}>
              <strong>🏆 {t('game.gameover.achievementsUnlocked')}</strong>
              {newAchv.map(id => <div key={id} className="muted">• {t(ACHIEVEMENTS.find(a => a.id === id)?.titleKey ?? id)}</div>)}
            </div>
          )}
        </div>
        <div className="panel panel-pad">
          <h2 style={{ marginTop: 0 }}>🃏 {t('game.gameover.revealAll')}</h2>
          <div className="reveal-grid">
            {g.players.map(p => (
              <div key={p.id} className={`reveal-card ${p.alive ? '' : 'dead'}`}>
                <div className="rname">{p.loverId != null ? '💞 ' : ''}{p.name}</div>
                <div className="rrole">{t(`roles.${p.role}`)}</div>
                <div className="muted" style={{ fontSize: 11 }}>{p.alive ? t('game.gameover.survived') : t('game.gameover.dead')}</div>
              </div>
            ))}
          </div>
          {g.lastWords.length > 0 && (
            <>
              <h3>🕯️ {t('game.lastWord.title', { name: '' }).replace('—', '').trim() || 'Последнее слово'}</h3>
              {g.lastWords.map((lw, i) => <p key={i} className="muted"><b>{g.players[lw.playerId].name}:</b> «{lw.text}»</p>)}
            </>
          )}
        </div>
        <div className="toolbar" style={{ justifyContent: 'center', marginTop: 16 }}>
          <button className="btn btn-primary btn-big" onClick={() => onRematch(config, names, roleCounts)}>🔁 {t('game.gameover.rematch')}</button>
          <button className="btn" onClick={onExit}>🏠 {t('game.gameover.toMenu')}</button>
        </div>
      </div>
    )
  }

  const renderPlayers = () => (
    <aside className="panel players-panel">
      <h3>{t('game.aliveList', { alive: alive.length, total })}</h3>
      {g.players.map(p => {
        const isMe = config.localSeat === p.id
        const reveal = g.phase === 'gameover' || (!p.alive && config.roleReveal === 'reveal') || isMe
        return (
          <div key={p.id} className={`player-chip ${p.alive ? '' : 'dead'} ${isMe ? 'self' : ''}`}>
            <span>{p.alive ? '🙂' : '💀'}</span>
            <span className="pname">{p.name}{p.loverId != null ? ' 💞' : ''}</span>
            <span className="role-tag">{reveal ? t(`roles.${p.role}`) : '???'}</span>
          </div>
        )
      })}
    </aside>
  )

  return (
    <div>
      <div className="phase-banner">
        <span className="phase-name">{phaseLabel}</span>
        <span className="muted">{alive.length}/{total} 👤</span>
      </div>
      {checkFlavor && (
        <div className="check-overlay">
          <div className="scene" style={{ width: 'min(560px, 100%)' }}>
            <div className="big-icon">🔍</div>
            <h2>{t('game.checkResult')}</h2>
            <p style={{ fontSize: 22, fontWeight: 900, color: 'var(--gold)' }}>{checkFlavor}</p>
            <button className="btn btn-primary" onClick={() => setCheckFlavor(null)}>{t('common.confirm')}</button>
          </div>
        </div>
      )}
      <div className="game-layout">
        <div>
          {g.phase === 'night' && renderNight()}
          {g.phase === 'morning' && renderMorning()}
          {g.phase === 'day' && renderDay()}
          {g.phase === 'vote' && renderVote()}
          {g.phase === 'gameover' && renderGameOver()}
        </div>
        {renderPlayers()}
      </div>
    </div>
  )
}

function FreeDiscussion({ seconds, left, setLeft, t }: { seconds: number; left: number; setLeft: (fn: (s: number) => number) => void; t: (k: string, o?: Record<string, unknown>) => string }) {
  useEffect(() => {
    if (left <= 0) return
    const id = window.setInterval(() => setLeft(s => s - 1), 1000)
    return () => window.clearInterval(id)
  }, [left, setLeft])
  return (
    <div style={{ width: '100%' }}>
      <p className="label">{t('game.day.freeDiscussion')} — {Math.max(left, 0)}s</p>
      {left > 0 && <div className="xp-bar"><div className="xp-fill" style={{ width: `${(left / seconds) * 100}%` }} /></div>}
    </div>
  )
}
