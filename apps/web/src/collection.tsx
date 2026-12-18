import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import './i18n'
import './styles.css'
import AssetLibraryScreen from './screens/AssetLibraryScreen'

function CollectionApp() {
  return (
    <div className="app">
      <main className="content">
        <AssetLibraryScreen onBack={() => window.location.assign('/')} />
      </main>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CollectionApp />
  </StrictMode>,
)
