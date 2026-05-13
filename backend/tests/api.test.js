const request = require('supertest');
const app = require('../src/app');

describe('Health Check', () => {
  it('GET /api/health should return healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body).toHaveProperty('timestamp');
    expect(res.body).toHaveProperty('uptime');
  });
});

describe('Tasks API', () => {
  let createdTaskId;

  it('GET /api/tasks should return list of tasks', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('tasks');
    expect(Array.isArray(res.body.tasks)).toBe(true);
    expect(res.body).toHaveProperty('total');
  });

  it('POST /api/tasks should create a new task', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Test Task', description: 'A test task', priority: 'high' });
    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe('Test Task');
    expect(res.body.priority).toBe('high');
    expect(res.body.status).toBe('todo');
    createdTaskId = res.body.id;
  });

  it('POST /api/tasks should fail without title', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ description: 'No title task' });
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('GET /api/tasks/:id should return a specific task', async () => {
    const res = await request(app).get(`/api/tasks/${createdTaskId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe(createdTaskId);
  });

  it('PUT /api/tasks/:id should update a task', async () => {
    const res = await request(app)
      .put(`/api/tasks/${createdTaskId}`)
      .send({ status: 'in-progress', title: 'Updated Task' });
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('in-progress');
    expect(res.body.title).toBe('Updated Task');
  });

  it('DELETE /api/tasks/:id should delete a task', async () => {
    const res = await request(app).delete(`/api/tasks/${createdTaskId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe('Task deleted successfully');
  });

  it('GET /api/tasks/:id should return 404 for deleted task', async () => {
    const res = await request(app).get(`/api/tasks/${createdTaskId}`);
    expect(res.statusCode).toBe(404);
  });
});

describe('Stats API', () => {
  it('GET /api/stats should return pipeline statistics', async () => {
    const res = await request(app).get('/api/stats');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('pipeline');
    expect(res.body).toHaveProperty('deployments');
    expect(res.body).toHaveProperty('coverage');
  });
});

describe('404 Handler', () => {
  it('should return 404 for unknown routes', async () => {
    const res = await request(app).get('/api/unknown-route');
    expect(res.statusCode).toBe(404);
  });
});
