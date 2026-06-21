const bcrypt = require('bcrypt');
const QRCode = require('qrcode');
const { randomUUID } = require('crypto');
const pool = require('../db/pool');

const SALT_ROUNDS = 12;

function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

// Campos exibidos na página pública (RF12). Exclui metadados internos
// (id, public_slug, user_id, hashes, updated_at) que não interessam ao visitante.
const PUBLIC_PROFILE_FIELDS = [
  'name', 'surname', 'gender', 'blood_type', 'emergency_contact',
  'allergies', 'medications', 'diseases', 'surgeries',
];

async function createProfile(userId, data) {
  const {
    gender, emergency_contact, blood_type,
    allergies, medications, diseases, surgeries,
    public_password,
  } = data;

  if (!public_password || public_password.length < 4) {
    throw httpError('A senha pública deve ter no mínimo 4 caracteres.', 400);
  }

  const existing = await pool.query(
    'SELECT id FROM clinical_profiles WHERE user_id = $1', [userId]
  );
  if (existing.rows.length > 0) {
    throw httpError('Perfil clínico já existe. Use PUT para editar.', 409);
  }

  const public_slug = randomUUID().replace(/-/g, '').slice(0, 16);
  const public_password_hash = await bcrypt.hash(public_password, SALT_ROUNDS);

  const { rows } = await pool.query(
    `INSERT INTO clinical_profiles
       (user_id, public_slug, public_password_hash,
        gender, emergency_contact, blood_type,
        allergies, medications, diseases, surgeries)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING id, public_slug, gender, emergency_contact, blood_type,
               allergies, medications, diseases, surgeries, updated_at`,
    [userId, public_slug, public_password_hash,
     gender, emergency_contact, blood_type,
     allergies, medications, diseases, surgeries]
  );
  return rows[0];
}

async function updateProfile(userId, data) {
  const {
    gender, emergency_contact, blood_type,
    allergies, medications, diseases, surgeries,
  } = data;

  const { rows } = await pool.query(
    `UPDATE clinical_profiles SET
       gender=$1, emergency_contact=$2, blood_type=$3,
       allergies=$4, medications=$5, diseases=$6, surgeries=$7,
       updated_at=NOW()
     WHERE user_id=$8
     RETURNING id, public_slug, gender, emergency_contact, blood_type,
               allergies, medications, diseases, surgeries, updated_at`,
    [gender, emergency_contact, blood_type,
     allergies, medications, diseases, surgeries, userId]
  );

  if (rows.length === 0) {
    throw httpError('Perfil clínico não encontrado. Use POST para criar.', 404);
  }
  return rows[0];
}

async function getProfile(userId) {
  const { rows } = await pool.query(
    `SELECT cp.id, cp.public_slug,
            cp.gender, cp.emergency_contact, cp.blood_type,
            cp.allergies, cp.medications, cp.diseases, cp.surgeries,
            cp.updated_at, u.name, u.surname
     FROM clinical_profiles cp
     JOIN users u ON u.id = cp.user_id
     WHERE cp.user_id = $1`,
    [userId]
  );

  if (rows.length === 0) throw httpError('Perfil clínico não encontrado.', 404);
  return rows[0];
}

async function getQRCode(userId) {
  const profile = await getProfile(userId);
  const publicUrl = `${process.env.FRONTEND_URL}/p/${profile.public_slug}`;
  // QR contém só o link, nunca a senha (RF07)
  const qr = await QRCode.toDataURL(publicUrl);
  return { qr, url: publicUrl, slug: profile.public_slug };
}

async function updatePublicPassword(userId, { public_password }) {
  if (!public_password || public_password.length < 4) {
    throw httpError('A senha pública deve ter no mínimo 4 caracteres.', 400);
  }
  const public_password_hash = await bcrypt.hash(public_password, SALT_ROUNDS);
  const { rows } = await pool.query(
    `UPDATE clinical_profiles SET public_password_hash=$1, updated_at=NOW()
     WHERE user_id=$2 RETURNING id`,
    [public_password_hash, userId]
  );
  if (rows.length === 0) throw httpError('Perfil clínico não encontrado.', 404);
}

async function getPublicProfile(slug, password) {
  if (!password) throw httpError('Senha pública é obrigatória.', 400);

  const { rows } = await pool.query(
    `SELECT cp.*, u.name, u.surname
     FROM clinical_profiles cp
     JOIN users u ON u.id = cp.user_id
     WHERE cp.public_slug = $1`,
    [slug]
  );

  if (rows.length === 0) throw httpError('Perfil não encontrado ou indisponível.', 404);

  const profile = rows[0];
  const valid = await bcrypt.compare(password, profile.public_password_hash);
  if (!valid) throw httpError('Senha pública incorreta.', 401);

  // Retorna apenas os campos de exibição pública (RF12); nunca hashes nem metadados.
  return Object.fromEntries(
    PUBLIC_PROFILE_FIELDS.map((field) => [field, profile[field]])
  );
}

module.exports = {
  createProfile, updateProfile, getProfile,
  getQRCode, updatePublicPassword, getPublicProfile,
};
