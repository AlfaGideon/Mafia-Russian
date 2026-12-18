import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import MainMenu from './screens/MainMenu'
import LobbyScreen from './screens/LobbyScreen'
import GameScreen from './screens/GameScreen'
import ProfileScreen from './screens/ProfileScreen'
import ShopScreen from './screens/ShopScreen'
import RulesScreen from './screens/RulesScreen'
import { useProfile } from './state/profileStore'
import { setLanguage } from './i18n'
import type { LobbyConfig, RoleKey } from './domain/types'

type Screen = 'menu' | 'lobby' | 'game' | 'profile' | 'shop' | 'rules'

interface Session {
  config: LobbyConfig
  names: string[]
  roleCounts: Record<RoleKey, number>
  id: number
}

export default function App() {
  const { t, i18n } = useTranslation()
  const [screen, setScreen] = useState<Screen>('menu')
  const [session, setSession] = useState<Session | null>(null)
  const equippedPalette = useProfile(s => s.equippedPalette)
  const lang = i18n.language === 'en' ? 'en' : 'ru'

  const startGame = (config: LobbyConfig, names: string[], roleCounts: Record<RoleKey, number>) => {
    setSession(s => ({ config, names, roleCounts, id: (s?.id ?? 0) + 1 }))
    setScreen('game')
  }

  return (
    <div className={`app ${equippedPalette === 'palette_redblack' ? 'palette-redblack' : ''}`}>
      <header className="topbar">
        <div className="topbar-inner">
          <button className="logo" onClick={() => setScreen('menu')} aria-label="Home">
            <span className="logo-icon">🕴️</span>
            <span className="logo-text">{t('app.title')}</span>
          </button>
          <div className="topbar-right">
            <button className="lang-switch" onClick={() => setLanguage(lang === 'ru' ? 'en' : 'ru')}>
              {lang === 'ru' ? 'EN' : 'RU'}
            </button>
          </div>
        </div>
      </header>
      <main className="content">
        {screen === 'menu' && <MainMenu onNavigate={setScreen} />}
        {screen === 'lobby' && <LobbyScreen onBack={() => setScreen('menu')} onStart={startGame} />}
        {screen === 'game' && session && (
          <GameScreen
            key={session.id}
            config={session.config}
            names={session.names}
            roleCounts={session.roleCounts}
            onExit={() => setScreen('menu')}
            onRematch={(config, names, roleCounts) => startGame(config, names, roleCounts)}
          />
        )}
        {screen === 'profile' && <ProfileScreen onBack={() => setScreen('menu')} />}
        {screen === 'shop' && <ShopScreen onBack={() => setScreen('menu')} />}
        {screen === 'rules' && <RulesScreen onBack={() => setScreen('menu')} />}
      </main>
    </div>
  )
}
