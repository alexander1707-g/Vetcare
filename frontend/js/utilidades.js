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
