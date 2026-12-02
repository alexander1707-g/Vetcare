import { query } from '../db.js';

import {
  VETERINARIOS_POR_ESPECIALIDAD,
  VETERINARIOS_SIN_CITAS,
  CITAS_POR_VETERINARIO,
  VETERINARIOS_CON_MAS_DE_CINCO_CITAS
} from '../queries/veterinarians.reportes.queries.js';

export const obtenerVeterinariosPorEspecialidad = () =>
  query(VETERINARIOS_POR_ESPECIALIDAD);

export const obtenerVeterinariosSinCitas = () =>
  query(VETERINARIOS_SIN_CITAS);

export const obtenerCitasPorVeterinario = () =>
  query(CITAS_POR_VETERINARIO);

export const obtenerVeterinariosConMasDeCincoCitas = () =>
  query(VETERINARIOS_CON_MAS_DE_CINCO_CITAS);
