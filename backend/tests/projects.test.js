const request = require('supertest');
const { app } = require('../src/index');

describe('Projects API', () => {
  afterAll(async () => {
    // Allow open handles (server, sockets) to close gracefully
    await new Promise((resolve) => setTimeout(resolve, 500));
  });

  // ---- GET /api/projects ----
  it('GET /api/projects returns 200 with an array', async () => {
    const res = await request(app).get('/api/projects');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  // ---- GET /api/projects/featured ----
  it('GET /api/projects/featured returns only featured projects', async () => {
    const res = await request(app).get('/api/projects/featured');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);

    // Every returned project should be marked as featured
    res.body.data.forEach((project) => {
      expect(project.featured).toBe(true);
    });
  });

  // ---- GET /api/projects/:slug (unknown slug) ----
  it('GET /api/projects/:slug returns 404 for unknown slug', async () => {
    const res = await request(app).get('/api/projects/this-slug-does-not-exist-xyz');

    expect(res.statusCode).toBe(404);
  });

  // ---- POST /api/projects without auth ----
  it('POST /api/projects without auth returns 401', async () => {
    const res = await request(app)
      .post('/api/projects')
      .send({ title: 'Test', slug: 'test', category: 'web' });

    expect(res.statusCode).toBe(401);
  });
});
