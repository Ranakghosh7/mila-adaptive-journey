import React from 'react';
import { createRoot } from 'react-dom/client';
import Journey from './Journey.jsx';
import journey from './data/journey.json';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Journey config={journey} />
  </React.StrictMode>,
);
