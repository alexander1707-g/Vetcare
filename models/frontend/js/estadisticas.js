/* =====================================================================
   VetCare - Estadísticas
   Tarjetas de resumen (KPI) y gráficos dibujados con HTML/SVG, sin librerías.
   Cada vista las muestra dentro de una pestaña que se puede plegar.
   ===================================================================== */

const COLORES_DE_GRAFICO = ['#2563eb', '#0ea5e9', '#16a34a', '#f59e0b', '#8b5cf6', '#ef4444', '#64748b', '#14b8a6'];

const formatearNumero = (numero, decimales = 0) =>
  Number(numero).toLocaleString('es-CO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

/* ---------------------------------------------------------------------
   Pestaña plegable: recuerda si el usuario la dejó abierta o cerrada.
   --------------------------------------------------------------------- */
function crearPestanaDeEstadisticas({ identificadorDelBoton, identificadorDelPanel, clave }) {
  const claveGuardada = `vetcare-estadisticas-${clave}`;
  const panel = crearPanelDesplegable({ identificadorDelPanel, identificadorDelBoton });

  let abiertaAlInicio = true;
  try { abiertaAlInicio = localStorage.getItem(claveGuardada) !== 'cerrado'; } catch { /* sin almacenamiento: abierta */ }
  if (abiertaAlInicio) panel.abrir();

  obtenerElementoPorId(identificadorDelBoton).addEventListener('click', () => {
    try { localStorage.setItem(claveGuardada, panel.estaAbierto() ? 'abierto' : 'cerrado'); } catch { /* ignorar */ }
  });
  return panel;
}

/* ---------------------------------------------------------------------
   Piezas de dibujo
   --------------------------------------------------------------------- */
function dibujarTarjetasDeResumen(tarjetas) {
  return `<div class="kpis">${tarjetas.map((t) => `
    <div class="kpi">
      <span class="kpi-etiqueta">${escaparHtml(t.etiqueta)}</span>
      <strong class="kpi-valor">${escaparHtml(t.valor)}</strong>
      ${t.nota ? `<span class="kpi-nota">${escaparHtml(t.nota)}</span>` : ''}
    </div>`).join('')}</div>`;
}

function envolverGrafico(titulo, subtitulo, contenido) {
  return `
    <figure class="grafico">
      <figcaption><strong>${escaparHtml(titulo)}</strong>${subtitulo ? `<span>${escaparHtml(subtitulo)}</span>` : ''}</figcaption>
      ${contenido}
    </figure>`;
}

const mensajeSinDatos = '<p class="grafico-vacio">Sin datos para graficar.</p>';

// datos = [{ etiqueta, valor }]; barras horizontales ordenadas de mayor a menor.
function dibujarBarras(titulo, subtitulo, datos, { decimales = 0, maximo = 8, unidad = '' } = {}) {
  const filas = datos.filter((d) => Number.isFinite(d.valor)).sort((a, b) => b.valor - a.valor).slice(0, maximo);
  if (filas.length === 0) return envolverGrafico(titulo, subtitulo, mensajeSinDatos);
  const mayor = Math.max(...filas.map((d) => d.valor), 0) || 1;
  const cuerpo = filas.map((d) => `
    <li>
      <span class="barra-etiqueta" title="${escaparHtml(d.etiqueta)}">${escaparHtml(d.etiqueta)}</span>
      <span class="barra-pista"><span class="barra-relleno" style="--ancho:${Math.max((d.valor / mayor) * 100, 2).toFixed(1)}%;--color:${COLORES_DE_GRAFICO[0]}"></span></span>
      <span class="barra-valor">${formatearNumero(d.valor, decimales)}${unidad}</span>
    </li>`).join('');
  return envolverGrafico(titulo, subtitulo, `<ol class="barras">${cuerpo}</ol>`);
}

// Gráfico de dona con leyenda (la leyenda lleva valor y porcentaje, así no depende solo del color).
function dibujarDona(titulo, subtitulo, datos) {
  const filas = datos.filter((d) => d.valor > 0).sort((a, b) => b.valor - a.valor);
  const total = filas.reduce((suma, d) => suma + d.valor, 0);
  if (total === 0) return envolverGrafico(titulo, subtitulo, mensajeSinDatos);

  const radio = 15.9155; // circunferencia = 100, así los trazos se expresan en porcentaje
  let acumulado = 0;
  const arcos = filas.map((d, i) => {
    const porcentaje = (d.valor / total) * 100;
    const arco = `<circle class="dona-arco" cx="21" cy="21" r="${radio}" fill="none" stroke="${COLORES_DE_GRAFICO[i % COLORES_DE_GRAFICO.length]}"
      stroke-width="5.2" stroke-dasharray="${Math.max(porcentaje - (filas.length > 1 ? 0.8 : 0), 0.2).toFixed(2)} ${(100 - porcentaje + (filas.length > 1 ? 0.8 : 0)).toFixed(2)}"
      stroke-dashoffset="${(25 - acumulado).toFixed(2)}"><title>${escaparHtml(d.etiqueta)}: ${formatearNumero(d.valor)}</title></circle>`;
    acumulado += porcentaje;
    return arco;
  }).join('');

  const leyenda = filas.map((d, i) => `
    <li>
      <span class="leyenda-punto" style="background:${COLORES_DE_GRAFICO[i % COLORES_DE_GRAFICO.length]}"></span>
      <span class="leyenda-texto" title="${escaparHtml(d.etiqueta)}">${escaparHtml(d.etiqueta)}</span>
      <span class="leyenda-valor">${formatearNumero(d.valor)} <small>${Math.round((d.valor / total) * 100)}%</small></span>
    </li>`).join('');

  return envolverGrafico(titulo, subtitulo, `
    <div class="dona">
      <svg viewBox="0 0 42 42" role="img" aria-label="${escaparHtml(titulo)}">
        <circle cx="21" cy="21" r="${radio}" fill="none" stroke="var(--pista-grafico)" stroke-width="5.2"/>
        ${arcos}
        <text x="21" y="20.2" text-anchor="middle" class="dona-total">${formatearNumero(total)}</text>
        <text x="21" y="25.2" text-anchor="middle" class="dona-total-texto">total</text>
      </svg>
      <ul class="leyenda">${leyenda}</ul>
    </div>`);
}

// Cuenta cuántas veces aparece cada valor: [{ etiqueta, valor }]
function contarPor(filas, obtenerClave) {
  const conteo = new Map();
  filas.forEach((fila) => {
    const clave = obtenerClave(fila);
    if (clave == null || clave === '') return;
    conteo.set(clave, (conteo.get(clave) || 0) + 1);
  });
  return [...conteo].map(([etiqueta, valor]) => ({ etiqueta: String(etiqueta), valor }));
}

function pintarEstadisticas(identificadorDelContenedor, html) {
  obtenerElementoPorId(identificadorDelContenedor).innerHTML = html;
}

/* ---------------------------------------------------------------------
   Estadísticas de MASCOTAS (se calculan sobre la lista ya filtrada)
   --------------------------------------------------------------------- */
function calcularEdadEnAnios(fechaDeNacimiento) {
  const [anio, mes, dia] = fechaDeNacimiento.split('-').map(Number);
  const hoy = new Date();
  let edad = hoy.getFullYear() - anio;
  if (hoy.getMonth() + 1 < mes || (hoy.getMonth() + 1 === mes && hoy.getDate() < dia)) edad--;
  return edad;
}

function actualizarEstadisticasDeMascotas(mascotas) {
  const contenedor = 'mascotas-estadisticas';
  if (mascotas.length === 0) {
    pintarEstadisticas(contenedor, '<p class="grafico-vacio">No hay mascotas que coincidan con los filtros.</p>');
    return;
  }
  const activas = mascotas.filter((m) => m.is_active).length;
  const pesos = mascotas.map((m) => Number(m.weight_kg)).filter((p) => Number.isFinite(p) && p > 0);
  const promedio = pesos.length ? pesos.reduce((a, b) => a + b, 0) / pesos.length : null;
  const duenos = new Set(mascotas.map((m) => m.client_id)).size;

  const rangosDeEdad = [
    { etiqueta: 'Menos de 1 año', cabe: (e) => e < 1 },
    { etiqueta: '1 a 3 años', cabe: (e) => e >= 1 && e <= 3 },
    { etiqueta: '4 a 7 años', cabe: (e) => e >= 4 && e <= 7 },
    { etiqueta: '8 años o más', cabe: (e) => e >= 8 },
  ];
  const edades = mascotas.filter((m) => m.birth_date).map((m) => calcularEdadEnAnios(m.birth_date));
  const datosDeEdad = rangosDeEdad.map((r) => ({ etiqueta: r.etiqueta, valor: edades.filter(r.cabe).length }));

  pintarEstadisticas(contenedor,
    dibujarTarjetasDeResumen([
      { etiqueta: 'Mascotas', valor: formatearNumero(mascotas.length), nota: `de ${formatearNumero(todasLasMascotas.length)} registradas` },
      { etiqueta: 'Activas', valor: formatearNumero(activas), nota: `${Math.round((activas / mascotas.length) * 100)}% del total` },
      { etiqueta: 'Dueños', valor: formatearNumero(duenos), nota: 'clientes distintos' },
      { etiqueta: 'Peso promedio', valor: promedio == null ? '—' : `${formatearNumero(promedio, 1)} kg`, nota: pesos.length ? `${pesos.length} con peso` : 'sin pesos' },
    ]) +
    `<div class="graficos">` +
      dibujarBarras('Por especie', 'mascotas registradas', contarPor(mascotas, (m) => m.species)) +
      dibujarDona('Por sexo', '', contarPor(mascotas, (m) => m.sex)) +
      dibujarBarras('Por edad', `${edades.length} con fecha de nacimiento`, datosDeEdad, { maximo: 4 }) +
    `</div>`);
}

/* ---------------------------------------------------------------------
   Estadísticas de VETERINARIOS Y CITAS
   El listado está paginado en el servidor, así que las cifras salen de los
   reportes del backend (citas por veterinario y citas recientes).
   --------------------------------------------------------------------- */
let numeroDeUltimaCargaDeEstadisticasDeVeterinarios = 0;

async function cargarEstadisticasDeVeterinarios() {
  const numero = ++numeroDeUltimaCargaDeEstadisticasDeVeterinarios;
  const contenedor = 'veterinarios-estadisticas';
  pintarEstadisticas(contenedor, '<p class="grafico-vacio">Calculando estadísticas…</p>');

  try {
    const [porVeterinario, recientes] = await Promise.all([
      pedirALaApi('/api/reportes/veterinarios/citas-por-veterinario').then(exigirRespuestaCorrecta),
      pedirALaApi('/api/reportes/veterinarios/citas-recientes').then(exigirRespuestaCorrecta),
    ]);
    if (numero !== numeroDeUltimaCargaDeEstadisticasDeVeterinarios) return;

    const veterinarios = porVeterinario.data;
    const citas = recientes.data;
    const totalDeCitas = veterinarios.reduce((suma, v) => suma + (Number(v.total_appointments) || 0), 0);
    const conCitas = veterinarios.filter((v) => Number(v.total_appointments) > 0).length;
    const completadas = citas.filter((c) => c.status === 'Completada').length;

    pintarEstadisticas(contenedor,
      dibujarTarjetasDeResumen([
        { etiqueta: 'Veterinarios', valor: formatearNumero(veterinarios.length), nota: `${formatearNumero(conCitas)} con citas` },
        { etiqueta: 'Citas totales', valor: formatearNumero(totalDeCitas), nota: 'en todo el historial' },
        { etiqueta: 'Promedio por veterinario', valor: veterinarios.length ? formatearNumero(totalDeCitas / veterinarios.length, 1) : '—', nota: 'citas' },
        { etiqueta: 'Completadas recientes', valor: citas.length ? `${Math.round((completadas / citas.length) * 100)}%` : '—', nota: `de las últimas ${formatearNumero(citas.length)} citas` },
      ]) +
      `<div class="graficos">` +
        dibujarBarras('Citas por veterinario', 'los 6 con más citas',
          veterinarios.map((v) => ({ etiqueta: v.veterinarian, valor: Number(v.total_appointments) })), { maximo: 6 }) +
        dibujarDona('Estado de las citas', 'últimas 50 citas', contarPor(citas, (c) => c.status)) +
        dibujarBarras('Citas por especialidad', 'últimas 50 citas', contarPor(citas, (c) => c.specialty), { maximo: 6 }) +
      `</div>`);
  } catch (error) {
    if (numero !== numeroDeUltimaCargaDeEstadisticasDeVeterinarios) return;
    pintarEstadisticas(contenedor, `<p class="mensaje-de-error">No se pudieron calcular las estadísticas: ${escaparHtml(error.message)}</p>`);
  }
}

/* ---------------------------------------------------------------------
   Estadísticas de un REPORTE (genéricas: se adaptan a las columnas)
   --------------------------------------------------------------------- */
const COLUMNAS_QUE_NO_SON_MEDIDAS = /(^id|_id$|phone|telefono|documento|document)/i;
const PATRON_FECHA_ISO = /^\d{4}-\d{2}-\d{2}/;

function esValorNumerico(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor);
  return typeof valor === 'string' && /^-?\d+(\.\d+)?$/.test(valor.trim());
}

function analizarColumnasDelReporte(filas, columnas) {
  const medidas = [];
  const categorias = [];
  let columnaDeNombre = null;

  columnas.forEach((columna) => {
    const valores = filas.map((f) => f[columna]).filter((v) => v != null && v !== '');
    if (valores.length === 0) return;
    const esBooleana = valores.every((v) => typeof v === 'boolean');
    const esNumerica = !esBooleana && !COLUMNAS_QUE_NO_SON_MEDIDAS.test(columna) && valores.every(esValorNumerico);
    if (esNumerica) { medidas.push(columna); return; }

    const esFecha = valores.every((v) => typeof v === 'string' && PATRON_FECHA_ISO.test(v));
    if (esFecha || COLUMNAS_QUE_NO_SON_MEDIDAS.test(columna)) return;

    const distintos = new Set(valores.map(String)).size;
    if (!columnaDeNombre && !esBooleana) columnaDeNombre = columna;
    if (distintos >= 2 && distintos <= Math.max(8, Math.ceil(filas.length / 3)) && distintos < filas.length) {
      categorias.push({ columna, distintos });
    }
  });
  categorias.sort((a, b) => a.distintos - b.distintos);
  return { medidas, categorias: categorias.map((c) => c.columna), columnaDeNombre };
}

function etiquetaDelValor(valor) {
  return typeof valor === 'boolean' ? (valor ? 'Activo' : 'Inactivo') : String(valor);
}

function actualizarEstadisticasDelReporte(filas, columnas, totalSinFiltrar) {
  const contenedor = 'reporte-estadisticas';
  if (filas.length === 0) {
    pintarEstadisticas(contenedor, '<p class="grafico-vacio">No hay filas para calcular estadísticas.</p>');
    return;
  }
  const { medidas, categorias, columnaDeNombre } = analizarColumnasDelReporte(filas, columnas);
  const nombreDe = (columna) => ETIQUETAS_DE_COLUMNAS[columna] || columna;
  const tarjetas = [{
    etiqueta: 'Filas',
    valor: formatearNumero(filas.length),
    nota: filas.length !== totalSinFiltrar ? `filtradas de ${formatearNumero(totalSinFiltrar)}` : 'en este informe',
  }];
  const graficos = [];

  if (medidas.length > 0) {
    const principal = medidas[0];
    const numeros = filas.map((f) => Number(f[principal])).filter(Number.isFinite);
    const suma = numeros.reduce((a, b) => a + b, 0);
    const decimales = numeros.every(Number.isInteger) ? 0 : 1;
    const maximo = Math.max(...numeros);
    tarjetas.push(
      { etiqueta: `${nombreDe(principal)} · suma`, valor: formatearNumero(suma, decimales) },
      { etiqueta: 'Promedio', valor: formatearNumero(suma / numeros.length, 1), nota: nombreDe(principal) },
      { etiqueta: 'Máximo', valor: formatearNumero(maximo, decimales), nota: nombreDe(principal) },
    );
    const datos = filas.map((f, i) => ({
      etiqueta: columnaDeNombre ? String(f[columnaDeNombre]) : `Fila ${i + 1}`,
      valor: Number(f[principal]),
    }));
    graficos.push(dibujarBarras(nombreDe(principal), columnaDeNombre ? `por ${nombreDe(columnaDeNombre).toLowerCase()} · top 8` : 'top 8', datos, { decimales }));
    if (medidas[1]) {
      const segundaMedida = medidas[1];
      graficos.push(dibujarBarras(nombreDe(segundaMedida), columnaDeNombre ? `por ${nombreDe(columnaDeNombre).toLowerCase()} · top 8` : 'top 8',
        filas.map((f, i) => ({ etiqueta: columnaDeNombre ? String(f[columnaDeNombre]) : `Fila ${i + 1}`, valor: Number(f[segundaMedida]) })), { decimales: 1 }));
    }
  } else if (columnaDeNombre) {
    tarjetas.push({ etiqueta: nombreDe(columnaDeNombre), valor: formatearNumero(new Set(filas.map((f) => f[columnaDeNombre])).size), nota: 'valores distintos' });
  }

  categorias.slice(0, medidas.length > 0 ? 2 : 3).forEach((columna, i) => {
    const datos = contarPor(filas, (f) => (f[columna] == null ? null : etiquetaDelValor(f[columna])));
    graficos.push(i === 0 && datos.length <= 6
      ? dibujarDona(`Por ${nombreDe(columna).toLowerCase()}`, 'cantidad de filas', datos)
      : dibujarBarras(`Por ${nombreDe(columna).toLowerCase()}`, 'cantidad de filas', datos, { maximo: 6 }));
  });

  pintarEstadisticas(contenedor,
    dibujarTarjetasDeResumen(tarjetas) +
    (graficos.length
      ? `<div class="graficos">${graficos.join('')}</div>`
      : '<p class="grafico-vacio">Este informe no tiene columnas que se puedan graficar; revisa la tabla.</p>'));
}
