require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('./pool');

const SALT_ROUNDS = 12;

async function seed() {
  const client = await pool.connect();
  try {
    // Limpa dados existentes do seed (idempotente)
    await client.query(`
      DELETE FROM clinical_profiles WHERE user_id IN (
        SELECT id FROM users WHERE email = 'teste@medcard.dev'
      );
      DELETE FROM users WHERE email = 'teste@medcard.dev';
    `);

    const passwordHash = await bcrypt.hash('Senha@123', SALT_ROUNDS);
    const publicPasswordHash = await bcrypt.hash('1234', SALT_ROUNDS);

    const { rows } = await client.query(
      `INSERT INTO users (name, surname, email, password_hash)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['Felipe', 'Teste', 'teste@medcard.dev', passwordHash]
    );
    const userId = rows[0].id;

    await client.query(
      `INSERT INTO clinical_profiles
         (user_id, public_slug, public_password_hash, gender, emergency_contact,
          blood_type, allergies, medications, diseases, surgeries)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        userId,
        'seed-perfil-teste',
        publicPasswordHash,
        'Masculino',
        'Maria (51) 99999-0000',
        'O+',
        'Dipirona',
        'Nenhum',
        'Nenhuma',
        'Nenhuma',
      ]
    );

    console.log(`Seed concluído. Usuário: teste@medcard.dev | Senha: Senha@123 | Senha pública: 1234`);
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Erro ao executar seed:', err.message);
  process.exit(1);
});
