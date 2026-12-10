import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root')!;

// Notify Streamlit host and keep iframe height synced to rendered content so page scrolls smoothly
if (typeof window !== 'undefined' && window.parent !== window) {
  document.documentElement.classList.add('st-embedded');

  window.parent.postMessage(
    { isStreamlitMessage: true, type: 'streamlit:componentReady', apiVersion: 1 },
    '*'
  );

  let lastSentHeight = 0;
  let rafId = 0;

  const syncFrameHeight = () => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const contentHeight = Math.ceil(rootEl.getBoundingClientRect().height);
      const targetHeight = Math.max(760, contentHeight);
      if (Math.abs(targetHeight - lastSentHeight) >= 2) {
        lastSentHeight = targetHeight;
        window.parent.postMessage(
          { isStreamlitMessage: true, type: 'streamlit:setFrameHeight', height: targetHeight },
          '*'
        );
      }
    });
  };

  syncFrameHeight();
  window.addEventListener('resize', syncFrameHeight);

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(syncFrameHeight);
    observer.observe(rootEl);
  }
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
