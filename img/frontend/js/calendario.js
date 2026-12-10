/* =====================================================================
   VetCare - Calendario desplegable para filtrar por rango de fechas
   Reemplaza al <input type="date"> nativo (que dependía del navegador).
   Uso: crearFiltroDeFechas({ ... }) -> { obtener(), limpiar() }
   ===================================================================== */

const NOMBRES_DE_MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const NOMBRES_CORTOS_DE_MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const NOMBRES_DE_DIAS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

const ATAJOS_DE_FECHA = {
  hoy: 'Hoy',
  semana: 'Esta semana',
  mes: 'Este mes',
  anio: 'Este año',
  ult12: 'Último año',
  ult36: 'Últimos 3 años',
};

const ICONO_FLECHA_IZQUIERDA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const ICONO_FLECHA_DERECHA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

// "2024-03-15" -> Date local (se parte el texto para evitar problemas de zona horaria).
function textoAFecha(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  return new Date(anio, mes - 1, dia, 12);
}

function sumarDias(texto, dias) {
  const fecha = textoAFecha(texto);
  fecha.setDate(fecha.getDate() + dias);
  return fechaLocalComoTexto(fecha);
}

function formatearFechaCorta(texto) {
  const fecha = textoAFecha(texto);
  return `${fecha.getDate()} ${NOMBRES_CORTOS_DE_MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

function formatearFechaLarga(texto) {
  const fecha = textoAFecha(texto);
  return `${fecha.getDate()} de ${NOMBRES_DE_MESES[fecha.getMonth()]} de ${fecha.getFullYear()}`;
}

function crearFiltroDeFechas({ identificadorDelContenedor, identificadorDesde, identificadorHasta, identificadorBorrar, alCambiar }) {
  const contenedor = obtenerElementoPorId(identificadorDelContenedor);
  const campoDesde = obtenerElementoPorId(identificadorDesde);
  const campoHasta = obtenerElementoPorId(identificadorHasta);
  const botonBorrar = obtenerElementoPorId(identificadorBorrar);
  const pildora = contenedor.querySelector('.rango-fechas');
  const disparador = contenedor.querySelector('.rango-disparador');
  const textoDelDisparador = contenedor.querySelector('.rango-texto');
  const textoPorDefecto = textoDelDisparador.textContent;

  const permiteFuturo = contenedor.dataset.futuro === 'true';
  const hoy = obtenerFechaActualComoTexto();
  const fechaMaxima = permiteFuturo ? null : hoy;
  const atajosDisponibles = (contenedor.dataset.atajos || '').split(',').map((a) => a.trim()).filter((a) => ATAJOS_DE_FECHA[a]);

  // Estado interno del calendario
  let inicio = '';      // primera fecha elegida
  let fin = '';         // segunda fecha elegida (vacía mientras se elige)
  let sobrevuelo = '';  // fecha bajo el cursor mientras se elige el final
  let selectorEnCurso = false; // true entre el primer y el segundo clic
  let anioVisible;
  let mesVisible;

  /* ---------- Estructura del calendario ---------- */
  const calendario = document.createElement('div');
  calendario.className = 'calendario';
  calendario.id = `${identificadorDelContenedor}-calendario`;
  calendario.setAttribute('role', 'dialog');
  calendario.setAttribute('aria-label', 'Elegir rango de fechas');
  calendario.hidden = true;
  calendario.innerHTML = `
    ${atajosDisponibles.length ? `<div class="calendario-atajos" role="group" aria-label="Atajos de fecha">
      ${atajosDisponibles.map((a) => `<button type="button" data-atajo="${a}" aria-pressed="false">${ATAJOS_DE_FECHA[a]}</button>`).join('')}
    </div>` : ''}
    <div class="calendario-cuerpo">
      <div class="calendario-cabecera">
        <button type="button" class="calendario-navegar" data-navegar="-1" aria-label="Mes anterior">${ICONO_FLECHA_IZQUIERDA}</button>
        <div class="calendario-selectores">
          <select class="calendario-mes" aria-label="Mes"></select>
          <select class="calendario-anio" aria-label="Año"></select>
        </div>
        <button type="button" class="calendario-navegar" data-navegar="1" aria-label="Mes siguiente">${ICONO_FLECHA_DERECHA}</button>
      </div>
      <div class="calendario-semana" aria-hidden="true">${NOMBRES_DE_DIAS.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="calendario-dias" role="grid"></div>
      <div class="calendario-pie">
        <span class="calendario-resumen texto-tenue" aria-live="polite"></span>
        <button type="button" class="calendario-limpiar">Limpiar</button>
      </div>
    </div>`;
  contenedor.appendChild(calendario);

  const selectorDeMes = calendario.querySelector('.calendario-mes');
  const selectorDeAnio = calendario.querySelector('.calendario-anio');
  const cuadriculaDeDias = calendario.querySelector('.calendario-dias');
  const resumen = calendario.querySelector('.calendario-resumen');
  const botonesDeAtajo = [...calendario.querySelectorAll('[data-atajo]')];

  selectorDeMes.innerHTML = NOMBRES_DE_MESES.map((m, i) => `<option value="${i}">${m.charAt(0).toUpperCase() + m.slice(1)}</option>`).join('');

  function llenarAnios() {
    const anioActual = new Date().getFullYear();
    const desde = Math.min(anioActual - 40, anioVisible);
    const hasta = Math.max(permiteFuturo ? anioActual + 3 : anioActual, anioVisible);
    let opciones = '';
    for (let a = hasta; a >= desde; a--) opciones += `<option value="${a}">${a}</option>`;
    selectorDeAnio.innerHTML = opciones;
  }

  /* ---------- Dibujo ---------- */
  function construirDias() {
    selectorDeMes.value = String(mesVisible);
    llenarAnios();
    selectorDeAnio.value = String(anioVisible);

    const primerDia = new Date(anioVisible, mesVisible, 1, 12);
    const desfase = (primerDia.getDay() + 6) % 7;
    const totalDeDias = new Date(anioVisible, mesVisible + 1, 0).getDate();
    let html = '';
    for (let i = 0; i < desfase; i++) html += '<span class="calendario-vacio" aria-hidden="true"></span>';
    for (let d = 1; d <= totalDeDias; d++) {
      const fecha = fechaLocalComoTexto(new Date(anioVisible, mesVisible, d, 12));
      const deshabilitado = fechaMaxima && fecha > fechaMaxima;
      html += `<button type="button" class="calendario-dia${fecha === hoy ? ' es-hoy' : ''}" data-fecha="${fecha}" tabindex="-1"
                 aria-label="${formatearFechaLarga(fecha)}" ${deshabilitado ? 'disabled' : ''}>${d}</button>`;
    }
    cuadriculaDeDias.innerHTML = html;
    pintar();
  }

  // Marca inicio, fin y el tramo intermedio sin reconstruir la cuadrícula.
  function pintar() {
    const finProvisional = fin || (inicio && sobrevuelo ? sobrevuelo : '');
    const desde = inicio && finProvisional && finProvisional < inicio ? finProvisional : inicio;
    const hasta = inicio && finProvisional && finProvisional < inicio ? inicio : finProvisional;
    const fechaConFoco = cuadriculaDeDias.querySelector('[tabindex="0"]')?.dataset.fecha;

    cuadriculaDeDias.querySelectorAll('.calendario-dia').forEach((boton) => {
      const f = boton.dataset.fecha;
      const esInicio = f === desde;
      const esFin = f === (hasta || desde);
      boton.classList.toggle('es-inicio', esInicio);
      boton.classList.toggle('es-fin', esFin);
      boton.classList.toggle('en-rango', Boolean(desde && hasta) && f > desde && f < hasta);
      boton.classList.toggle('extremo-unico', esInicio && esFin);
      boton.setAttribute('aria-pressed', String(esInicio || esFin));
      boton.tabIndex = -1;
    });
    // Un solo día con tabindex=0 (navegación con flechas dentro de la cuadrícula).
    const candidato = cuadriculaDeDias.querySelector(`[data-fecha="${fechaConFoco}"]`)
      || cuadriculaDeDias.querySelector('.es-inicio')
      || cuadriculaDeDias.querySelector('.es-hoy')
      || cuadriculaDeDias.querySelector('.calendario-dia:not(:disabled)');
    if (candidato) candidato.tabIndex = 0;

    if (inicio && !fin) resumen.textContent = 'Elige la fecha final';
    else if (inicio && fin) resumen.textContent = inicio === fin ? formatearFechaCorta(inicio) : `${formatearFechaCorta(inicio)} – ${formatearFechaCorta(fin)}`;
    else resumen.textContent = 'Elige la fecha inicial';

    botonesDeAtajo.forEach((boton) => {
      const rango = rangoDeAtajo(boton.dataset.atajo);
      const activo = Boolean(inicio) && rango.desde === inicio && rango.hasta === fin;
      boton.classList.toggle('activo', activo);
      boton.setAttribute('aria-pressed', String(activo));
    });
  }

  function rangoDeAtajo(tipo) {
    const rango = calcularRangoDeAtajo(tipo);
    if (fechaMaxima && rango.hasta > fechaMaxima) rango.hasta = fechaMaxima;
    return rango;
  }

  function irAlMes(anio, mes) {
    const fecha = new Date(anio, mes, 1, 12);
    anioVisible = fecha.getFullYear();
    mesVisible = fecha.getMonth();
    construirDias();
  }

  /* ---------- Valor del filtro (lo que ve el resto de la app) ---------- */
  function actualizarDisparador() {
    const desde = campoDesde.value;
    const hasta = campoHasta.value;
    const hayFiltro = Boolean(desde || hasta);
    if (!hayFiltro) textoDelDisparador.textContent = textoPorDefecto;
    else if (desde && hasta) textoDelDisparador.textContent = desde === hasta ? formatearFechaCorta(desde) : `${formatearFechaCorta(desde)} – ${formatearFechaCorta(hasta)}`;
    else textoDelDisparador.textContent = desde ? `Desde ${formatearFechaCorta(desde)}` : `Hasta ${formatearFechaCorta(hasta)}`;
    pildora.classList.toggle('con-valor', hayFiltro);
    botonBorrar.hidden = !hayFiltro;
  }

  function establecer(desde, hasta) {
    campoDesde.value = desde;
    campoHasta.value = hasta;
    inicio = desde;
    fin = hasta || desde;
    sobrevuelo = '';
    actualizarDisparador();
  }

  /* ---------- Abrir y cerrar ---------- */
  const estaAbierto = () => !calendario.hidden;

  function abrir() {
    inicio = campoDesde.value;
    fin = campoHasta.value || campoDesde.value;
    sobrevuelo = '';
    selectorEnCurso = false;
    const referencia = inicio || (fechaMaxima && hoy > fechaMaxima ? fechaMaxima : hoy);
    const fecha = textoAFecha(referencia);
    anioVisible = fecha.getFullYear();
    mesVisible = fecha.getMonth();
    construirDias();

    calendario.hidden = false;
    calendario.classList.remove('alinear-derecha');
    const caja = calendario.getBoundingClientRect();
    if (caja.right > window.innerWidth - 8 && window.innerWidth > 560) calendario.classList.add('alinear-derecha');
    disparador.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => calendario.classList.add('visible'));
    (cuadriculaDeDias.querySelector('[tabindex="0"]') || calendario).focus({ preventScroll: true });
  }

  function cerrar({ devolverFoco = true } = {}) {
    if (!estaAbierto()) return;
    calendario.classList.remove('visible');
    calendario.hidden = true;
    disparador.setAttribute('aria-expanded', 'false');
    if (devolverFoco) disparador.focus({ preventScroll: true });
  }

  function aplicar(desde, hasta) {
    establecer(desde, hasta);
    alCambiar();
  }

  /* ---------- Eventos ---------- */
  disparador.addEventListener('click', () => (estaAbierto() ? cerrar() : abrir()));

  botonBorrar.addEventListener('click', () => {
    aplicar('', '');
    cerrar({ devolverFoco: false });
  });

  calendario.addEventListener('click', (evento) => {
    const navegar = evento.target.closest('[data-navegar]');
    if (navegar) {
      irAlMes(anioVisible, mesVisible + Number(navegar.dataset.navegar));
      return;
    }

    const atajo = evento.target.closest('[data-atajo]');
    if (atajo) {
      if (atajo.classList.contains('activo')) {
        aplicar('', '');
      } else {
        const rango = rangoDeAtajo(atajo.dataset.atajo);
        aplicar(rango.desde, rango.hasta);
      }
      cerrar();
      return;
    }

    if (evento.target.closest('.calendario-limpiar')) {
      aplicar('', '');
      cerrar();
      return;
    }

    const dia = evento.target.closest('.calendario-dia');
    if (!dia || dia.disabled) return;
    const fecha = dia.dataset.fecha;

    if (!selectorEnCurso) {
      // Empieza una selección nueva.
      inicio = fecha;
      fin = '';
      selectorEnCurso = true;
      sobrevuelo = '';
      pintar();
      return;
    }
    // Segundo clic: cierra el rango (en cualquier orden).
    const desde = fecha < inicio ? fecha : inicio;
    const hasta = fecha < inicio ? inicio : fecha;
    selectorEnCurso = false;
    aplicar(desde, hasta);
    cerrar();
  });

  calendario.addEventListener('mouseover', (evento) => {
    const dia = evento.target.closest('.calendario-dia');
    if (!dia || dia.disabled || !selectorEnCurso || fin) return;
    sobrevuelo = dia.dataset.fecha;
    pintar();
  });

  selectorDeMes.addEventListener('change', () => irAlMes(anioVisible, Number(selectorDeMes.value)));
  selectorDeAnio.addEventListener('change', () => irAlMes(Number(selectorDeAnio.value), mesVisible));

  // Teclado: flechas para moverse por los días, Escape para cerrar.
  calendario.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') {
      evento.stopPropagation();
      cerrar();
      return;
    }
    const dia = evento.target.closest('.calendario-dia');
    if (!dia) return;
    const saltos = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let destino = null;
    if (evento.key in saltos) destino = sumarDias(dia.dataset.fecha, saltos[evento.key]);
    else if (evento.key === 'Home') destino = sumarDias(dia.dataset.fecha, -((textoAFecha(dia.dataset.fecha).getDay() + 6) % 7));
    else if (evento.key === 'End') destino = sumarDias(dia.dataset.fecha, 6 - ((textoAFecha(dia.dataset.fecha).getDay() + 6) % 7));
    if (!destino) return;
    evento.preventDefault();
    if (fechaMaxima && destino > fechaMaxima) return;
    const fechaDestino = textoAFecha(destino);
    if (fechaDestino.getMonth() !== mesVisible || fechaDestino.getFullYear() !== anioVisible) {
      irAlMes(fechaDestino.getFullYear(), fechaDestino.getMonth());
    }
    const boton = cuadriculaDeDias.querySelector(`[data-fecha="${destino}"]`);
    if (boton) {
      cuadriculaDeDias.querySelectorAll('[tabindex="0"]').forEach((b) => { b.tabIndex = -1; });
      boton.tabIndex = 0;
      boton.focus();
      if (selectorEnCurso && !fin) { sobrevuelo = destino; pintar(); boton.tabIndex = 0; }
    }
  });

  // Clic fuera: se cierra sin quitar el foco de donde el usuario haya pulsado.
  document.addEventListener('pointerdown', (evento) => {
    if (estaAbierto() && !contenedor.contains(evento.target)) cerrar({ devolverFoco: false });
  });

  actualizarDisparador();
  return {
    obtener: () => ({ desde: campoDesde.value, hasta: campoHasta.value }),
    limpiar: () => { establecer('', ''); cerrar({ devolverFoco: false }); },
  };
}
