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
   Calendario desplegable para filtrar por día, semana o mes
   --------------------------------------------------------------------- */
function fechaLocalComoTexto(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

// Primer y último día del periodo que contiene la fecha (la semana va de lunes a domingo).
function calcularRango(modo, fecha) {
  const anio = fecha.getFullYear();
  const mes = fecha.getMonth();
  let inicio = new Date(anio, mes, fecha.getDate(), 12);
  let fin = new Date(inicio);
  if (modo === 'semana') {
    inicio.setDate(inicio.getDate() - ((inicio.getDay() + 6) % 7));
    fin = new Date(inicio);
    fin.setDate(inicio.getDate() + 6);
  } else if (modo === 'mes') {
    inicio = new Date(anio, mes, 1, 12);
    fin = new Date(anio, mes + 1, 0, 12);
  }
  return { desde: fechaLocalComoTexto(inicio), hasta: fechaLocalComoTexto(fin) };
}

function crearFiltroDeFechas({ identificadorDelContenedor, etiqueta, alCambiar, conAtajos = false }) {
  const contenedor = obtenerElementoPorId(identificadorDelContenedor);
  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const hoy = new Date();
  let modo = 'dia';
  let anio = hoy.getFullYear();
  let mes = hoy.getMonth();
  let rango = { desde: '', hasta: '' };
  let abierto = false;

  const enTexto = (fecha) => fecha.split('-').reverse().join('/');

  function resumen() {
    if (!rango.desde) return 'Todas las fechas';
    if (rango.desde === rango.hasta) return enTexto(rango.desde);
    return `${enTexto(rango.desde)} – ${enTexto(rango.hasta)}`;
  }

  const seleccionado = (fecha) => rango.desde && fecha >= rango.desde && fecha <= rango.hasta;

  function boton(datos, texto, activo, clase = '') {
    return `<button type="button" ${datos} class="${clase}${activo ? ' activo' : ''}" aria-pressed="${Boolean(activo)}">${texto}</button>`;
  }

  function cuadricula() {
    if (modo === 'mes') {
      return `<div class="calendario-meses">${MESES.map((nombre, i) =>
        boton(`data-mes="${i}"`, nombre, rango.desde === fechaLocalComoTexto(new Date(anio, i, 1, 12)) && rango.hasta === calcularRango('mes', new Date(anio, i, 1)).hasta)).join('')}</div>`;
    }
    const vacios = (new Date(anio, mes, 1).getDay() + 6) % 7;
    const total = new Date(anio, mes + 1, 0).getDate();
    let celdas = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d) => `<span>${d}</span>`).join('') + '<i></i>'.repeat(vacios);
    for (let dia = 1; dia <= total; dia++) {
      const fecha = fechaLocalComoTexto(new Date(anio, mes, dia, 12));
      celdas += boton(`data-dia="${dia}"`, dia, seleccionado(fecha), fecha === fechaLocalComoTexto(hoy) ? 'hoy' : '');
    }
    return `<div class="calendario-dias">${celdas}</div>`;
  }

  function dibujar() {
    const anios = [];
    for (let a = hoy.getFullYear() + 2; a >= 1900; a--) anios.push(`<option ${a === anio ? 'selected' : ''}>${a}</option>`);

    contenedor.innerHTML = `
      <span class="etiqueta-del-campo">${etiqueta}</span>
      <div class="calendario-fila">
        <button type="button" class="calendario-abrir${rango.desde ? ' con-valor' : ''}" data-abrir aria-expanded="${abierto}" title="${resumen()}" aria-label="${etiqueta}: ${resumen()}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg></button>
        ${conAtajos ? `<div class="atajos-fecha">${[['dia', 'Hoy'], ['semana', 'Esta semana'], ['mes', 'Este mes']].map(([valor, texto]) => {
          const r = calcularRango(valor, hoy);
          return boton(`data-atajo="${valor}"`, texto, rango.desde === r.desde && rango.hasta === r.hasta);
        }).join('')}</div>` : ''}
      </div>
      <div class="calendario-panel" ${abierto ? '' : 'hidden'}>
        <div class="calendario-modos">
          ${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']].map(([valor, texto]) => boton(`data-modo="${valor}"`, texto, modo === valor)).join('')}
        </div>
        <div class="calendario-cabecera">
          <button type="button" data-mover="-1" aria-label="Anterior">‹</button>
          ${modo === 'mes' ? '' : `<strong>${MESES[mes]}</strong>`}
          <select aria-label="Año">${anios.join('')}</select>
          <button type="button" data-mover="1" aria-label="Siguiente">›</button>
        </div>
        ${cuadricula()}
        <button type="button" class="calendario-quitar" data-quitar ${rango.desde ? '' : 'disabled'}>Ver todas las fechas</button>
      </div>`;
  }

  contenedor.addEventListener('click', (evento) => {
    const elegido = evento.target.closest('button');
    if (!elegido) return;
    const datos = elegido.dataset;
    let cambio = false;

    if ('abrir' in datos) abierto = !abierto;
    else if (datos.atajo) {
      // Un segundo clic sobre el atajo activo quita el filtro.
      const r = calcularRango(datos.atajo, hoy);
      rango = rango.desde === r.desde && rango.hasta === r.hasta ? { desde: '', hasta: '' } : r;
      abierto = false;
      cambio = true;
    }
    else if (datos.modo) modo = datos.modo;
    else if (datos.mover) {
      const nueva = new Date(anio, mes, 1);
      if (modo === 'mes') nueva.setFullYear(anio + Number(datos.mover));
      else nueva.setMonth(mes + Number(datos.mover));
      anio = nueva.getFullYear();
      mes = nueva.getMonth();
    } else {
      if (datos.dia) rango = calcularRango(modo, new Date(anio, mes, Number(datos.dia)));
      else if (datos.mes) rango = calcularRango('mes', new Date(anio, Number(datos.mes), 1));
      else if ('quitar' in datos) rango = { desde: '', hasta: '' };
      else return;
      abierto = false;
      cambio = true;
    }
    dibujar();
    if (cambio) alCambiar();
  });

  contenedor.addEventListener('change', (evento) => {
    if (!evento.target.matches('select')) return;
    anio = Number(evento.target.value);
    dibujar();
  });

  dibujar();
  return {
    obtener: () => ({ ...rango }),
    limpiar: () => { rango = { desde: '', hasta: '' }; abierto = false; dibujar(); },
  };
}
