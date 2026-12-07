/**
 * Rutas de los reportes de mascotas. Prefijo: /api/reportes/mascotas
 *
 *   GET /mascotas-por-cliente        Mascotas de cada cliente
 *   GET /sin-citas                   Mascotas que nunca han tenido una cita
 *   GET /por-especie                 Cantidad y pesos de las mascotas por especie
 *   GET /clientes-varias-mascotas    Clientes con más de una mascota
 */
import { Router } from 'express';
import {
  mascotasPorCliente,
  mascotasSinCitas,
  mascotasPorEspecie,
  clientesConVariasMascotas,
} from '../controllers/mascotas.reportes.controller.js';

const router = Router();

router.get('/mascotas-por-cliente', mascotasPorCliente);
router.get('/sin-citas', mascotasSinCitas);
router.get('/por-especie', mascotasPorEspecie);
router.get('/clientes-varias-mascotas', clientesConVariasMascotas);

export default router;
