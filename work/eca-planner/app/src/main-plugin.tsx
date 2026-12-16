import React from 'react';
import ReactDOM from 'react-dom/client';
import AppPlugin from './AppPlugin';

ReactDOM.createRoot(document.getElementById('hs-eca-planner')!).render(
  <React.StrictMode>
    <AppPlugin />
  </React.StrictMode>,
);
