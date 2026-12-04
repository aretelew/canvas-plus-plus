import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { applyScheme } from './scheme';
import '@/styles/ui.css';

applyScheme();

const container = document.body.appendChild(document.createElement('div'));

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
