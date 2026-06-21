const bcrypt = require('bcrypt');

// Mocka o pool para isolar a lógica de validação do banco real.
jest.mock('../../src/db/pool', () => ({ query: jest.fn() }));
const pool = require('../../src/db/pool');
const authService = require('../../src/services/authService');

const VALID_USER = {
  name: 'Ana', surname: 'Silva',
  email: 'ana@medcard.dev', password: 'Senha@123',
};

beforeEach(() => {
  jest.clearAllMocks();
  process.env.JWT_SECRET = 'segredo-de-teste';
});

describe('authService.register', () => {
  it('rejeita quando faltam campos obrigatórios', async () => {
    await expect(authService.register({ email: 'x@y.com' }))
      .rejects.toMatchObject({ status: 400 });
  });

  it('rejeita senha com menos de 8 caracteres', async () => {
    await expect(authService.register({ ...VALID_USER, password: 'curta' }))
      .rejects.toMatchObject({ status: 400 });
  });

  it('rejeita e-mail já cadastrado (409)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 1 }] }); // SELECT acha usuário
    await expect(authService.register(VALID_USER))
      .rejects.toMatchObject({ status: 409 });
  });

  it('cria usuário e grava hash diferente da senha em texto puro', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [] })                                  // SELECT vazio
      .mockResolvedValueOnce({ rows: [{ id: 1, name: 'Ana', surname: 'Silva', email: VALID_USER.email }] });

    const user = await authService.register(VALID_USER);

    expect(user).toMatchObject({ id: 1, email: VALID_USER.email });
    expect(user.password).toBeUndefined();
    // Confere que o hash passado ao INSERT não é a senha em texto puro (RNF01).
    const insertArgs = pool.query.mock.calls[1][1];
    const hash = insertArgs[3];
    expect(hash).not.toBe(VALID_USER.password);
    expect(await bcrypt.compare(VALID_USER.password, hash)).toBe(true);
  });
});

describe('authService.login', () => {
  it('rejeita quando faltam credenciais', async () => {
    await expect(authService.login({ email: 'x@y.com' }))
      .rejects.toMatchObject({ status: 400 });
  });

  it('rejeita credenciais de e-mail inexistente (401)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    await expect(authService.login({ email: 'nao@existe.com', password: 'Senha@123' }))
      .rejects.toMatchObject({ status: 401 });
  });

  it('rejeita senha incorreta (401)', async () => {
    const password_hash = await bcrypt.hash('Senha@123', 4);
    pool.query.mockResolvedValueOnce({ rows: [{ id: 1, email: VALID_USER.email, password_hash }] });
    await expect(authService.login({ email: VALID_USER.email, password: 'errada' }))
      .rejects.toMatchObject({ status: 401 });
  });

  it('retorna token e dados do usuário com credenciais válidas', async () => {
    const password_hash = await bcrypt.hash('Senha@123', 4);
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 1, name: 'Ana', surname: 'Silva', email: VALID_USER.email, password_hash }],
    });
    const result = await authService.login({ email: VALID_USER.email, password: 'Senha@123' });
    expect(typeof result.token).toBe('string');
    expect(result.user).toMatchObject({ id: 1, email: VALID_USER.email });
    expect(result.user.password_hash).toBeUndefined();
  });
});
