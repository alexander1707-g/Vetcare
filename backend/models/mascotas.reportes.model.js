/**
 * Acceso a datos de los reportes de mascotas: ejecuta las consultas de
 * queries/mascotas.reportes.queries.js. Cada función devuelve las filas del reporte.
 */
import { query } from '../db.js';
import {
  MASCOTAS_POR_CLIENTE,
  MASCOTAS_SIN_CITAS,
  MASCOTAS_POR_ESPECIE,
  CLIENTES_CON_VARIAS_MASCOTAS,
} from '../queries/mascotas.reportes.queries.js';

/**
 * Mascotas de cada cliente con raza, especie, sexo y peso.
 * @returns {Promise<object[]>}
 */
export const obtenerMascotasPorCliente = () => query(MASCOTAS_POR_CLIENTE);

/**
 * Mascotas que nunca han tenido una cita.
 * @returns {Promise<object[]>}
 */
export const obtenerMascotasSinCitas = () => query(MASCOTAS_SIN_CITAS);

/**
 * Cantidad de mascotas por especie con su peso promedio, mínimo y máximo.
 * @returns {Promise<object[]>}
 */
export const obtenerMascotasPorEspecie = () => query(MASCOTAS_POR_ESPECIE);

/**
 * Clientes con más de una mascota y cuántas tienen.
 * @returns {Promise<object[]>}
 */
export const obtenerClientesConVariasMascotas = () => query(CLIENTES_CON_VARIAS_MASCOTAS);
