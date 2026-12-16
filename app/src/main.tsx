import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { fuenteDemo } from './data/demo';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App fuente={fuenteDemo} />
  </StrictMode>,
);
