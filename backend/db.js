/**
 * Conexión a PostgreSQL (Render) con el driver estándar "pg".
 * Exporta el pool de conexiones y la función query().
 */
import pg from 'pg';
import config from './config.js';

export const pool = new pg.Pool({
  connectionString: config.db.url,
  ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
  max: 5,
  connectionTimeoutMillis: 10_000,
});

pool.on('error', (err) => console.error('❌ Error inesperado en el pool:', err.message));

/**
 * Ejecuta una consulta parametrizada ($1, $2...) y devuelve las filas.
 * @param {string} text - Consulta SQL.
 * @param {Array} [params] - Valores de los parámetros.
 * @returns {Promise<object[]>}
 */
export const query = async (text, params = []) => (await pool.query(text, params)).rows;
