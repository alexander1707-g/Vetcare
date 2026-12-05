import { query } from '../db.js';

import {
  CITAS_RECIENTES,
  VETERINARIOS_SIN_CITAS,
  CITAS_POR_VETERINARIO,
  VETERINARIOS_CON_20_O_MAS_CITAS_COMPLETADAS
} from '../queries/veterinarians.reportes.queries.js';

export const obtenerCitasRecientes = () =>
  query(CITAS_RECIENTES);

export const obtenerVeterinariosSinCitas = () =>
  query(VETERINARIOS_SIN_CITAS);

export const obtenerCitasPorVeterinario = () =>
  query(CITAS_POR_VETERINARIO);

export const obtenerVeterinariosCon20OMasCitasCompletadas = () =>
  query(VETERINARIOS_CON_20_O_MAS_CITAS_COMPLETADAS);
