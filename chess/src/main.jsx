import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import GameSettingsProvider from './context/GameSettingsProvider.jsx'
import { PlayerProvider } from './context/PlayerContext.jsx'
import { Provider } from 'react-redux'
import { store } from './store/store.js'
import './index.css'
import App from './App.jsx'

// BrowserRouter lets the app change pages (/, /play, /about...)
// without reloading the browser.
// GameSettingsProvider shares the game settings with every page (see context/).
// PlayerProvider shares the player profile used by the Dashboard page.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Provider store={store}>
        <PlayerProvider>
          <GameSettingsProvider>
            <App />
          </GameSettingsProvider>
        </PlayerProvider>
      </Provider>
    </BrowserRouter>
  </StrictMode>,
)
