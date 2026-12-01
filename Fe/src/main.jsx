// Migrated from: HTML template root entry and asset stylesheets
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

import './styles/swiper-bundle.min.css';
import './styles/scrollCue.css';
import './styles/tabler-icons.min.css';
import './styles/style.css';
import './styles/caregiv-fixes.css';
import './utils/scrollCue.min.js';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
