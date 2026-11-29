import {createRoot} from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import App from './App.tsx';
import { initializeAccent } from './services/accent';
import './index.css';

if (Capacitor.getPlatform() === 'android') {
  document.documentElement.classList.add('android-shell');
}

initializeAccent();
createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch((error) => {
    console.warn('Could not enable offline launch:', error);
  });
}
