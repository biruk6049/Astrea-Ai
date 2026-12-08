import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import '@fontsource/familjen-grotesk/500.css';
import '@fontsource/familjen-grotesk/700.css';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/martian-mono/400.css';
import App from './App.jsx';
import { Toasts } from './ui.jsx';
import './styles/base.css';
import './styles/landing.css';
import './styles/app.css';

createRoot(document.getElementById('root')).render(
  <MotionConfig reducedMotion="user"><Toasts><App /></Toasts></MotionConfig>,
);
