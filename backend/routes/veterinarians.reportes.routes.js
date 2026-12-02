import { Router } from 'express';

import {
  veterinariosPorEspecialidad,
  veterinariosSinCitas,
  citasPorVeterinario,
  veterinariosConMasDeCincoCitas
} from '../controllers/veterinarians.reportes.controller.js';

const router = Router();

router.get('/veterinarios-por-especialidad', veterinariosPorEspecialidad);
router.get('/veterinarios-sin-citas', veterinariosSinCitas);
router.get('/citas-por-veterinario', citasPorVeterinario);
router.get('/veterinarios-mas-de-cinco-citas', veterinariosConMasDeCincoCitas);

export default router;
