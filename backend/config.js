/**
 * Configuración central del backend.
 * Es el ÚNICO lugar que lee el .env y process.env; el resto del código
 * solo hace `import config from './config.js'`.
 *
 * Los imports de ES se ejecutan antes que el código del archivo que los importa,
 * por eso basta con importar este módulo para que las variables ya estén cargadas.
 * La ruta del .env se resuelve desde backend/, sin importar desde dónde se ejecute node.
 * En Render se usan las variables del panel (los archivos .env no existen allí).
 */
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: [path.join(dir, '.env.local'), path.join(dir, '.env')] });

const {
  DATABASE_URL,
  DB_SSL,
  PORT,
  CORS_ORIGIN,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASSWORD,
  EMAIL_FROM,
  FRONTEND_URL,
} = process.env;

if (!DATABASE_URL) {
  console.error('❌ Falta la variable DATABASE_URL (ver backend/.env.example).');
  process.exit(1);
}

/**
 * Decide si la conexión a la BD usa SSL. DB_SSL=true/false lo fuerza; si no está definida,
 * se activa para hosts remotos (la URL externa de Render lo exige) y se desactiva
 * para localhost y para la URL interna de Render (host sin punto).
 * @returns {boolean}
 */
function usarSSL() {
  if (DB_SSL === 'true') return true;
  if (DB_SSL === 'false') return false;
  try {
    const host = new URL(DATABASE_URL).hostname;
    return host !== 'localhost' && host !== '127.0.0.1' && host.includes('.');
  } catch {
    return false;
  }
}

const config = Object.freeze({
  /** Puerto HTTP del servidor (Render lo asigna solo). */
  port: PORT || 3000,

  /** Orígenes permitidos por CORS (lista). ['*'] = cualquiera. */
  corsOrigins: (CORS_ORIGIN || '*').split(',').map((s) => s.trim()),

  auth: Object.freeze({
    jwtSecret: JWT_SECRET || '',
    jwtExpiresIn: JWT_EXPIRES_IN || '8h',
    adminEmail: (ADMIN_EMAIL || '').trim().toLowerCase(),
    adminPassword: ADMIN_PASSWORD || '',
  }),

  email: Object.freeze({
    host: SMTP_HOST || '',
    port: Number(SMTP_PORT || 587),
    secure: SMTP_SECURE === 'true' || (!SMTP_SECURE && SMTP_PORT === '465'),
    user: SMTP_USER || '',
    password: SMTP_PASSWORD || '',
    from: EMAIL_FROM || '',
    frontendUrl: (FRONTEND_URL || '').replace(/\/+$/, ''),
    enabled: Boolean(SMTP_HOST && SMTP_USER && SMTP_PASSWORD && EMAIL_FROM && FRONTEND_URL),
  }),

  db: Object.freeze({
    url: DATABASE_URL,
    ssl: usarSSL(),
  }),
});

export default config;
