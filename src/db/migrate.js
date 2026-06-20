require('dotenv').config();
const pool = require('./pool');

const schema = `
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

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(schema);
    console.log('Migrations executadas com sucesso.');
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error('Erro ao executar migrations:', err.message);
  process.exit(1);
});
