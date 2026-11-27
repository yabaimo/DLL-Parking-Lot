import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ParkingDataProvider } from './context/ParkingDataContext.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ParkingDataProvider><App /></ParkingDataProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
