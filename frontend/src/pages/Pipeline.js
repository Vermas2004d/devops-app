import React, { useState, useEffect } from 'react';
import './Pipeline.css';

const STAGES = [
  { id: 'checkout', name: 'Checkout', icon: '⬡', duration: '0:08', desc: 'Clone repository & verify branch' },
  { id: 'install', name: 'Install Deps', icon: '◎', duration: '0:42', desc: 'npm ci — clean install from lockfile' },
  { id: 'lint', name: 'Lint', icon: '◈', duration: '0:12', desc: 'ESLint + Prettier code quality check' },
  { id: 'test', name: 'Test', icon: '▲', duration: '1:04', desc: 'Jest unit tests with coverage report' },
  { id: 'build', name: 'Build', icon: '⬢', duration: '0:58', desc: 'Docker multi-stage build (frontend + backend)' },
  { id: 'push', name: 'Push Image', icon: '◉', duration: '0:34', desc: 'Tag and push to Docker Hub registry' },
  { id: 'deploy', name: 'Deploy', icon: '◆', duration: '0:28', desc: 'Rolling update via docker-compose pull & up' },
  { id: 'health', name: 'Health Check', icon: '◌', duration: '0:15', desc: 'Verify all services are responding' },
];

const BUILDS = [
  { id: '#48', branch: 'main', commit: 'a3f9b2c', message: 'feat: add pipeline dashboard page', status: 'success', duration: '4m 21s', time: '2 min ago', triggered: 'push' },
  { id: '#47', branch: 'main', commit: 'e7d1a4f', message: 'fix: task status cycle logic', status: 'success', duration: '3m 58s', time: '1h ago', triggered: 'push' },
  { id: '#46', branch: 'feature/tasks', commit: 'c2b8e91', message: 'feat: task CRUD operations', status: 'success', duration: '4m 02s', time: '3h ago', triggered: 'PR' },
  { id: '#45', branch: 'main', commit: 'f4a5d78', message: 'test: add API endpoint coverage', status: 'failed', duration: '1m 12s', time: '5h ago', triggered: 'push' },
  { id: '#44', branch: 'main', commit: '9c3e2b6', message: 'chore: update dependencies', status: 'success', duration: '3m 44s', time: '1d ago', triggered: 'push' },
];

function PipelineStage({ stage, index, active, running }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), index * 80);
    return () => clearTimeout(t);
  }, [index]);

  const stageStatus = index < active ? 'done' :
                      index === active && running ? 'running' :
                      index === active ? 'done' : 'pending';

  return (
    <div className={`pipeline-stage ${stageStatus} ${visible ? 'visible' : ''}`}>
      <div className="stage-connector">
        <div className="stage-line" />
        <div className="stage-dot">
          {stageStatus === 'running' ? (
            <div className="stage-spinner" />
          ) : stageStatus === 'done' ? (
            <span className="stage-check">✓</span>
          ) : (
            <span className="stage-icon">{stage.icon}</span>
          )}
        </div>
        <div className="stage-line" />
      </div>
      <div className="stage-info">
        <div className="stage-name">{stage.name}</div>
        <div className="stage-desc">{stage.desc}</div>
        <div className="stage-dur">{stageStatus === 'pending' ? '—' : stage.duration}</div>
      </div>
    </div>
  );
}

export default function Pipeline() {
  const [activeStage, setActiveStage] = useState(7);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedBuild, setSelectedBuild] = useState(BUILDS[0]);

  const runPipeline = () => {
    setIsRunning(true);
    setActiveStage(0);
    setProgress(0);
    let stage = 0;
    const interval = setInterval(() => {
      stage++;
      setActiveStage(stage);
      setProgress(Math.round((stage / STAGES.length) * 100));
      if (stage >= STAGES.length) {
        clearInterval(interval);
        setIsRunning(false);
        setProgress(100);
      }
    }, 600);
  };

  return (
    <div className="pipeline-page">
      <div className="pipeline-header animate-fade-in">
        <div>
          <h1 className="page-title">CI/CD Pipeline</h1>
          <p className="page-sub">Declarative Jenkins pipeline — automated build, test & deploy</p>
        </div>
        <button className={`run-btn ${isRunning ? 'running' : ''}`} onClick={runPipeline} disabled={isRunning}>
          {isRunning ? (
            <><span className="run-spinner" /> Running...</>
          ) : (
            <><span>▶</span> Trigger Build</>
          )}
        </button>
      </div>

      {/* Progress bar */}
      {(isRunning || progress > 0) && (
        <div className="pipeline-progress-wrap">
          <div className="pipeline-progress-bar" style={{ width: `${progress}%` }} />
          <span className="pipeline-progress-label">{progress}%</span>
        </div>
      )}

      {/* Stages */}
      <div className="pipeline-stages-container">
        <div className="stages-header">
          <span className="stages-title">Pipeline Stages</span>
          <span className={`stages-status ${isRunning ? 'running' : 'idle'}`}>
            {isRunning ? 'Running' : activeStage >= STAGES.length ? 'Passed' : 'Ready'}
          </span>
        </div>
        <div className="pipeline-stages">
          {STAGES.map((stage, i) => (
            <PipelineStage
              key={stage.id}
              stage={stage}
              index={i}
              active={activeStage}
              running={isRunning}
            />
          ))}
        </div>
      </div>

      {/* Build history + selected build detail */}
      <div className="pipeline-bottom-grid">
        <div className="builds-card">
          <div className="card-header">
            <h3 className="card-title">Build History</h3>
            <span className="card-tag">Last 5 runs</span>
          </div>
          <div className="builds-list">
            {BUILDS.map(build => (
              <div
                key={build.id}
                className={`build-row ${selectedBuild.id === build.id ? 'selected' : ''}`}
                onClick={() => setSelectedBuild(build)}
              >
                <div className={`build-status-dot ${build.status}`} />
                <div className="build-main">
                  <div className="build-id-msg">
                    <span className="build-id">{build.id}</span>
                    <span className="build-msg">{build.message}</span>
                  </div>
                  <div className="build-meta">
                    <span className="build-branch">⎇ {build.branch}</span>
                    <span className="build-commit">{build.commit}</span>
                  </div>
                </div>
                <div className="build-right">
                  <span className={`build-badge ${build.status}`}>{build.status}</span>
                  <span className="build-time">{build.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="build-detail-card">
          <div className="card-header">
            <h3 className="card-title">Build {selectedBuild.id}</h3>
            <span className={`card-tag ${selectedBuild.status === 'success' ? 'green' : 'red'}`}>
              {selectedBuild.status}
            </span>
          </div>
          <div className="build-detail-rows">
            {[
              { k: 'Branch', v: selectedBuild.branch },
              { k: 'Commit', v: selectedBuild.commit },
              { k: 'Duration', v: selectedBuild.duration },
              { k: 'Triggered by', v: selectedBuild.triggered },
              { k: 'When', v: selectedBuild.time },
            ].map(r => (
              <div className="detail-row" key={r.k}>
                <span className="detail-key">{r.k}</span>
                <span className="detail-val">{r.v}</span>
              </div>
            ))}
          </div>
          <div className="build-log">
            <div className="log-header">
              <span>Console Output</span>
              <span className="log-badge">STDOUT</span>
            </div>
            <div className="log-body">
              <p><span className="log-step">[checkout]</span> Cloning repository...</p>
              <p><span className="log-step">[checkout]</span> Branch: {selectedBuild.branch}</p>
              <p><span className="log-step">[install]</span> npm ci --prefer-offline</p>
              <p><span className="log-step">[test]</span> PASS tests/api.test.js (8 tests)</p>
              <p><span className="log-step">[build]</span> Building Docker images...</p>
              <p><span className="log-step">[push]</span> Pushing to registry...</p>
              {selectedBuild.status === 'success' ? (
                <p className="log-success"><span className="log-step">[deploy]</span> ✓ Deployment successful</p>
              ) : (
                <p className="log-error"><span className="log-step">[test]</span> ✗ Test suite failed</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
