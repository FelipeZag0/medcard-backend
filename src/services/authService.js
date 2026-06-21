const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

const SALT_ROUNDS = 12;

function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

async function register({ name, surname, email, password }) {
  if (!name || !surname || !email || !password) {
    throw httpError('Todos os campos são obrigatórios.', 400);
  }
  if (password.length < 8) {
    throw httpError('A senha deve ter no mínimo 8 caracteres.', 400);
  }

  const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (rows.length > 0) throw httpError('E-mail já cadastrado.', 409);

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await pool.query(
    `INSERT INTO users (name, surname, email, password_hash)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, surname, email, created_at`,
    [name, surname, email, password_hash]
  );
  return result.rows[0];
}

async function login({ email, password }) {
  if (!email || !password) {
    throw httpError('E-mail e senha são obrigatórios.', 400);
  }

  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user) throw httpError('Credenciais inválidas.', 401);

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw httpError('Credenciais inválidas.', 401);

  const token = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  return {
    token,
    user: { id: user.id, name: user.name, surname: user.surname, email: user.email },
  };
}

module.exports = { register, login };
