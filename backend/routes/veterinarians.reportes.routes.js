import { Router } from 'express';

import {
  citasRecientes,
  veterinariosSinCitas,
  citasPorVeterinario,
  veterinariosCon20OMasCitasCompletadas
} from '../controllers/veterinarians.reportes.controller.js';

const router = Router();

router.get('/citas-recientes', citasRecientes);
router.get('/veterinarios-por-especialidad', citasRecientes);
router.get('/veterinarios-sin-citas', veterinariosSinCitas);
router.get('/citas-por-veterinario', citasPorVeterinario);
router.get(
  '/veterinarios-con-20-o-mas-citas-completadas',
  veterinariosCon20OMasCitasCompletadas
);
router.get(
  '/veterinarios-mas-de-cinco-citas',
  veterinariosCon20OMasCitasCompletadas
);

export default router;
