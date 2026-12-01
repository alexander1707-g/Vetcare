// Controladores: reciben la petición HTTP y responden con el resultado del modelo.
import { responderLista } from '../utils/manejarRespuesta.js';
import {
  obtenerMascotasPorCliente,
  obtenerMascotasSinCitas,
  obtenerMascotasPorEspecie,
  obtenerClientesConVariasMascotas,
} from '../models/mascotas.reportes.model.js';

export const mascotasPorCliente = responderLista('reporte mascotas-por-cliente', obtenerMascotasPorCliente);
export const mascotasSinCitas = responderLista('reporte sin-citas', obtenerMascotasSinCitas);
export const mascotasPorEspecie = responderLista('reporte por-especie', obtenerMascotasPorEspecie);
export const clientesConVariasMascotas = responderLista('reporte clientes-varias-mascotas', obtenerClientesConVariasMascotas);
