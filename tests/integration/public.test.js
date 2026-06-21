const request = require('supertest');
const app = require('../../src/server');
const { setupSchema, cleanDb, closeDb } = require('./helpers');

const USER = { name: 'Ana', surname: 'Silva', email: 'ana@medcard.dev', password: 'Senha@123' };
const PROFILE = { gender: 'Feminino', blood_type: 'O+', public_password: '1234' };

let token, slug;

beforeAll(setupSchema);
afterAll(closeDb);

beforeEach(async () => {
  await cleanDb();
  await request(app).post('/auth/register').send(USER);
  const login = await request(app).post('/auth/login')
    .send({ email: USER.email, password: USER.password });
  token = login.body.token;
  const created = await request(app).post('/clinical-profile')
    .set('Authorization', `Bearer ${token}`).send(PROFILE);
  slug = created.body.public_slug;
});

describe('POST /public/:slug', () => {
  it('retorna os dados clínicos com a senha correta (200)', async () => {
    const res = await request(app).post(`/public/${slug}`).send({ password: '1234' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Ana', gender: 'Feminino' });
    expect(res.body.public_password_hash).toBeUndefined();
    expect(res.body.user_id).toBeUndefined();
    expect(res.body.id).toBeUndefined();
    expect(res.body.public_slug).toBeUndefined();
  });

  it('rejeita senha pública incorreta (401)', async () => {
    const res = await request(app).post(`/public/${slug}`).send({ password: 'errada' });
    expect(res.status).toBe(401);
  });

  it('rejeita quando a senha não é informada (400)', async () => {
    const res = await request(app).post(`/public/${slug}`).send({});
    expect(res.status).toBe(400);
  });

  it('retorna 404 para slug inexistente', async () => {
    const res = await request(app).post('/public/sluginexistente0000').send({ password: '1234' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /account', () => {
  it('exclui a conta e torna o link público indisponível (cascata)', async () => {
    const del = await request(app).delete('/account')
      .set('Authorization', `Bearer ${token}`);
    expect([200, 204]).toContain(del.status);

    // Perfil clínico foi removido em cascata → link público indisponível.
    const pub = await request(app).post(`/public/${slug}`).send({ password: '1234' });
    expect(pub.status).toBe(404);
  });

  it('rejeita exclusão sem token (401)', async () => {
    const res = await request(app).delete('/account');
    expect(res.status).toBe(401);
  });
});
