const request = require('supertest');
const app = require('../../src/server');
const { setupSchema, cleanDb, closeDb } = require('./helpers');

const USER = { name: 'Ana', surname: 'Silva', email: 'ana@medcard.dev', password: 'Senha@123' };
const PROFILE = { gender: 'Feminino', blood_type: 'O+', public_password: '1234' };
const FRONTEND = process.env.FRONTEND_URL;

let slug;

beforeAll(setupSchema);
afterAll(closeDb);

beforeEach(async () => {
  await cleanDb();
  await request(app).post('/auth/register').send(USER);
  const login = await request(app).post('/auth/login')
    .send({ email: USER.email, password: USER.password });
  const created = await request(app).post('/clinical-profile')
    .set('Authorization', `Bearer ${login.body.token}`).send(PROFILE);
  slug = created.body.public_slug;
});

describe('Limite de tentativas na senha pública', () => {
  it('bloqueia com 429 depois de 5 senhas erradas, inclusive a certa', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await request(app).post(`/public/${slug}`).send({ password: '0000' });
      expect(res.status).toBe(401);
    }

    const bloqueada = await request(app).post(`/public/${slug}`).send({ password: '0000' });
    expect(bloqueada.status).toBe(429);
    expect(bloqueada.body.error).toMatch(/Muitas tentativas/);

    const certa = await request(app).post(`/public/${slug}`).send({ password: '1234' });
    expect(certa.status).toBe(429);
  });

  it('não conta acessos com a senha certa', async () => {
    for (let i = 0; i < 8; i++) {
      const res = await request(app).post(`/public/${slug}`).send({ password: '1234' });
      expect(res.status).toBe(200);
    }
  });
});

describe('Limite de tentativas no login', () => {
  it('bloqueia com 429 depois de 10 senhas erradas', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await request(app).post('/auth/login')
        .send({ email: 'ninguem@medcard.dev', password: 'errada' });
      expect(res.status).toBe(401);
    }
    const res = await request(app).post('/auth/login')
      .send({ email: 'ninguem@medcard.dev', password: 'errada' });
    expect(res.status).toBe(429);
  });
});

describe('CORS e cabeçalhos de segurança', () => {
  it('libera a origem do frontend configurado', async () => {
    const res = await request(app).get('/health').set('Origin', FRONTEND);
    expect(res.headers['access-control-allow-origin']).toBe(FRONTEND);
  });

  it('não libera outras origens', async () => {
    const res = await request(app).get('/health').set('Origin', 'https://site-malicioso.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('envia os cabeçalhos do helmet', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
