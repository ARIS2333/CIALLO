import React from 'react';
import { createRoot } from 'react-dom/client';
import OptionsApp from './OptionsApp';

// Create root and render the app
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <OptionsApp />
    </React.StrictMode>
  );
}