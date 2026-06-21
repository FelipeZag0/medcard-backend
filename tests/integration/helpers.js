const pool = require('../../src/db/pool');

// Schema espelha src/db/migrate.js. Reproduzido aqui porque o CI não roda a
// migration antes dos testes — cada suíte garante o schema no banco de teste.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100)  NOT NULL,
    surname       VARCHAR(100)  NOT NULL,
    email         VARCHAR(255)  UNIQUE NOT NULL,
    password_hash TEXT          NOT NULL,
    created_at    TIMESTAMPTZ   DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS clinical_profiles (
    id                   SERIAL PRIMARY KEY,
    user_id              INTEGER      UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    public_slug          VARCHAR(64)  UNIQUE NOT NULL,
    public_password_hash TEXT         NOT NULL,
    gender               VARCHAR(20),
    emergency_contact    VARCHAR(255),
    blood_type           VARCHAR(10),
    allergies            TEXT,
    medications          TEXT,
    diseases             TEXT,
    surgeries            TEXT,
    updated_at           TIMESTAMPTZ  DEFAULT NOW()
  );
`;

// Trava de segurança: impede TRUNCATE acidental em um banco de desenvolvimento.
// Os testes de integração só rodam contra um banco cujo nome contenha "test".
function assertTestDatabase() {
  const url = process.env.DATABASE_URL || '';
  if (!/test/i.test(url)) {
    throw new Error(
      'Testes de integração exigem um banco de teste (DATABASE_URL deve conter "test"). ' +
      'Banco atual recusado para evitar perda de dados.'
    );
  }
}

async function setupSchema() {
  assertTestDatabase();
  await pool.query(SCHEMA);
}

async function cleanDb() {
  // CASCADE remove clinical_profiles junto; RESTART IDENTITY zera os SERIAL.
  await pool.query('TRUNCATE users RESTART IDENTITY CASCADE');
}

async function closeDb() {
  await pool.end();
}

module.exports = { setupSchema, cleanDb, closeDb };
