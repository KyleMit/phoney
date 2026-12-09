import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import { installLockdown } from './lockdown';
import { registerServiceWorker } from './pwa';
import { Boot } from './Boot';

installLockdown();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Boot />
  </StrictMode>,
);

registerServiceWorker();
