// Agrupa todas las rutas de la API. Para agregar más módulos, móntalos aquí.
import { Router } from 'express';
import mascotasReportesRoutes from './mascotas.reportes.routes.js';

const router = Router();

router.use('/reportes/mascotas', mascotasReportesRoutes);

export default router;
