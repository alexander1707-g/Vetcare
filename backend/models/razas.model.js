/**
 * Acceso a datos del catálogo de razas.
 */
import { query } from '../db.js';
import { LISTAR_RAZAS } from '../queries/razas.queries.js';

/**
 * Lista todas las razas con el nombre de su especie.
 * @returns {Promise<object[]>}
 */
export const listarRazas = () => query(LISTAR_RAZAS);
