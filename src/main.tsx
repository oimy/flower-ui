import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app.tsx';
import './css/index.css';

if (import.meta.env.MODE === 'mock') {
    const { startMockApi } = await import('./main/mocks');
    await startMockApi();
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
