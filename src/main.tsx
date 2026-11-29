import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/win95.css';
import { App } from './App';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { registerServiceWorker } from './pwa';

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);

// Offline study: production builds register the service worker once the page has loaded.
if (import.meta.env.PROD && typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    void registerServiceWorker({ prod: true, navigator: typeof navigator === 'undefined' ? undefined : navigator });
  });
}
