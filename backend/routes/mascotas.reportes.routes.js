// Rutas de reportes de mascotas. Prefijo: /api/reportes/mascotas
import { Router } from 'express';
import {
  mascotasPorCliente,
  mascotasSinCitas,
  mascotasPorEspecie,
  clientesConVariasMascotas,
} from '../controllers/mascotas.reportes.controller.js';

const router = Router();

router.get('/mascotas-por-cliente', mascotasPorCliente);            // JOIN de 4 tablas
router.get('/sin-citas', mascotasSinCitas);                         // LEFT JOIN
router.get('/por-especie', mascotasPorEspecie);                     // COUNT/AVG/MIN/MAX + GROUP BY
router.get('/clientes-varias-mascotas', clientesConVariasMascotas); // GROUP BY + HAVING

export default router;
