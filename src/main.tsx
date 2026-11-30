import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerShapeGridServiceWorker } from './games/shape-grid/hooks/usePWA';

registerShapeGridServiceWorker();

createRoot(document.getElementById('root')!).render(<App />);
