import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

// Detect Google Maps Platform auth & quota errors before rendering
window.gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-map-auth-error'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError(...args);
  const msg = args.map(a => String(a)).join(' ');
  if (
    msg.includes('InvalidKeyMapError') ||
    msg.includes('ApiNotActivatedMapError') ||
    msg.includes('RefererNotAllowedMapError') ||
    msg.includes('ExpiredKeyMapError')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-map-auth-error'));
  } else if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(<App />);
