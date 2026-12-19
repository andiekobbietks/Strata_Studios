import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { StudioTooltipProvider } from './components/StudioTooltip.tsx';
import './index.css';

// Register service worker for offline shell caching & seamless auto-updates
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StudioTooltipProvider>
    <App />
  </StudioTooltipProvider>
);
