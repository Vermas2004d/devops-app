import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import Pipeline from './pages/Pipeline';
import Navbar from './components/Navbar';
import './App.css';

function App() {
  const [activePage, setActivePage] = useState('dashboard');

  const pages = {
    dashboard: <Dashboard />,
    tasks: <Tasks />,
    pipeline: <Pipeline />
  };

  return (
    <div className="app-container">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#13131f',
            color: '#f0f0ff',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '13px'
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#0a0a0f' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#0a0a0f' } }
        }}
      />
      <Navbar activePage={activePage} setActivePage={setActivePage} />
      <main className="main-content">
        {pages[activePage]}
      </main>
    </div>
  );
}

export default App;
