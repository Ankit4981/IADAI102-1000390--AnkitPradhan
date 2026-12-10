import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Notify Streamlit host when embedded as a custom Streamlit component
if (typeof window !== 'undefined' && window.parent !== window) {
  window.parent.postMessage(
    { isStreamlitMessage: true, type: 'streamlit:componentReady', apiVersion: 1 },
    '*'
  );

  const syncFrameHeight = () => {
    let targetHeight = 900;
    try {
      if (window.top && window.top.innerHeight > 0) {
        targetHeight = window.top.innerHeight;
      }
    } catch {
      targetHeight = 900;
    }
    window.parent.postMessage(
      { isStreamlitMessage: true, type: 'streamlit:setFrameHeight', height: targetHeight },
      '*'
    );
  };

  syncFrameHeight();
  window.addEventListener('resize', syncFrameHeight);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
