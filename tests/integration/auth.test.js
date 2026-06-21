const request = require('supertest');
const app = require('../../src/server');
const { setupSchema, cleanDb, closeDb } = require('./helpers');

const USER = { name: 'Ana', surname: 'Silva', email: 'ana@medcard.dev', password: 'Senha@123' };

beforeAll(setupSchema);
beforeEach(cleanDb);
afterAll(closeDb);

describe('POST /auth/register', () => {
  it('cadastra um novo usuário (201)', async () => {
    const res = await request(app).post('/auth/register').send(USER);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: USER.email, name: USER.name });
    expect(res.body.password_hash).toBeUndefined();
  });

  it('rejeita e-mail duplicado (409)', async () => {
    await request(app).post('/auth/register').send(USER);
    const res = await request(app).post('/auth/register').send(USER);
    expect(res.status).toBe(409);
  });

  it('rejeita senha curta (400)', async () => {
    const res = await request(app).post('/auth/register').send({ ...USER, password: 'curta' });
    expect(res.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  beforeEach(() => request(app).post('/auth/register').send(USER));

  it('autentica e retorna token (200)', async () => {
    const res = await request(app).post('/auth/login')
      .send({ email: USER.email, password: USER.password });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
  });

  it('rejeita senha incorreta (401)', async () => {
    const res = await request(app).post('/auth/login')
      .send({ email: USER.email, password: 'errada' });
    expect(res.status).toBe(401);
  });
});

describe('Rotas protegidas', () => {
  it('rejeita acesso sem token (401)', async () => {
    const res = await request(app).get('/clinical-profile');
    expect(res.status).toBe(401);
  });

  it('rejeita token inválido (401)', async () => {
    const res = await request(app).get('/clinical-profile')
      .set('Authorization', 'Bearer token-falso');
    expect(res.status).toBe(401);
  });
});
