const bcrypt = require('bcrypt');

jest.mock('../../src/db/pool', () => ({ query: jest.fn() }));
const pool = require('../../src/db/pool');
const clinicalService = require('../../src/services/clinicalService');

beforeEach(() => jest.clearAllMocks());

describe('clinicalService.createProfile', () => {
  it('rejeita senha pública com menos de 4 caracteres', async () => {
    await expect(clinicalService.createProfile(1, { public_password: '12' }))
      .rejects.toMatchObject({ status: 400 });
  });

  it('rejeita quando já existe perfil (409)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 1 }] }); // SELECT acha perfil
    await expect(clinicalService.createProfile(1, { public_password: '1234' }))
      .rejects.toMatchObject({ status: 409 });
  });

  it('cria perfil com slug e hash da senha pública separado', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [] })                          // SELECT vazio
      .mockResolvedValueOnce({ rows: [{ id: 10, public_slug: 'abc' }] }); // INSERT

    const profile = await clinicalService.createProfile(1, {
      public_password: '1234', gender: 'Feminino',
    });

    expect(profile).toMatchObject({ id: 10 });
    const insertArgs = pool.query.mock.calls[1][1];
    const slug = insertArgs[1];
    const hash = insertArgs[2];
    expect(slug).toMatch(/^[a-f0-9]{16}$/);
    expect(hash).not.toBe('1234');
    expect(await bcrypt.compare('1234', hash)).toBe(true);
  });
});

describe('clinicalService.updateProfile', () => {
  it('rejeita perfil inexistente (404)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    await expect(clinicalService.updateProfile(1, {}))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('clinicalService.getProfile', () => {
  it('rejeita perfil inexistente (404)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    await expect(clinicalService.getProfile(1))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('clinicalService.updatePublicPassword', () => {
  it('rejeita senha com menos de 4 caracteres', async () => {
    await expect(clinicalService.updatePublicPassword(1, { public_password: '12' }))
      .rejects.toMatchObject({ status: 400 });
  });

  it('rejeita perfil inexistente (404)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    await expect(clinicalService.updatePublicPassword(1, { public_password: '1234' }))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('clinicalService.getPublicProfile', () => {
  it('rejeita quando a senha não é informada (400)', async () => {
    await expect(clinicalService.getPublicProfile('slug', ''))
      .rejects.toMatchObject({ status: 400 });
  });

  it('rejeita slug inexistente (404)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    await expect(clinicalService.getPublicProfile('inexistente', '1234'))
      .rejects.toMatchObject({ status: 404 });
  });

  it('rejeita senha pública incorreta (401)', async () => {
    const public_password_hash = await bcrypt.hash('1234', 4);
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 1, name: 'Ana', public_password_hash, user_id: 1 }],
    });
    await expect(clinicalService.getPublicProfile('slug', 'errada'))
      .rejects.toMatchObject({ status: 401 });
  });

  it('retorna dados sem expor hash nem user_id com senha correta', async () => {
    const public_password_hash = await bcrypt.hash('1234', 4);
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 1, name: 'Ana', surname: 'Silva', gender: 'Feminino', public_password_hash, user_id: 1 }],
    });
    const safe = await clinicalService.getPublicProfile('slug', '1234');
    expect(safe).toMatchObject({ name: 'Ana', gender: 'Feminino' });
    expect(safe.public_password_hash).toBeUndefined();
    expect(safe.user_id).toBeUndefined();
    // Metadados internos não são expostos na página pública.
    expect(safe.id).toBeUndefined();
    expect(safe.public_slug).toBeUndefined();
  });
});
