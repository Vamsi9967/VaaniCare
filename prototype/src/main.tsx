import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import { log } from './log';

// Log every tap inside the phone so the session log shows what the participant pressed.
document.addEventListener(
  'click',
  (e) => {
    const el = (e.target as HTMLElement).closest('.device button, .device [role="radio"]');
    if (el) log('tap', (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 80));
  },
  true,
);

createRoot(document.getElementById('root')!).render(<App />);
