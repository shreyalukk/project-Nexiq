import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import './styles/landing.css';
import './styles/auth.css';
import './styles/redesign.css';
import './styles/platform.css';
import App from './App';
import AppErrorBoundary from './components/AppErrorBoundary';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
