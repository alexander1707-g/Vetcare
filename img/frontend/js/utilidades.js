/* =====================================================================
   VetCare - Utilidades compartidas
   Acceso al DOM, texto seguro, fechas, notificaciones y paneles desplegables.
   ===================================================================== */

const obtenerElementoPorId = (identificador) => document.getElementById(identificador);

// Convierte texto en HTML seguro para evitar inyección de código.
const escaparHtml = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (caracter) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[caracter]));

// Fecha de hoy como AAAA-MM-DD (para validar que una fecha no sea futura).
function obtenerFechaActualComoTexto() {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

const formatearFechaDeLaCita = (fecha) =>
  fecha ? new Date(fecha).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/* ---------------------------------------------------------------------
   Notificaciones (mensajes de éxito y de error)
   --------------------------------------------------------------------- */
function mostrarNotificacion(mensaje, tipo = 'exito') {
  const contenedor = obtenerElementoPorId('contenedor-de-notificaciones');
  const notificacion = document.createElement('div');
  notificacion.className = `notificacion notificacion-${tipo}`;
  notificacion.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  notificacion.textContent = mensaje;
  contenedor.appendChild(notificacion);

  setTimeout(() => {
    notificacion.classList.add('saliendo');
    setTimeout(() => notificacion.remove(), 300);
  }, 4500);
}

/* ---------------------------------------------------------------------
   Paneles desplegables
   Cada panel tiene un botón que lo abre y lo cierra. Mientras está cerrado
   se marca como "inert" para que el teclado no entre en sus campos ocultos.
   --------------------------------------------------------------------- */
function crearPanelDesplegable({ identificadorDelPanel, identificadorDelBoton, alAbrir }) {
  const panel = obtenerElementoPorId(identificadorDelPanel);
  // El botón es opcional: el panel de editar se abre desde la tabla.
  const botonAlternar = identificadorDelBoton ? obtenerElementoPorId(identificadorDelBoton) : null;

  const estaAbierto = () => panel.classList.contains('abierto');

  function abrir() {
    panel.classList.add('abierto');
    panel.inert = false;
    if (botonAlternar) botonAlternar.setAttribute('aria-expanded', 'true');
    if (alAbrir) alAbrir();
  }

  function cerrar() {
    panel.classList.remove('abierto');
    panel.inert = true;
    if (botonAlternar) botonAlternar.setAttribute('aria-expanded', 'false');
  }

  if (botonAlternar) botonAlternar.addEventListener('click', () => (estaAbierto() ? cerrar() : abrir()));

  return { abrir, cerrar, estaAbierto, panel };
}

/* ---------------------------------------------------------------------
   Fechas de apoyo para el filtro por rango (el calendario está en calendario.js)
   --------------------------------------------------------------------- */
function fechaLocalComoTexto(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

// Rango de un atajo: hoy, semana (lunes a domingo), mes, año o últimos 12/36 meses.
function calcularRangoDeAtajo(tipo) {
  const hoy = new Date();
  hoy.setHours(12, 0, 0, 0);
  let inicio = new Date(hoy);
  let fin = new Date(hoy);

  if (tipo === 'semana') {
    inicio.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
    fin = new Date(inicio);
    fin.setDate(inicio.getDate() + 6);
  } else if (tipo === 'mes') {
    inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1, 12);
    fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0, 12);
  } else if (tipo === 'anio') {
    inicio = new Date(hoy.getFullYear(), 0, 1, 12);
    fin = new Date(hoy.getFullYear(), 11, 31, 12);
  } else if (tipo === 'ult12' || tipo === 'ult36') {
    inicio = new Date(hoy.getFullYear() - (tipo === 'ult12' ? 1 : 3), hoy.getMonth(), hoy.getDate() + 1, 12);
  }
  return { desde: fechaLocalComoTexto(inicio), hasta: fechaLocalComoTexto(fin) };
}
