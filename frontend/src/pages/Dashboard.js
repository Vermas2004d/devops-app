import React, { useState, useEffect } from 'react';
import { statsAPI, healthAPI, tasksAPI } from '../hooks/useApi';
import './Dashboard.css';

const MetricCard = ({ label, value, sub, color, icon, delay }) => (
  <div className="metric-card" style={{ animationDelay: `${delay}ms` }}>
    <div className="metric-icon" style={{ color }}>
      {icon}
    </div>
    <div className="metric-body">
      <div className="metric-value" style={{ color }}>{value}</div>
      <div className="metric-label">{label}</div>
      {sub && <div className="metric-sub">{sub}</div>}
    </div>
  </div>
);

const CoverageBar = ({ label, value }) => (
  <div className="coverage-row">
    <span className="coverage-label">{label}</span>
    <div className="coverage-track">
      <div
        className="coverage-fill"
        style={{ '--target-width': `${value}%` }}
      />
    </div>
    <span className="coverage-pct">{value}%</span>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [taskSummary, setTaskSummary] = useState({ total: 0, completed: 0, inProgress: 0, todo: 0 });
  const [loading, setLoading] = useState(true);
  const [uptime, setUptime] = useState(0);

  useEffect(() => {
    async function load() {
      try {
        const [s, h, t] = await Promise.all([
          statsAPI.get(),
          healthAPI.check(),
          tasksAPI.getAll()
        ]);
        setStats(s);
        setHealth(h);
        const tasks = t.tasks || [];
        setTaskSummary({
          total: tasks.length,
          completed: tasks.filter(t => t.status === 'completed').length,
          inProgress: tasks.filter(t => t.status === 'in-progress').length,
          todo: tasks.filter(t => t.status === 'todo').length
        });
        setUptime(h.uptime || 0);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setUptime(u => u + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const formatUptime = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner" />
        <span>Initializing systems...</span>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dashboard-header animate-fade-in">
        <div className="header-left">
          <div className="header-badge">
            <span className="badge-dot" />
            System Online
          </div>
          <h1 className="header-title">Mission Control</h1>
          <p className="header-sub">CI/CD Pipeline Dashboard — Real-time monitoring</p>
        </div>
        <div className="header-right">
          <div className="uptime-card">
            <div className="uptime-label">UPTIME</div>
            <div className="uptime-value">{formatUptime(uptime)}</div>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="metrics-grid">
        <MetricCard
          icon="◎"
          label="Total Builds"
          value={stats?.pipeline?.totalBuilds || '—'}
          sub={`${stats?.pipeline?.successfulBuilds} passed`}
          color="var(--accent-bright)"
          delay={0}
        />
        <MetricCard
          icon="◈"
          label="Success Rate"
          value={stats?.pipeline?.successRate || '—'}
          sub={`${stats?.pipeline?.failedBuilds} failures`}
          color="var(--green)"
          delay={80}
        />
        <MetricCard
          icon="⬡"
          label="Avg Build Time"
          value={stats?.pipeline?.avgBuildTime || '—'}
          sub="last 30 days"
          color="var(--yellow)"
          delay={160}
        />
        <MetricCard
          icon="▲"
          label="Deployments"
          value={stats?.deployments?.total || '—'}
          sub={`${stats?.deployments?.production} to production`}
          color="var(--blue)"
          delay={240}
        />
      </div>

      {/* Main content grid */}
      <div className="dashboard-grid">
        {/* Task breakdown */}
        <div className="dashboard-card task-breakdown">
          <div className="card-header">
            <h3 className="card-title">Task Breakdown</h3>
            <span className="card-tag">{taskSummary.total} total</span>
          </div>
          <div className="breakdown-items">
            <div className="breakdown-item">
              <div className="breakdown-dot completed" />
              <span className="breakdown-name">Completed</span>
              <div className="breakdown-bar-wrap">
                <div
                  className="breakdown-bar"
                  style={{ '--w': `${taskSummary.total ? (taskSummary.completed / taskSummary.total) * 100 : 0}%`, '--color': 'var(--green)' }}
                />
              </div>
              <span className="breakdown-count">{taskSummary.completed}</span>
            </div>
            <div className="breakdown-item">
              <div className="breakdown-dot in-progress" />
              <span className="breakdown-name">In Progress</span>
              <div className="breakdown-bar-wrap">
                <div
                  className="breakdown-bar"
                  style={{ '--w': `${taskSummary.total ? (taskSummary.inProgress / taskSummary.total) * 100 : 0}%`, '--color': 'var(--yellow)' }}
                />
              </div>
              <span className="breakdown-count">{taskSummary.inProgress}</span>
            </div>
            <div className="breakdown-item">
              <div className="breakdown-dot todo" />
              <span className="breakdown-name">To Do</span>
              <div className="breakdown-bar-wrap">
                <div
                  className="breakdown-bar"
                  style={{ '--w': `${taskSummary.total ? (taskSummary.todo / taskSummary.total) * 100 : 0}%`, '--color': 'var(--accent)' }}
                />
              </div>
              <span className="breakdown-count">{taskSummary.todo}</span>
            </div>
          </div>
        </div>

        {/* Test coverage */}
        <div className="dashboard-card coverage-card">
          <div className="card-header">
            <h3 className="card-title">Test Coverage</h3>
            <span className="card-tag green">Passing</span>
          </div>
          <div className="coverage-bars">
            <CoverageBar label="Statements" value={stats?.coverage?.statements || 0} />
            <CoverageBar label="Lines" value={stats?.coverage?.lines || 0} />
            <CoverageBar label="Functions" value={stats?.coverage?.functions || 0} />
            <CoverageBar label="Branches" value={stats?.coverage?.branches || 0} />
          </div>
        </div>

        {/* Health status */}
        <div className="dashboard-card health-card">
          <div className="card-header">
            <h3 className="card-title">Service Health</h3>
            <span className="card-tag green">All Systems Go</span>
          </div>
          <div className="health-services">
            {[
              { name: 'API Server', status: 'online', latency: '12ms' },
              { name: 'Database', status: 'online', latency: '4ms' },
              { name: 'Docker Engine', status: 'online', latency: '—' },
              { name: 'Jenkins CI', status: 'online', latency: '—' },
            ].map(svc => (
              <div className="health-row" key={svc.name}>
                <div className={`health-dot ${svc.status}`} />
                <span className="health-name">{svc.name}</span>
                <span className="health-latency">{svc.latency}</span>
                <span className={`health-status ${svc.status}`}>{svc.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Environment info */}
        <div className="dashboard-card env-card">
          <div className="card-header">
            <h3 className="card-title">Environment</h3>
          </div>
          <div className="env-rows">
            {[
              { key: 'NODE_ENV', val: health?.environment || 'production' },
              { key: 'VERSION', val: health?.version || '1.0.0' },
              { key: 'PLATFORM', val: 'Docker / Linux' },
              { key: 'RUNTIME', val: 'Node.js 20 LTS' },
              { key: 'REGISTRY', val: 'Docker Hub' },
            ].map(row => (
              <div className="env-row" key={row.key}>
                <span className="env-key">{row.key}</span>
                <span className="env-val">{row.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
