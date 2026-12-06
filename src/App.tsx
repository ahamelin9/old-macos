// Context
import { WindowProvider } from './contexts/WindowContext';
import { SpotifyProvider } from './contexts/SpotifyContext';
import { SettingsProvider } from './contexts/SettingsContext';
// Components
import Shell from './components/OS/Shell';

function App() {
  return (
    <SettingsProvider>
      <SpotifyProvider>
        <WindowProvider>
          <Shell />
        </WindowProvider>
      </SpotifyProvider>
    </SettingsProvider>
  );
}

export default App;