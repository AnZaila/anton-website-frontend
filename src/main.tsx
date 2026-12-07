import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/material-icons-outlined';

import { Providers } from './providers';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers />
  </StrictMode>,
);
