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
   Filtro por rango de fechas (botón con calendario + panel flotante)
   El HTML trae los campos; esta función los conecta y avisa con alCambiar().
   --------------------------------------------------------------------- */
function fechaLocalComoTexto(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

// Rango de un atajo: hoy, semana (lunes a domingo) o mes actual.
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
  }
  return { desde: fechaLocalComoTexto(inicio), hasta: fechaLocalComoTexto(fin) };
}

// "2026-12-07" -> "07/12/2026" (se parte el texto para evitar problemas de zona horaria).
function formatearFechaCorta(fecha) {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

/* El filtro se muestra como un botón con icono de calendario. Al pulsarlo se abre un
   panel flotante con los atajos (hoy, semana, mes) y los campos Desde / Hasta. */
function crearFiltroDeFechas({ identificadorDelContenedor, identificadorDesde, identificadorHasta, identificadorBorrar, alCambiar }) {
  const contenedor = obtenerElementoPorId(identificadorDelContenedor);
  const campoDesde = obtenerElementoPorId(identificadorDesde);
  const campoHasta = obtenerElementoPorId(identificadorHasta);
  const botonBorrar = obtenerElementoPorId(identificadorBorrar);
  const botonDelCalendario = contenedor.querySelector('.filtro-fechas-boton');
  const panel = contenedor.querySelector('.filtro-fechas-panel');
  const punto = contenedor.querySelector('.filtro-fechas-punto');
  const atajos = [...contenedor.querySelectorAll('[data-atajo]')];
  const descripcionBase = botonDelCalendario.getAttribute('aria-label');

  function abrirPanel() {
    panel.hidden = false;
    // Si el panel se saldría de la pantalla por la derecha, se alinea al borde derecho del botón.
    panel.classList.remove('alinear-derecha');
    if (panel.getBoundingClientRect().right > window.innerWidth - 8) panel.classList.add('alinear-derecha');
    botonDelCalendario.setAttribute('aria-expanded', 'true');
  }

  function cerrarPanel() {
    panel.hidden = true;
    botonDelCalendario.setAttribute('aria-expanded', 'false');
  }

  function sincronizar() {
    campoDesde.max = campoHasta.value || '';
    campoHasta.min = campoDesde.value || '';
    campoDesde.classList.toggle('vacio', !campoDesde.value);
    campoHasta.classList.toggle('vacio', !campoHasta.value);

    const hayFiltro = Boolean(campoDesde.value || campoHasta.value);
    botonDelCalendario.classList.toggle('con-valor', hayFiltro);
    punto.hidden = !hayFiltro;
    botonBorrar.hidden = !hayFiltro;

    // El texto del botón resume el rango elegido (para el cursor y los lectores de pantalla).
    let descripcion = descripcionBase;
    if (campoDesde.value && campoHasta.value) {
      descripcion = campoDesde.value === campoHasta.value
        ? `${descripcionBase}: ${formatearFechaCorta(campoDesde.value)}`
        : `${descripcionBase}: del ${formatearFechaCorta(campoDesde.value)} al ${formatearFechaCorta(campoHasta.value)}`;
    } else if (campoDesde.value) {
      descripcion = `${descripcionBase}: desde el ${formatearFechaCorta(campoDesde.value)}`;
    } else if (campoHasta.value) {
      descripcion = `${descripcionBase}: hasta el ${formatearFechaCorta(campoHasta.value)}`;
    }
    botonDelCalendario.title = descripcion;
    botonDelCalendario.setAttribute('aria-label', descripcion);

    atajos.forEach((boton) => {
      const rango = calcularRangoDeAtajo(boton.dataset.atajo);
      const activo = rango.desde === campoDesde.value && rango.hasta === campoHasta.value;
      boton.classList.toggle('activo', activo);
      boton.setAttribute('aria-pressed', String(activo));
    });
  }

  function establecer(desde, hasta) {
    campoDesde.value = desde;
    campoHasta.value = hasta;
    sincronizar();
  }

  // Abrir y cerrar el panel: botón, clic fuera y tecla Escape.
  botonDelCalendario.addEventListener('click', () => (panel.hidden ? abrirPanel() : cerrarPanel()));
  document.addEventListener('pointerdown', (evento) => {
    if (!panel.hidden && !contenedor.contains(evento.target)) cerrarPanel();
  });
  contenedor.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !panel.hidden) {
      cerrarPanel();
      botonDelCalendario.focus();
    }
  });

  // Un clic en cualquier parte del campo abre el calendario del navegador.
  [campoDesde, campoHasta].forEach((campo) =>
    campo.addEventListener('click', () => {
      try { campo.showPicker?.(); } catch { /* el navegador no lo permite: se escribe a mano */ }
    })
  );

  campoDesde.addEventListener('change', () => {
    if (campoDesde.value && campoHasta.value && campoDesde.value > campoHasta.value) campoHasta.value = campoDesde.value;
    sincronizar();
    alCambiar();
  });
  campoHasta.addEventListener('change', () => {
    if (campoDesde.value && campoHasta.value && campoHasta.value < campoDesde.value) campoDesde.value = campoHasta.value;
    sincronizar();
    alCambiar();
  });
  botonBorrar.addEventListener('click', () => { establecer('', ''); alCambiar(); });

  // Los atajos aplican el rango y cierran el panel; si ya estaba activo, lo quitan.
  atajos.forEach((boton) =>
    boton.addEventListener('click', () => {
      if (boton.classList.contains('activo')) {
        establecer('', '');
      } else {
        const rango = calcularRangoDeAtajo(boton.dataset.atajo);
        establecer(rango.desde, rango.hasta);
      }
      alCambiar();
      cerrarPanel();
    })
  );

  sincronizar();
  return {
    obtener: () => ({ desde: campoDesde.value, hasta: campoHasta.value }),
    limpiar: () => establecer('', ''),
  };
}
