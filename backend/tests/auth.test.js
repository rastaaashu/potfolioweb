const request = require('supertest');
const { app } = require('../src/index');

describe('Auth API', () => {
  afterAll(async () => {
    await new Promise((resolve) => setTimeout(resolve, 500));
  });

  // ---- POST /api/auth/login with invalid credentials ----
  it('POST /api/auth/login with invalid creds returns 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'wrong@example.com',
      password: 'wrongpassword',
    });

    expect(res.statusCode).toBe(401);
  });

  // ---- GET /api/auth/me without token ----
  it('GET /api/auth/me without token returns 401', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.statusCode).toBe(401);
  });
});
