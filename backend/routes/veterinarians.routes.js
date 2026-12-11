import { Router } from 'express';
import {
    obtenerVeterinarios,
    obtenerVeterinarioPorId,
    obtenerEspecialidades,
    obtenerResumen,
    registrarVeterinario,
    actualizarVeterinario,
    desactivarVeterinarioPorId,
    activarVeterinarioPorId
} from '../controllers/veterinarians.controller.js';

const router = Router();

// GET: listar, buscar y paginar veterinarios.
router.get('/', obtenerVeterinarios);

// GET: listar especialidades para los formularios.
router.get('/especialidades', obtenerEspecialidades);

// GET: totales y veterinarios por especialidad (estadísticas).
router.get('/resumen', obtenerResumen);

// GET: obtener un veterinario por su identificador.
router.get('/:id', obtenerVeterinarioPorId);

// POST: registrar un veterinario.
router.post('/', registrarVeterinario);

// PUT: actualizar los datos de un veterinario.
router.put('/:id', actualizarVeterinario);

// DELETE: desactivar sin eliminar el registro.
router.delete('/:id', desactivarVeterinarioPorId);

// PATCH: volver a activar un veterinario.
router.patch('/:id/activar', activarVeterinarioPorId);

export default router;
