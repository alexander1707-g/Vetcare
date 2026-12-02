import { responderLista } from '../utils/manejarRespuesta.js';

import {
  obtenerVeterinariosPorEspecialidad,
  obtenerVeterinariosSinCitas,
  obtenerCitasPorVeterinario,
  obtenerVeterinariosConMasDeCincoCitas
} from '../models/veterinarians.reportes.model.js';

export const veterinariosPorEspecialidad = responderLista(
  'reporte veterinarios-por-especialidad',
  obtenerVeterinariosPorEspecialidad
);

export const veterinariosSinCitas = responderLista(
  'reporte veterinarios-sin-citas',
  obtenerVeterinariosSinCitas
);

export const citasPorVeterinario = responderLista(
  'reporte citas-por-veterinario',
  obtenerCitasPorVeterinario
);

export const veterinariosConMasDeCincoCitas = responderLista(
  'reporte veterinarios-mas-de-cinco-citas',
  obtenerVeterinariosConMasDeCincoCitas
);
