const request = require('supertest');
const { app } = require('../src/index');

describe('Analytics API', () => {
  afterAll(async () => {
    await new Promise((resolve) => setTimeout(resolve, 500));
  });

  // ---- POST /api/analytics/event ----
  it('POST /api/analytics/event returns 200', async () => {
    const res = await request(app).post('/api/analytics/event').send({
      event_type: 'page_view',
      page: '/',
      session_id: 'test-session-123',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  // ---- GET /api/analytics/summary without auth ----
  it('GET /api/analytics/summary without auth returns 401', async () => {
    const res = await request(app).get('/api/analytics/summary');

    expect(res.statusCode).toBe(401);
  });
});
