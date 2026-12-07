/**
 * Rutas del CRUD de mascotas. Prefijo: /api/mascotas
 *
 *   GET    /       Lista todas las mascotas
 *   GET    /:id    Devuelve una mascota
 *   POST   /       Crea una mascota
 *   PUT    /:id    Actualiza una mascota
 *   DELETE /:id    Elimina una mascota
 */
import { Router } from 'express';
import { validarIdMascota } from '../validators/mascotas.validator.js';
import {
  obtenerMascotas,
  obtenerMascotaPorId,
  crearMascota,
  actualizarMascota,
  eliminarMascota,
} from '../controllers/mascotas.controller.js';

const router = Router();

router.get('/', obtenerMascotas);
router.get('/:id', validarIdMascota, obtenerMascotaPorId);
router.post('/', crearMascota);
router.put('/:id', validarIdMascota, actualizarMascota);
router.delete('/:id', validarIdMascota, eliminarMascota);

export default router;
