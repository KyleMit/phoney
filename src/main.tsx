import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import './styles/animations.css';
import { installLockdown } from './lockdown';
import { recoverInstalledFullscreen, registerServiceWorker } from './pwa';
import { PhoneShell } from './shell/PhoneShell';
import { parseShellConfig } from './shell/config';

installLockdown();
recoverInstalledFullscreen();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PhoneShell config={parseShellConfig(location.search)} />
  </StrictMode>,
);

registerServiceWorker();
