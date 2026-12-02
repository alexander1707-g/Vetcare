// Agrupa todas las rutas de la API. Para agregar más módulos, móntalos aquí.
import { Router } from 'express';
import mascotasReportesRoutes from './mascotas.reportes.routes.js';
import veterinariansReportesRoutes from './veterinarians.reportes.routes.js'; 

const router = Router();

router.use('/reportes/mascotas', mascotasReportesRoutes);
router.use('/reportes/veterinarios', veterinariansReportesRoutes);

export default router;
