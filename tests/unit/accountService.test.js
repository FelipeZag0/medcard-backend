jest.mock('../../src/db/pool', () => ({ query: jest.fn() }));
const pool = require('../../src/db/pool');
const accountService = require('../../src/services/accountService');

beforeEach(() => jest.clearAllMocks());

describe('accountService.deleteAccount', () => {
  it('rejeita usuário inexistente (404)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    await expect(accountService.deleteAccount(999))
      .rejects.toMatchObject({ status: 404 });
  });

  it('exclui o usuário existente sem erro', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });
    await expect(accountService.deleteAccount(1)).resolves.toBeUndefined();
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM users'), [1]
    );
  });
});
