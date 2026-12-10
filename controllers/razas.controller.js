/**
 * Controlador del catálogo de razas: responde { ok, total, data }.
 */
import { listarRazas } from '../models/razas.model.js';

/** GET /api/razas - Lista las razas con su especie. */
export const obtenerRazas = async (_req, res) => {
  try {
    const data = await listarRazas();
    res.json({ ok: true, total: data.length, data });
  } catch (err) {
    console.error('Error al listar las razas:', err.message);
    res.status(500).json({ ok: false, error: 'No se pudo listar las razas' });
  }
};
