import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { tasksAPI } from '../hooks/useApi';
import './Tasks.css';

const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['todo', 'in-progress', 'completed'];

const PRIORITY_META = {
  low: { color: 'var(--blue)', label: 'Low' },
  medium: { color: 'var(--yellow)', label: 'Medium' },
  high: { color: 'var(--red)', label: 'High' }
};

const STATUS_META = {
  todo: { color: 'var(--text-muted)', label: 'To Do', bg: 'rgba(255,255,255,0.05)' },
  'in-progress': { color: 'var(--yellow)', label: 'In Progress', bg: 'var(--yellow-dim)' },
  completed: { color: 'var(--green)', label: 'Completed', bg: 'var(--green-dim)' }
};

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'medium',
    status: task?.status || 'todo'
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!form.title.trim()) return toast.error('Title is required');
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{task ? 'Edit Task' : 'New Task'}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              className="form-input"
              placeholder="Task title..."
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input form-textarea"
              placeholder="Describe the task..."
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Priority</label>
              <div className="form-select-group">
                {PRIORITIES.map(p => (
                  <button
                    key={p}
                    className={`select-btn ${form.priority === p ? 'active' : ''}`}
                    style={{ '--color': PRIORITY_META[p].color }}
                    onClick={() => setForm(f => ({ ...f, priority: p }))}
                  >
                    {PRIORITY_META[p].label}
                  </button>
                ))}
              </div>
            </div>
            {task && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="form-select-group">
                  {STATUSES.map(s => (
                    <button
                      key={s}
                      className={`select-btn ${form.status === s ? 'active' : ''}`}
                      style={{ '--color': STATUS_META[s].color }}
                      onClick={() => setForm(f => ({ ...f, status: s }))}
                    >
                      {STATUS_META[s].label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving...' : task ? 'Update Task' : 'Create Task'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const [deleting, setDeleting] = useState(false);
  const p = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const s = STATUS_META[task.status] || STATUS_META.todo;

  const handleDelete = async () => {
    setDeleting(true);
    await onDelete(task.id);
    setDeleting(false);
  };

  const cycleStatus = () => {
    const idx = STATUSES.indexOf(task.status);
    const next = STATUSES[(idx + 1) % STATUSES.length];
    onStatusChange(task.id, next);
  };

  return (
    <div className={`task-card ${deleting ? 'deleting' : ''}`}>
      <div className="task-card-top">
        <button
          className="task-status-btn"
          style={{ '--sc': s.color, '--sb': s.bg }}
          onClick={cycleStatus}
          title="Click to cycle status"
        >
          {s.label}
        </button>
        <span
          className="task-priority"
          style={{ color: p.color }}
        >
          ▲ {p.label}
        </span>
      </div>
      <h4 className="task-title">{task.title}</h4>
      {task.description && (
        <p className="task-desc">{task.description}</p>
      )}
      <div className="task-footer">
        <span className="task-date">
          {new Date(task.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>
        <div className="task-actions">
          <button className="task-btn edit" onClick={() => onEdit(task)} title="Edit">✎</button>
          <button className="task-btn delete" onClick={handleDelete} title="Delete">⌫</button>
        </div>
      </div>
    </div>
  );
}

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(null); // null | 'create' | task object

  const load = useCallback(async () => {
    try {
      const data = await tasksAPI.getAll();
      setTasks(data.tasks || []);
    } catch (e) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (form) => {
    try {
      if (modal && modal.id) {
        const updated = await tasksAPI.update(modal.id, form);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        toast.success('Task updated');
      } else {
        const created = await tasksAPI.create(form);
        setTasks(prev => [...prev, created]);
        toast.success('Task created');
      }
    } catch (e) {
      toast.error(e.message);
      throw e;
    }
  };

  const handleDelete = async (id) => {
    try {
      await tasksAPI.delete(id);
      setTasks(prev => prev.filter(t => t.id !== id));
      toast.success('Task deleted');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const updated = await tasksAPI.update(id, { status });
      setTasks(prev => prev.map(t => t.id === id ? updated : t));
    } catch (e) {
      toast.error(e.message);
    }
  };

  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);
  const counts = {
    all: tasks.length,
    todo: tasks.filter(t => t.status === 'todo').length,
    'in-progress': tasks.filter(t => t.status === 'in-progress').length,
    completed: tasks.filter(t => t.status === 'completed').length
  };

  return (
    <div className="tasks-page">
      <div className="tasks-header animate-fade-in">
        <div>
          <h1 className="page-title">Task Board</h1>
          <p className="page-sub">Manage and track your development tasks</p>
        </div>
        <button className="btn-primary" onClick={() => setModal('create')}>
          + New Task
        </button>
      </div>

      <div className="tasks-filters">
        {[
          { key: 'all', label: 'All Tasks' },
          { key: 'todo', label: 'To Do' },
          { key: 'in-progress', label: 'In Progress' },
          { key: 'completed', label: 'Completed' }
        ].map(f => (
          <button
            key={f.key}
            className={`filter-btn ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
            <span className="filter-count">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="tasks-loading">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="task-skeleton" style={{ animationDelay: `${i * 80}ms` }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="tasks-empty">
          <div className="empty-icon">◈</div>
          <p>No tasks found</p>
          <button className="btn-ghost" onClick={() => setModal('create')}>Create one</button>
        </div>
      ) : (
        <div className="tasks-grid">
          {filtered.map((task, i) => (
            <div key={task.id} style={{ animationDelay: `${i * 60}ms` }} className="animate-fade-in">
              <TaskCard
                task={task}
                onEdit={setModal}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
              />
            </div>
          ))}
        </div>
      )}

      {modal && (
        <TaskModal
          task={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
