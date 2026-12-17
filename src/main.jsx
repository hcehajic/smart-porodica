import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/baloo-2/500.css';
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import './index.css';
import { App } from './app/App';
import { SessionProvider } from './lib/session';
import { AuthProvider } from './lib/auth';
import { firebaseEnabled } from './lib/firebase';
import { InstallBanner } from './app/InstallBanner';
import { UpdatePrompt } from './app/UpdatePrompt';

const tree = (
  <BrowserRouter>
    <SessionProvider>
      <App />
    </SessionProvider>
    <InstallBanner />
    <UpdatePrompt />
  </BrowserRouter>
);

createRoot(document.getElementById('root')).render(
  <StrictMode>{firebaseEnabled ? <AuthProvider>{tree}</AuthProvider> : tree}</StrictMode>,
);
