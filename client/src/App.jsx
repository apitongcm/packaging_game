import { useState } from 'react';
import MainMenu from './components/MainMenu.jsx';
import RaceScreen from './components/RaceScreen.jsx';

export default function App() {
  const [settings, setSettings] = useState(null);
  return settings ? <RaceScreen settings={settings} onExit={() => setSettings(null)} /> : <MainMenu onStart={setSettings} />;
}
