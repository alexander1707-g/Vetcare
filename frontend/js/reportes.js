/* =====================================================================
   VetCare - Vista: Reportes
   ===================================================================== */

/* ---------------------------------------------------------------------
   Vista 3: Reportes
   Cada tarjeta llama a un endpoint de /api/reportes y dibuja su tabla.
   --------------------------------------------------------------------- */
const REPORTES = [
  { grupo: 'mascotas', icono: '🐕', titulo: 'Mascotas por cliente', ruta: '/api/reportes/mascotas/mascotas-por-cliente', pregunta: '¿Qué mascotas tiene cada cliente, con su raza, especie, sexo y peso?' },
  { grupo: 'mascotas', icono: '🔍', titulo: 'Mascotas sin citas', ruta: '/api/reportes/mascotas/sin-citas', pregunta: '¿Qué mascotas registradas nunca han tenido una cita médica?' },
  { grupo: 'mascotas', icono: '⚖️', titulo: 'Mascotas por especie', ruta: '/api/reportes/mascotas/por-especie', pregunta: '¿Cuántas mascotas hay por especie y cuál es su peso promedio, mínimo y máximo?' },
  { grupo: 'mascotas', icono: '👨‍👩‍👧', titulo: 'Clientes con varias mascotas', ruta: '/api/reportes/mascotas/clientes-varias-mascotas', pregunta: '¿Qué clientes tienen más de una mascota y cuántas?' },
  { grupo: 'veterinarios', icono: '📅', titulo: 'Citas recientes', ruta: '/api/reportes/veterinarios/citas-recientes', pregunta: '¿Cuáles son las 50 citas más recientes, con veterinario, especialidad, mascota y dueño?' },
  { grupo: 'veterinarios', icono: '🪑', titulo: 'Veterinarios sin citas', ruta: '/api/reportes/veterinarios/veterinarios-sin-citas', pregunta: '¿Qué veterinarios no tienen ninguna cita asignada?' },
  { grupo: 'veterinarios', icono: '📈', titulo: 'Citas por veterinario', ruta: '/api/reportes/veterinarios/citas-por-veterinario', pregunta: '¿Cuántas citas tiene cada veterinario y cuál es la fecha más reciente?' },
  { grupo: 'veterinarios', icono: '🏅', titulo: 'Veterinarios con más citas completadas', ruta: '/api/reportes/veterinarios/veterinarios-con-20-o-mas-citas-completadas', pregunta: '¿Qué veterinarios han completado 20 citas o más?' },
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
let filasCompletasDelReporte = []; // todas las filas que devolvió el backend
let filasDelReporte = [];          // filas que coinciden con la búsqueda
let columnasDelReporte = [];
let paginaDelReporte = 1;
let tablaVisible = true;
let estadisticasVisibles = true;
let hayReporteConDatos = false;
let columnaDeFechaDelReporte = null; // columna de fecha que usa el filtro (null = el reporte no tiene fechas)

// Filtro por fechas (rango Desde / Hasta). Solo aparece en los reportes que tienen una columna de fecha.
const filtroDeFechasDelReporte = crearFiltroDeFechas({
  identificadorDelContenedor: 'reporte-fechas',
  identificadorDesde: 'reporte-fecha-desde',
  identificadorHasta: 'reporte-fecha-hasta',
  identificadorBorrar: 'reporte-fechas-borrar',
  alCambiar: () => filtrarFilasDelReporte(),
});

// Primera columna cuyos valores son todos fechas (AAAA-MM-DD o ISO con hora).
function detectarColumnaDeFechaDelReporte() {
  return columnasDelReporte.find((columna) => {
    const valores = filasCompletasDelReporte.map((fila) => fila[columna]).filter((v) => v != null && v !== '');
    return valores.length > 0 && valores.every((v) => typeof v === 'string' && PATRON_FECHA_ISO.test(v));
  }) || null;
}

// Fecha de una celda como AAAA-MM-DD en hora local (las fechas sin hora se dejan tal cual).
function fechaDeLaCeldaComoTexto(valor) {
  const texto = String(valor ?? '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
  const fecha = new Date(texto);
  return Number.isNaN(fecha.getTime()) ? '' : fechaLocalComoTexto(fecha);
}

// Muestra el filtro de fechas solo si el reporte tiene una columna de fecha.
function prepararFiltroDeFechasDelReporte() {
  columnaDeFechaDelReporte = detectarColumnaDeFechaDelReporte();
  obtenerElementoPorId('reporte-fechas').hidden = !columnaDeFechaDelReporte;
  if (columnaDeFechaDelReporte) {
    obtenerElementoPorId('reporte-fechas-etiqueta').textContent = ETIQUETAS_DE_COLUMNAS[columnaDeFechaDelReporte] || columnaDeFechaDelReporte;
  }
}

// Texto sin tildes y en minúsculas, para buscar sin importar mayúsculas ni acentos.
const normalizarParaBuscar = (texto) =>
  String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Deja en filasDelReporte solo las filas que contienen el texto buscado en cualquier columna
// y que caen dentro del rango de fechas elegido.
function filtrarFilasDelReporte() {
  const termino = normalizarParaBuscar(obtenerElementoPorId('reporte-buscar').value.trim());
  const { desde, hasta } = filtroDeFechasDelReporte.obtener();
  const filtraPorFecha = Boolean(columnaDeFechaDelReporte) && Boolean(desde || hasta);
  filasDelReporte = filasCompletasDelReporte.filter((fila) => {
    const coincideConElTexto = !termino || columnasDelReporte.some((c) => {
      const valor = typeof fila[c] === 'boolean' ? (fila[c] ? 'Activo' : 'Inactivo') : fila[c];
      return normalizarParaBuscar(valor).includes(termino);
    });
    if (!coincideConElTexto) return false;
    if (!filtraPorFecha) return true;
    const fecha = fechaDeLaCeldaComoTexto(fila[columnaDeFechaDelReporte]);
    return Boolean(fecha) && (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
  });
  paginaDelReporte = 1;
  actualizarEstadisticasDelReporte(filasDelReporte, columnasDelReporte, filasCompletasDelReporte.length);
  dibujarPaginaDelReporte();
}

// Dibuja solo la página actual del reporte (el backend entrega todas las filas).
function dibujarPaginaDelReporte() {
  const mensajeSinResultados = obtenerElementoPorId('reporte-sin-resultados');
  if (filasDelReporte.length === 0) {
    obtenerElementoPorId('reporte-tabla').hidden = true;
    obtenerElementoPorId('reporte-contador').hidden = true;
    obtenerElementoPorId('reporte-paginacion').hidden = true;
    mensajeSinResultados.hidden = false;
    const textoBuscado = obtenerElementoPorId('reporte-buscar').value.trim();
    mensajeSinResultados.textContent = textoBuscado
      ? `Ninguna fila coincide con "${textoBuscado}".`
      : 'Ninguna fila coincide con el rango de fechas elegido.';
    hayReporteConDatos = true;
    aplicarVisibilidadDeLaTabla();
    return;
  }
  mensajeSinResultados.hidden = true;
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
  contador.textContent = `Mostrando ${inicio + 1}–${inicio + filasDeLaPagina.length} de ${filasDelReporte.length} ${filasDelReporte.length === 1 ? 'fila' : 'filas'}` +
    (filasDelReporte.length !== filasCompletasDelReporte.length ? ` (filtradas de ${filasCompletasDelReporte.length})` : '');

  obtenerElementoPorId('reporte-paginacion').hidden = totalDePaginas <= 1;
  obtenerElementoPorId('reporte-informacion-de-pagina').textContent = `Página ${paginaDelReporte} de ${totalDePaginas}`;
  obtenerElementoPorId('reporte-primera-pagina').disabled = obtenerElementoPorId('reporte-pagina-anterior').disabled = paginaDelReporte <= 1;
  obtenerElementoPorId('reporte-pagina-siguiente').disabled = obtenerElementoPorId('reporte-ultima-pagina').disabled = paginaDelReporte >= totalDePaginas;
  hayReporteConDatos = true;
  aplicarVisibilidadDeLaTabla();
}

// Muestra u oculta la tabla (con su contador, paginación y selector de filas) y las estadísticas.
function aplicarVisibilidadDeLaTabla() {
  obtenerElementoPorId('reporte-contenido-tabla').hidden = !tablaVisible;
  obtenerElementoPorId('reporte-control-de-filas').hidden = !(tablaVisible && hayReporteConDatos);
  obtenerElementoPorId('reporte-panel-estadisticas').hidden = !(estadisticasVisibles && hayReporteConDatos);
  obtenerElementoPorId('reporte-pestana-tabla').setAttribute('aria-pressed', String(tablaVisible));
  obtenerElementoPorId('reporte-pestana-estadisticas').setAttribute('aria-pressed', String(estadisticasVisibles));
}

function irAPaginaDelReporte(pagina) {
  paginaDelReporte = pagina;
  dibujarPaginaDelReporte();
}

async function cargarReporte(indice) {
  const reporte = REPORTES[indice];
  const numeroDeEsteReporte = ++numeroDeUltimoReporte;
  const tabla = obtenerElementoPorId('reporte-tabla');
  const estado = obtenerElementoPorId('reporte-estado');

  document.querySelectorAll('.arbol-reporte').forEach((tarjeta) =>
    tarjeta.classList.toggle('activa', Number(tarjeta.dataset.indice) === indice));
  obtenerElementoPorId('reporte-vacio').hidden = true;
  obtenerElementoPorId('reporte-resultado').hidden = false;
  obtenerElementoPorId('reporte-titulo').textContent = `${reporte.icono} ${reporte.titulo}`;
  obtenerElementoPorId('reporte-pregunta').textContent = reporte.pregunta;
  obtenerElementoPorId('reporte-contador').hidden = true;
  obtenerElementoPorId('reporte-paginacion').hidden = true;
  hayReporteConDatos = false;
  obtenerElementoPorId('reporte-buscar').value = '';
  filtroDeFechasDelReporte.limpiar();
  columnaDeFechaDelReporte = null;
  obtenerElementoPorId('reporte-fechas').hidden = true;
  obtenerElementoPorId('reporte-sin-resultados').hidden = true;
  aplicarVisibilidadDeLaTabla();
  tabla.hidden = true;
  estado.hidden = false;
  estado.className = 'texto-tenue';
  estado.textContent = 'Consultando… (si el backend estaba dormido puede tardar ~50 s)';

  try {
    const contenidoJson = exigirRespuestaCorrecta(await pedirALaApi(reporte.ruta));
    if (numeroDeEsteReporte !== numeroDeUltimoReporte) return;
    if (contenidoJson.data.length === 0) {
      estado.textContent = 'Esta consulta no devolvió filas.';
      return;
    }
    columnasDelReporte = Object.keys(contenidoJson.data[0]);
    filasCompletasDelReporte = contenidoJson.data;
    filasDelReporte = filasCompletasDelReporte;
    paginaDelReporte = 1;
    estado.hidden = true;
    prepararFiltroDeFechasDelReporte();
    actualizarEstadisticasDelReporte(filasDelReporte, columnasDelReporte, filasCompletasDelReporte.length);
    dibujarPaginaDelReporte();
  } catch (error) {
    if (numeroDeEsteReporte !== numeroDeUltimoReporte) return;
    estado.className = 'mensaje-de-error';
    estado.textContent = `No se pudo generar el reporte: ${error.message}`;
  }
}

// Árbol: cada informe muestra solo su emoji y su título.
REPORTES.forEach((reporte, indice) => {
  obtenerElementoPorId('reportes-' + reporte.grupo).insertAdjacentHTML('beforeend', `
    <button type="button" class="arbol-reporte" data-indice="${indice}">
      <span class="reporte-icono" aria-hidden="true">${reporte.icono}</span>
      <span>${escaparHtml(reporte.titulo)}</span>
    </button>`);
});
document.querySelectorAll('.arbol-reporte').forEach((boton) =>
  boton.addEventListener('click', () => cargarReporte(Number(boton.dataset.indice))));

// Grupos desplegables del árbol (Mascotas / Veterinarios).
['mascotas', 'veterinarios'].forEach((grupo) =>
  crearPanelDesplegable({ identificadorDelPanel: 'arbol-panel-' + grupo, identificadorDelBoton: 'arbol-boton-' + grupo }));

// Pestañas del informe: cada una muestra u oculta su contenido (siempre queda una visible).
obtenerElementoPorId('reporte-pestana-tabla').addEventListener('click', () => {
  tablaVisible = !tablaVisible;
  if (!tablaVisible && !estadisticasVisibles) estadisticasVisibles = true;
  aplicarVisibilidadDeLaTabla();
});
obtenerElementoPorId('reporte-pestana-estadisticas').addEventListener('click', () => {
  estadisticasVisibles = !estadisticasVisibles;
  if (!estadisticasVisibles && !tablaVisible) tablaVisible = true;
  aplicarVisibilidadDeLaTabla();
});

obtenerElementoPorId('reporte-buscar').addEventListener('input', filtrarFilasDelReporte);
obtenerElementoPorId('reporte-limpiar-busqueda').addEventListener('click', () => {
  obtenerElementoPorId('reporte-buscar').value = '';
  filtrarFilasDelReporte();
  obtenerElementoPorId('reporte-buscar').focus();
});

obtenerElementoPorId('reporte-limite').addEventListener('change', () => irAPaginaDelReporte(1));
obtenerElementoPorId('reporte-primera-pagina').addEventListener('click', () => irAPaginaDelReporte(1));
obtenerElementoPorId('reporte-pagina-anterior').addEventListener('click', () => irAPaginaDelReporte(paginaDelReporte - 1));
obtenerElementoPorId('reporte-pagina-siguiente').addEventListener('click', () => irAPaginaDelReporte(paginaDelReporte + 1));
obtenerElementoPorId('reporte-ultima-pagina').addEventListener('click', () => irAPaginaDelReporte(Infinity));
