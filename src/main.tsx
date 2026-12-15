import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { applyAppThemeToDocument, loadSavedAppColorTheme, loadSavedThemeMode } from './data/appThemes.ts';
import { getActiveAuthSession } from './utils/authService.ts';

// Synchronously apply theme before React renders to ensure guaranteed light default without flash
try {
  const initialUser = getActiveAuthSession();
  const initialMode = loadSavedThemeMode(initialUser?.id);
  const initialColor = loadSavedAppColorTheme(initialUser?.id);
  applyAppThemeToDocument(initialMode, initialColor, undefined, initialUser?.id);
} catch {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.add('light');
    document.documentElement.classList.remove('dark');
  }
}

createRoot(document.getElementById('root')!).render(<App />);
