import React, { useState, useEffect } from 'react';
import './Navbar.css';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '⬡' },
  { id: 'tasks', label: 'Tasks', icon: '◈' },
  { id: 'pipeline', label: 'Pipeline', icon: '⬢' }
];

export default function Navbar({ activePage, setActivePage }) {
  const [scrolled, setScrolled] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="navbar-inner">
        <div className="navbar-brand">
          <div className="brand-logo">
            <span className="brand-icon">▲</span>
          </div>
          <div className="brand-text">
            <span className="brand-name">DevFlow</span>
            <span className="brand-version">v1.0.0</span>
          </div>
        </div>

        <nav className="navbar-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
              {activePage === item.id && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>

        <div className="navbar-status">
          <div className="status-live">
            <span className="live-dot" />
            <span className="live-text">LIVE</span>
          </div>
          <div className="status-time">
            {time.toLocaleTimeString('en-US', { hour12: false })}
          </div>
        </div>
      </div>
    </header>
  );
}
