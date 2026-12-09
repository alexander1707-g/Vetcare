import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { pool, query } from '../db.js';

const CAMPOS_PUBLICOS = 'id, email, name, role, is_active, email_verified, created_at';

export const buscarUsuarioPorEmail = async (email) => {
  const [usuario] = await query(
    `SELECT id, email, password_hash, name, role, is_active, email_verified, token_version
       FROM vetcare.users
      WHERE lower(email) = lower($1)
      LIMIT 1`,
    [email]
  );
  return usuario || null;
};

export const revocarSesiones = async (id) => {
  const [usuario] = await query(
    `UPDATE vetcare.users
        SET token_version = token_version + 1,
            updated_at = NOW()
      WHERE id = $1 AND is_active = TRUE
      RETURNING id`,
    [id]
  );
  return Boolean(usuario);
};

export const buscarUsuarioActivoPorId = async (id) => {
  const [usuario] = await query(
    `SELECT id, email, name, role, is_active, email_verified, token_version
       FROM vetcare.users
      WHERE id = $1 AND is_active = TRUE AND email_verified = TRUE`,
    [id]
  );
  return usuario || null;
};

export const verificarPassword = (password, hash) => bcrypt.compare(password, hash);

export const crearUsuario = async ({
  email,
  name,
  password,
  role = 'user',
  emailVerified = false,
}) => {
  const passwordHash = await bcrypt.hash(password, 12);
  const [usuario] = await query(
    `INSERT INTO vetcare.users (email, password_hash, name, role, is_active, email_verified)
     VALUES ($1, $2, $3, $4, TRUE, $5)
     RETURNING ${CAMPOS_PUBLICOS}`,
    [email, passwordHash, name, role, emailVerified]
  );
  return usuario;
};

export const crearAdministradorSiNoExiste = async ({ email, password }) => {
  if (!email || !password) return;

  const existente = await buscarUsuarioPorEmail(email);
  if (existente) return existente;

  try {
    return await crearUsuario({
      email: email.toLowerCase(),
      name: 'Administrador',
      password,
      role: 'admin',
      emailVerified: true,
    });
  } catch (error) {
    if (error.code !== '23505') throw error;
    return buscarUsuarioPorEmail(email);
  }
};

export const listarUsuarios = () => query(
  `SELECT ${CAMPOS_PUBLICOS}
     FROM vetcare.users
    ORDER BY created_at DESC, id DESC`
);

export const emitirTokenVerificacion = async (id) => {
  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const [usuario] = await query(
    `UPDATE vetcare.users
        SET email_verification_token_hash = $1,
            email_verification_expires_at = NOW() + INTERVAL '24 hours',
            updated_at = NOW()
      WHERE id = $2 AND email_verified = FALSE AND is_active = TRUE
      RETURNING id, email, name`,
    [tokenHash, id]
  );
  return usuario ? { token, usuario } : null;
};

export const confirmarCorreo = async (token) => {
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const [usuario] = await query(
    `UPDATE vetcare.users
        SET email_verified = TRUE,
            email_verification_token_hash = NULL,
            email_verification_expires_at = NULL,
            updated_at = NOW()
      WHERE email_verification_token_hash = $1
        AND email_verification_expires_at > NOW()
        AND is_active = TRUE
      RETURNING id, email, name, role`,
    [tokenHash]
  );
  return usuario || null;
};

export const actualizarPerfil = async ({ id, email, name, password }) => {
  const passwordHash = password ? await bcrypt.hash(password, 12) : null;
  const [usuario] = await query(
    `UPDATE vetcare.users
        SET name = $1,
            email = $2,
            password_hash = COALESCE($3, password_hash),
            email_verified = CASE WHEN email <> $2 THEN FALSE ELSE email_verified END,
            email_verification_token_hash = CASE WHEN email <> $2 THEN NULL ELSE email_verification_token_hash END,
            email_verification_expires_at = CASE WHEN email <> $2 THEN NULL ELSE email_verification_expires_at END,
            token_version = token_version + CASE WHEN $3 IS NULL AND email = $2 THEN 0 ELSE 1 END,
            updated_at = NOW()
      WHERE id = $4 AND is_active = TRUE
      RETURNING id, email, name, role, is_active, email_verified`,
    [name, email, passwordHash, id]
  );
  return usuario || null;
};

export const establecerUsuarioActivo = async ({ id, activo, actorId }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const admins = await client.query(
      `SELECT id
         FROM vetcare.users
        WHERE role = 'admin' AND is_active = TRUE
        ORDER BY id
        FOR UPDATE`
    );
    const [target] = (await client.query(
      `SELECT id, role, is_active
         FROM vetcare.users
        WHERE id = $1
        FOR UPDATE`,
      [id]
    )).rows;

    if (!target) {
      await client.query('ROLLBACK');
      return { kind: 'not_found' };
    }
    if (Number(actorId) === Number(target.id) && !activo) {
      await client.query('ROLLBACK');
      return { kind: 'self_deactivation' };
    }
    if (target.role === 'admin' && target.is_active && !activo && admins.rows.length <= 1) {
      await client.query('ROLLBACK');
      return { kind: 'last_admin' };
    }

    const [usuario] = (await client.query(
      `UPDATE vetcare.users
          SET is_active = $1,
              token_version = token_version + CASE WHEN is_active = $1 THEN 0 ELSE 1 END,
              updated_at = NOW()
        WHERE id = $2
        RETURNING ${CAMPOS_PUBLICOS}`,
      [activo, id]
    )).rows;
    await client.query('COMMIT');
    return { kind: 'updated', usuario };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
