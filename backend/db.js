// Conexión a PostgreSQL (Render) usando el driver estándar "pg".
import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Carga .env.local / .env AQUÍ, antes de leer las variables: los imports de ES
// se ejecutan antes que el código de server.js, así que dotenv debe correr en este módulo.
// La ruta se resuelve desde la carpeta backend/, sin importar desde dónde se ejecute node.
const dir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: [path.join(dir, '.env.local'), path.join(dir, '.env')] });

const { DATABASE_URL, DB_SSL } = process.env;

if (!DATABASE_URL) {
  console.error('❌ Falta la variable DATABASE_URL (ver backend/.env.example).');
  process.exit(1);
}

// SSL: la URL externa de Render lo exige; la interna (host sin punto) y localhost no.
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

export const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: usarSSL() ? { rejectUnauthorized: false } : false,
  max: 5,
  connectionTimeoutMillis: 10_000,
});

pool.on('error', (err) => console.error('❌ Error inesperado en el pool:', err.message));

// Ejecuta una consulta parametrizada ($1, $2...) y devuelve las filas
export const query = async (text, params = []) => (await pool.query(text, params)).rows;
