/**
 * Agrupa las rutas de la API (todas cuelgan de /api).
 * Para agregar un módulo nuevo, importa su router y móntalo aquí.
 */
import { Router } from 'express';
import mascotasRoutes from './mascotas.routes.js';
import razasRoutes from './razas.routes.js';
import mascotasReportesRoutes from './mascotas.reportes.routes.js';
import veterinariansReportesRoutes from './veterinarians.reportes.routes.js'; 

const router = Router();

router.use('/mascotas', mascotasRoutes);
router.use('/razas', razasRoutes);
router.use('/reportes/mascotas', mascotasReportesRoutes);
router.use('/reportes/veterinarios', veterinariansReportesRoutes);

export default router;
