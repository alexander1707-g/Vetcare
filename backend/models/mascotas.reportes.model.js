// Capa de acceso a datos: ejecuta las consultas de reportes de mascotas.
import { query } from '../db.js';
import {
  MASCOTAS_POR_CLIENTE,
  MASCOTAS_SIN_CITAS,
  MASCOTAS_POR_ESPECIE,
  CLIENTES_CON_VARIAS_MASCOTAS,
} from '../queries/mascotas.reportes.queries.js';

export const obtenerMascotasPorCliente = () => query(MASCOTAS_POR_CLIENTE);
export const obtenerMascotasSinCitas = () => query(MASCOTAS_SIN_CITAS);
export const obtenerMascotasPorEspecie = () => query(MASCOTAS_POR_ESPECIE);
export const obtenerClientesConVariasMascotas = () => query(CLIENTES_CON_VARIAS_MASCOTAS);
