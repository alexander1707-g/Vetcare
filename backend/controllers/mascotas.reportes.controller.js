/**
 * Controladores de los reportes de mascotas. Cada uno responde { ok, total, data }
 * con el resultado de su consulta (o un error 500 si falla).
 */
import { responderLista } from '../utils/manejarRespuesta.js';
import {
  obtenerMascotasPorCliente,
  obtenerMascotasSinCitas,
  obtenerMascotasPorEspecie,
  obtenerClientesConVariasMascotas,
} from '../models/mascotas.reportes.model.js';

/** Reporte: mascotas de cada cliente. */
export const mascotasPorCliente = responderLista('reporte mascotas-por-cliente', obtenerMascotasPorCliente);

/** Reporte: mascotas que nunca han tenido una cita. */
export const mascotasSinCitas = responderLista('reporte sin-citas', obtenerMascotasSinCitas);

/** Reporte: cantidad y pesos de las mascotas por especie. */
export const mascotasPorEspecie = responderLista('reporte por-especie', obtenerMascotasPorEspecie);

/** Reporte: clientes con más de una mascota. */
export const clientesConVariasMascotas = responderLista('reporte clientes-varias-mascotas', obtenerClientesConVariasMascotas);
