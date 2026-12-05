import { responderLista } from '../utils/manejarRespuesta.js';

import {
  obtenerCitasRecientes,
  obtenerVeterinariosSinCitas,
  obtenerCitasPorVeterinario,
  obtenerVeterinariosCon20OMasCitasCompletadas
} from '../models/veterinarians.reportes.model.js';

export const citasRecientes = responderLista(
  'reporte citas-recientes',
  obtenerCitasRecientes
);

export const veterinariosSinCitas = responderLista(
  'reporte veterinarios-sin-citas',
  obtenerVeterinariosSinCitas
);

export const citasPorVeterinario = responderLista(
  'reporte citas-por-veterinario',
  obtenerCitasPorVeterinario
);

export const veterinariosCon20OMasCitasCompletadas = responderLista(
  'reporte veterinarios-con-20-o-mas-citas-completadas',
  obtenerVeterinariosCon20OMasCitasCompletadas
);
