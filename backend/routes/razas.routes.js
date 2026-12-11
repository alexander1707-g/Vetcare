/**
 * Rutas del catálogo de razas. Prefijo: /api/razas
 *
 *   GET /    Lista las razas con su especie
 */
import { Router } from 'express';
import { obtenerRazas } from '../controllers/razas.controller.js';

const router = Router();

router.get('/', obtenerRazas);

export default router;
