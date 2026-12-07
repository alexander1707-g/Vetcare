/* =====================================================================
   VetCare - Vista: Reportes
   ===================================================================== */

/* ---------------------------------------------------------------------
   Vista 3: Reportes
   Cada tarjeta llama a un endpoint de /api/reportes y dibuja su tabla.
   --------------------------------------------------------------------- */
const REPORTES = [
  { grupo: 'mascotas', icono: '🐕', titulo: 'Mascotas por cliente', tecnica: 'JOIN de 4 tablas', ruta: '/api/reportes/mascotas/mascotas-por-cliente', pregunta: '¿Qué mascotas tiene cada cliente, con su raza, especie, sexo y peso?' },
  { grupo: 'mascotas', icono: '🔍', titulo: 'Mascotas sin citas', tecnica: 'LEFT JOIN', ruta: '/api/reportes/mascotas/sin-citas', pregunta: '¿Qué mascotas registradas nunca han tenido una cita médica?' },
  { grupo: 'mascotas', icono: '⚖️', titulo: 'Mascotas por especie', tecnica: 'COUNT, AVG, MIN, MAX + GROUP BY', ruta: '/api/reportes/mascotas/por-especie', pregunta: '¿Cuántas mascotas hay por especie y cuál es su peso promedio, mínimo y máximo?' },
  { grupo: 'mascotas', icono: '👨‍👩‍👧', titulo: 'Clientes con varias mascotas', tecnica: 'GROUP BY + HAVING', ruta: '/api/reportes/mascotas/clientes-varias-mascotas', pregunta: '¿Qué clientes tienen más de una mascota y cuántas?' },
  { grupo: 'veterinarios', icono: '📅', titulo: 'Citas recientes', tecnica: 'JOIN de 5 tablas', ruta: '/api/reportes/veterinarios/citas-recientes', pregunta: '¿Cuáles son las 50 citas más recientes, con veterinario, especialidad, mascota y dueño?' },
  { grupo: 'veterinarios', icono: '🪑', titulo: 'Veterinarios sin citas', tecnica: 'LEFT JOIN', ruta: '/api/reportes/veterinarios/veterinarios-sin-citas', pregunta: '¿Qué veterinarios no tienen ninguna cita asignada?' },
  { grupo: 'veterinarios', icono: '📈', titulo: 'Citas por veterinario', tecnica: 'COUNT + GROUP BY', ruta: '/api/reportes/veterinarios/citas-por-veterinario', pregunta: '¿Cuántas citas tiene cada veterinario y cuál es la fecha más reciente?' },
  { grupo: 'veterinarios', icono: '🏅', titulo: 'Veterinarios con más citas completadas', tecnica: 'GROUP BY + HAVING', ruta: '/api/reportes/veterinarios/veterinarios-con-20-o-mas-citas-completadas', pregunta: '¿Qué veterinarios han completado 20 citas o más?' },
];

const ETIQUETAS_DE_COLUMNAS = {
  id: 'ID', id_mascota: 'ID', veterinarian: 'Veterinario', specialty: 'Especialidad', scheduled_at: 'Fecha de la cita',
  status: 'Estado', pet: 'Mascota', owner: 'Dueño', phone: 'Teléfono', is_active: 'Estado',
  total_appointments: 'Total de citas', last_appointment: 'Última cita', completed_appointments: 'Citas completadas',
  mascota: 'Mascota', especie: 'Especie', raza: 'Raza', sexo: 'Sexo', peso_kg: 'Peso (kg)', dueno: 'Dueño',
  telefono_dueno: 'Teléfono', total_mascotas: 'Total de mascotas', peso_promedio_kg: 'Peso promedio (kg)',
  peso_minimo_kg: 'Peso mínimo (kg)', peso_maximo_kg: 'Peso máximo (kg)', documento: 'Documento',
  cliente: 'Cliente', telefono: 'Teléfono', cantidad_mascotas: 'Mascotas',
};

function formatearValorDeReporte(valor) {
  if (typeof valor === 'boolean') return `<span class="etiqueta-de-estado ${valor ? 'activo' : 'inactivo'}">${valor ? 'Activo' : 'Inactivo'}</span>`;
  return valor == null ? '—' : escaparHtml(valor);
}

let numeroDeUltimoReporte = 0;
let filasDelReporte = [];
let columnasDelReporte = [];
let paginaDelReporte = 1;

// Dibuja solo la página actual del reporte (el backend entrega todas las filas).
function dibujarPaginaDelReporte() {
  const limite = Number(obtenerElementoPorId('reporte-limite').value);
  const totalDePaginas = Math.max(1, Math.ceil(filasDelReporte.length / limite));
  paginaDelReporte = Math.min(Math.max(paginaDelReporte, 1), totalDePaginas);
  const inicio = (paginaDelReporte - 1) * limite;
  const filasDeLaPagina = filasDelReporte.slice(inicio, inicio + limite);

  obtenerElementoPorId('reporte-encabezado').innerHTML =
    '<tr>' + columnasDelReporte.map((c) => `<th>${escaparHtml(ETIQUETAS_DE_COLUMNAS[c] || c)}</th>`).join('') + '</tr>';
  obtenerElementoPorId('reporte-cuerpo').innerHTML = filasDeLaPagina
    .map((fila) => '<tr>' + columnasDelReporte.map((c) => `<td>${formatearValorDeReporte(fila[c])}</td>`).join('') + '</tr>')
    .join('');
  obtenerElementoPorId('reporte-tabla').hidden = false;

  const contador = obtenerElementoPorId('reporte-contador');
  contador.hidden = false;
  contador.textContent = `Mostrando ${inicio + 1}–${inicio + filasDeLaPagina.length} de ${filasDelReporte.length} ${filasDelReporte.length === 1 ? 'fila' : 'filas'}`;

  obtenerElementoPorId('reporte-paginacion').hidden = totalDePaginas <= 1;
  obtenerElementoPorId('reporte-informacion-de-pagina').textContent = `Página ${paginaDelReporte} de ${totalDePaginas}`;
  obtenerElementoPorId('reporte-primera-pagina').disabled = obtenerElementoPorId('reporte-pagina-anterior').disabled = paginaDelReporte <= 1;
  obtenerElementoPorId('reporte-pagina-siguiente').disabled = obtenerElementoPorId('reporte-ultima-pagina').disabled = paginaDelReporte >= totalDePaginas;
  obtenerElementoPorId('reporte-control-de-filas').hidden = false;
}

// En pantallas anchas el panel ya está al lado; en celular está debajo de la lista y hay que subirlo a la vista.
function llevarElPanelALaVista() {
  const panel = obtenerElementoPorId('reporte-resultado');
  panel.scrollTop = 0;
  if (window.matchMedia('(max-width: 900px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function irAPaginaDelReporte(pagina) {
  paginaDelReporte = pagina;
  dibujarPaginaDelReporte();
  llevarElPanelALaVista();
}

async function cargarReporte(indice) {
  const reporte = REPORTES[indice];
  const numeroDeEsteReporte = ++numeroDeUltimoReporte;
  const tabla = obtenerElementoPorId('reporte-tabla');
  const estado = obtenerElementoPorId('reporte-estado');

  document.querySelectorAll('.tarjeta-de-reporte').forEach((tarjeta) =>
    tarjeta.classList.toggle('activa', Number(tarjeta.dataset.indice) === indice));
  obtenerElementoPorId('reporte-vacio').hidden = true;
  obtenerElementoPorId('reporte-resultado').hidden = false;
  obtenerElementoPorId('reporte-titulo').textContent = `${reporte.icono} ${reporte.titulo}`;
  obtenerElementoPorId('reporte-pregunta').textContent = reporte.pregunta;
  obtenerElementoPorId('reporte-contador').hidden = true;
  obtenerElementoPorId('reporte-paginacion').hidden = true;
  obtenerElementoPorId('reporte-control-de-filas').hidden = true;
  tabla.hidden = true;
  estado.hidden = false;
  estado.className = 'texto-tenue';
  estado.textContent = 'Consultando… (si el backend estaba dormido puede tardar ~50 s)';
  llevarElPanelALaVista();

  try {
    const contenidoJson = exigirRespuestaCorrecta(await pedirALaApi(reporte.ruta));
    if (numeroDeEsteReporte !== numeroDeUltimoReporte) return;
    if (contenidoJson.data.length === 0) {
      estado.textContent = 'Esta consulta no devolvió filas.';
      return;
    }
    columnasDelReporte = Object.keys(contenidoJson.data[0]);
    filasDelReporte = contenidoJson.data;
    paginaDelReporte = 1;
    estado.hidden = true;
    dibujarPaginaDelReporte();
  } catch (error) {
    if (numeroDeEsteReporte !== numeroDeUltimoReporte) return;
    estado.className = 'mensaje-de-error';
    estado.textContent = `No se pudo generar el reporte: ${error.message}`;
  }
}

REPORTES.forEach((reporte, indice) => {
  obtenerElementoPorId('reportes-' + reporte.grupo).insertAdjacentHTML('beforeend', `
    <button type="button" class="tarjeta-de-reporte" data-indice="${indice}">
      <span class="reporte-icono" aria-hidden="true">${reporte.icono}</span>
      <strong>${escaparHtml(reporte.titulo)}</strong>
      <span class="etiqueta-sql">${escaparHtml(reporte.tecnica)}</span>
      <span class="texto-tenue texto-pequeno">${escaparHtml(reporte.pregunta)}</span>
    </button>`);
});
document.querySelectorAll('.tarjeta-de-reporte').forEach((tarjeta) =>
  tarjeta.addEventListener('click', () => cargarReporte(Number(tarjeta.dataset.indice))));

obtenerElementoPorId('reporte-limite').addEventListener('change', () => irAPaginaDelReporte(1));
obtenerElementoPorId('reporte-primera-pagina').addEventListener('click', () => irAPaginaDelReporte(1));
obtenerElementoPorId('reporte-pagina-anterior').addEventListener('click', () => irAPaginaDelReporte(paginaDelReporte - 1));
obtenerElementoPorId('reporte-pagina-siguiente').addEventListener('click', () => irAPaginaDelReporte(paginaDelReporte + 1));
obtenerElementoPorId('reporte-ultima-pagina').addEventListener('click', () => irAPaginaDelReporte(Infinity));
