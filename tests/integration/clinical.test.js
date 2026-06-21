const request = require('supertest');
const app = require('../../src/server');
const { setupSchema, cleanDb, closeDb } = require('./helpers');

const USER = { name: 'Ana', surname: 'Silva', email: 'ana@medcard.dev', password: 'Senha@123' };
const PROFILE = {
  gender: 'Feminino', blood_type: 'O+', emergency_contact: '(11) 99999-0000',
  allergies: 'Dipirona', medications: 'Nenhum', diseases: 'Asma', surgeries: 'Nenhuma',
  public_password: '1234',
};

let token;

beforeAll(setupSchema);
afterAll(closeDb);

beforeEach(async () => {
  await cleanDb();
  await request(app).post('/auth/register').send(USER);
  const res = await request(app).post('/auth/login')
    .send({ email: USER.email, password: USER.password });
  token = res.body.token;
});

const auth = () => ({ Authorization: `Bearer ${token}` });

describe('POST /clinical-profile', () => {
  it('cria o perfil clínico (201)', async () => {
    const res = await request(app).post('/clinical-profile').set(auth()).send(PROFILE);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ gender: 'Feminino', blood_type: 'O+' });
    expect(res.body.public_slug).toMatch(/^[a-f0-9]{16}$/);
    expect(res.body.public_password_hash).toBeUndefined();
  });

  it('rejeita senha pública curta (400)', async () => {
    const res = await request(app).post('/clinical-profile').set(auth())
      .send({ ...PROFILE, public_password: '12' });
    expect(res.status).toBe(400);
  });

  it('rejeita perfil duplicado (409)', async () => {
    await request(app).post('/clinical-profile').set(auth()).send(PROFILE);
    const res = await request(app).post('/clinical-profile').set(auth()).send(PROFILE);
    expect(res.status).toBe(409);
  });
});

describe('GET /clinical-profile', () => {
  it('retorna 404 quando não há perfil', async () => {
    const res = await request(app).get('/clinical-profile').set(auth());
    expect(res.status).toBe(404);
  });

  it('retorna o perfil com nome do usuário após criar', async () => {
    await request(app).post('/clinical-profile').set(auth()).send(PROFILE);
    const res = await request(app).get('/clinical-profile').set(auth());
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Ana', surname: 'Silva', gender: 'Feminino' });
  });
});

describe('PUT /clinical-profile', () => {
  it('edita os campos do perfil (200)', async () => {
    await request(app).post('/clinical-profile').set(auth()).send(PROFILE);
    const res = await request(app).put('/clinical-profile').set(auth())
      .send({ ...PROFILE, blood_type: 'A-', allergies: 'Penicilina' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ blood_type: 'A-', allergies: 'Penicilina' });
  });

  it('retorna 404 ao editar sem perfil existente', async () => {
    const res = await request(app).put('/clinical-profile').set(auth()).send(PROFILE);
    expect(res.status).toBe(404);
  });
});

describe('GET /clinical-profile/qrcode', () => {
  it('gera o QR Code (data URL) sem expor a senha', async () => {
    await request(app).post('/clinical-profile').set(auth()).send(PROFILE);
    const res = await request(app).get('/clinical-profile/qrcode').set(auth());
    expect(res.status).toBe(200);
    expect(res.body.qr).toMatch(/^data:image\/png;base64,/);
    expect(res.body.url).toContain('/p/');
    expect(JSON.stringify(res.body)).not.toContain(PROFILE.public_password);
  });

  it('retorna 404 sem perfil', async () => {
    const res = await request(app).get('/clinical-profile/qrcode').set(auth());
    expect(res.status).toBe(404);
  });
});

describe('PUT /clinical-profile/public-password', () => {
  it('altera a senha pública (200/204)', async () => {
    await request(app).post('/clinical-profile').set(auth()).send(PROFILE);
    const res = await request(app).put('/clinical-profile/public-password').set(auth())
      .send({ public_password: '9876' });
    expect([200, 204]).toContain(res.status);
  });

  it('rejeita senha pública curta (400)', async () => {
    await request(app).post('/clinical-profile').set(auth()).send(PROFILE);
    const res = await request(app).put('/clinical-profile/public-password').set(auth())
      .send({ public_password: '12' });
    expect(res.status).toBe(400);
  });
});
