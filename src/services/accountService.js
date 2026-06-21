const pool = require('../db/pool');

function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

async function deleteAccount(userId) {
  // ON DELETE CASCADE no schema apaga clinical_profiles automaticamente
  const { rows } = await pool.query(
    'DELETE FROM users WHERE id = $1 RETURNING id',
    [userId]
  );
  if (rows.length === 0) throw httpError('Usuário não encontrado.', 404);
}

module.exports = { deleteAccount };
