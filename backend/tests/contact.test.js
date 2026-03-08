const request = require('supertest');
const { app } = require('../src/index');

describe('Contact API', () => {
  afterAll(async () => {
    await new Promise((resolve) => setTimeout(resolve, 500));
  });

  // ---- Valid submission ----
  it('POST /api/contact with valid data returns 200', async () => {
    const res = await request(app).post('/api/contact').send({
      name: 'Test User',
      email: 'test@example.com',
      subject: 'Hello',
      message: 'This is a valid test message with enough length.',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  // ---- Missing email ----
  it('POST /api/contact missing email returns 400', async () => {
    const res = await request(app).post('/api/contact').send({
      name: 'Test User',
      subject: 'Hello',
      message: 'This is a valid test message with enough length.',
    });

    expect(res.statusCode).toBe(400);
  });

  // ---- Message too short ----
  it('POST /api/contact with short message returns 400', async () => {
    const res = await request(app).post('/api/contact').send({
      name: 'Test User',
      email: 'test@example.com',
      subject: 'Hello',
      message: 'Short',
    });

    expect(res.statusCode).toBe(400);
  });
});
