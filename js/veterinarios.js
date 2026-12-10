/* =====================================================================
   VetCare - Vista: Veterinarios y Citas
   Listado, búsqueda, paginación, activar/desactivar y diálogo de confirmación.
   ===================================================================== */

let vistaDeVeterinariosYaCargada = false;

/* ----- Desactivar y activar ----- */
async function cambiarEstadoDelVeterinario(identificador, nombreCompleto, debeActivarse) {
  const accionEnInfinitivo = debeActivarse ? 'activar' : 'desactivar';
  if (!(await pedirConfirmacion({ debeActivarse, nombreCompleto }))) return;

  try {
    const resultado = await pedirALaApi(
      debeActivarse ? `/api/veterinarios/${identificador}/activar` : `/api/veterinarios/${identificador}`,
      { metodo: debeActivarse ? 'PATCH' : 'DELETE' }
    );
    const contenidoJson = exigirRespuestaCorrecta(resultado);

    mostrarNotificacion(contenidoJson.mensaje || 'Estado actualizado correctamente');
    cargarVeterinarios(paginaActual);
  } catch (error) {
    mostrarNotificacion(`No se pudo ${accionEnInfinitivo}: ${error.message}`, 'error');
  }
}

/* ---------------------------------------------------------------------
   Vista 2: Listado de veterinarios y citas
   GET /api/veterinarios con paginación en el servidor.
   --------------------------------------------------------------------- */
let paginaActual = 1;
let totalDePaginas = 1;
let numeroDeUltimaPeticion = 0; // descarta respuestas viejas si el usuario sigue escribiendo

// Filtro por fecha de la cita (rango Desde / Hasta con atajos).
const filtroDeFechasDeVeterinarios = crearFiltroDeFechas({
  identificadorDelContenedor: 'veterinarios-fechas',
  etiqueta: 'Fecha de la cita',
  conAtajos: true,
  alCambiar: () => cargarVeterinarios(1),
});

function construirFilaDeVeterinario(veterinario) {
  const sinCita = veterinario.appointment_id == null;
  const claseDelEstadoDeLaCita =
    { Programada: 'activo', Completada: 'activo', Cancelada: 'inactivo' }[veterinario.appointment_status] || '';
  const estaActivo = Boolean(veterinario.is_active);
  const nombreCompleto = `${veterinario.first_name} ${veterinario.last_name}`;

  return `
    <tr>
      <td>
        <strong>${escaparHtml(nombreCompleto)}</strong><br>
        <span class="texto-tenue texto-pequeno">Tarj. ${escaparHtml(veterinario.professional_card)}</span><br>
        <span class="etiqueta-de-estado ${estaActivo ? 'activo' : 'inactivo'}">${estaActivo ? 'Activo' : 'Inactivo'}</span>
      </td>
      <td>${escaparHtml(veterinario.specialty)}</td>
      <td>${sinCita ? '<span class="texto-tenue">Sin citas</span>' : escaparHtml(formatearFechaDeLaCita(veterinario.scheduled_at))}</td>
      <td>${sinCita ? '—' : escaparHtml(veterinario.pet_name)}</td>
      <td>${sinCita ? '—' : `${escaparHtml(veterinario.client_first_name)} ${escaparHtml(veterinario.client_last_name)}<br><span class="texto-tenue texto-pequeno">${escaparHtml(veterinario.client_phone)}</span>`}</td>
      <td>${sinCita ? '—' : escaparHtml(veterinario.reason)}</td>
      <td>${sinCita ? '—' : `<span class="etiqueta-de-estado ${claseDelEstadoDeLaCita}">${escaparHtml(veterinario.appointment_status)}</span>`}</td>
      <td>
        <div class="celda-de-acciones">
          <button type="button" class="boton boton-pequeno boton-secundario"
                  data-accion="editar" data-identificador="${veterinario.id}"
                  title="Editar" aria-label="Editar a ${escaparHtml(nombreCompleto)}">✏️</button>
          <button type="button" class="boton boton-pequeno ${estaActivo ? 'boton-peligro' : 'boton-exito'}"
                  data-accion="${estaActivo ? 'desactivar' : 'activar'}"
                  data-identificador="${veterinario.id}"
                  data-nombre="${escaparHtml(nombreCompleto)}"
                  title="${estaActivo ? 'Desactivar' : 'Activar'}"
                  aria-label="${estaActivo ? 'Desactivar' : 'Activar'} a ${escaparHtml(nombreCompleto)}">${estaActivo ? '🗑️' : '✅ Activar'}</button>
        </div>
      </td>
    </tr>`;
}

// Pide al backend UNA página; la búsqueda, el estado y el límite se filtran en SQL (LIMIT/OFFSET).
async function cargarVeterinarios(pagina = 1) {
  const numeroDeEstaPeticion = ++numeroDeUltimaPeticion;
  const mensajeDeEstado = obtenerElementoPorId('veterinarios-mensaje-de-estado');
  const tabla = obtenerElementoPorId('veterinarios-tabla');
  const botonActualizar = obtenerElementoPorId('boton-actualizar-veterinarios');

  botonActualizar.disabled = true;
  mensajeDeEstado.hidden = false;
  mensajeDeEstado.className = 'texto-tenue';
  mensajeDeEstado.textContent = 'Cargando veterinarios… (si el backend estaba dormido puede tardar ~50 s)';

  const { desde, hasta } = filtroDeFechasDeVeterinarios.obtener();

  try {
    const parametros = new URLSearchParams({
      q: obtenerElementoPorId('veterinarios-buscar').value.trim(),
      campo: obtenerElementoPorId('veterinarios-campo').value,
      estado: obtenerElementoPorId('veterinarios-filtro-estado').value,
      desde,
      hasta,
      limite: obtenerElementoPorId('veterinarios-limite').value,
      pagina,
    });
    const resultado = await pedirALaApi('/api/veterinarios?' + parametros);
    if (numeroDeEstaPeticion !== numeroDeUltimaPeticion) return;
    const contenidoJson = exigirRespuestaCorrecta(resultado);

    vistaDeVeterinariosYaCargada = true;
    paginaActual = contenidoJson.pagina;
    totalDePaginas = contenidoJson.paginas;

    actualizarGraficosDeVeterinarios(parametros, numeroDeEstaPeticion);

    if (contenidoJson.total === 0) {
      tabla.hidden = true;
      obtenerElementoPorId('veterinarios-contador').hidden = true;
      obtenerElementoPorId('veterinarios-paginacion').hidden = true;
      mensajeDeEstado.textContent = parametros.get('q') || parametros.get('estado') || desde || hasta
        ? 'No hay resultados con esos filtros.'
        : 'No hay veterinarios ni citas registradas.';
      return;
    }

    obtenerElementoPorId('veterinarios-cuerpo').innerHTML = contenidoJson.data.map(construirFilaDeVeterinario).join('');
    mensajeDeEstado.hidden = true;
    tabla.hidden = false;

    const primeraFilaMostrada = (contenidoJson.pagina - 1) * contenidoJson.limite + 1;
    const ultimaFilaMostrada = primeraFilaMostrada + contenidoJson.data.length - 1;
    const contador = obtenerElementoPorId('veterinarios-contador');
    contador.hidden = false;
    contador.textContent = `Mostrando ${primeraFilaMostrada}–${ultimaFilaMostrada} de ${contenidoJson.total} filas`;

    obtenerElementoPorId('veterinarios-paginacion').hidden = contenidoJson.paginas <= 1;
    obtenerElementoPorId('veterinarios-informacion-de-pagina').textContent = `Página ${contenidoJson.pagina} de ${contenidoJson.paginas}`;
    obtenerElementoPorId('veterinarios-primera-pagina').disabled = obtenerElementoPorId('veterinarios-pagina-anterior').disabled = contenidoJson.pagina <= 1;
    obtenerElementoPorId('veterinarios-pagina-siguiente').disabled = obtenerElementoPorId('veterinarios-ultima-pagina').disabled = contenidoJson.pagina >= contenidoJson.paginas;
  } catch (error) {
    if (numeroDeEstaPeticion !== numeroDeUltimaPeticion) return;
    tabla.hidden = true;
    mensajeDeEstado.className = 'mensaje-de-error';
    mensajeDeEstado.textContent = `No se pudo cargar: ${error.message}. (¿URL correcta en js/config.js? ¿CORS? ¿backend encendido?)`;
  } finally {
    if (numeroDeEstaPeticion === numeroDeUltimaPeticion) botonActualizar.disabled = false;
  }
}

// Los porcentajes se calculan con TODAS las filas filtradas, no solo con la página visible.
async function actualizarGraficosDeVeterinarios(parametrosDeLaTabla, numeroDeEstaPeticion) {
  try {
    const parametros = new URLSearchParams(parametrosDeLaTabla);
    parametros.set('limite', 50);
    const filas = [];
    let pagina = 1;
    let paginas = 1;
    do {
      parametros.set('pagina', pagina);
      const contenido = exigirRespuestaCorrecta(await pedirALaApi('/api/veterinarios?' + parametros));
      if (numeroDeEstaPeticion !== numeroDeUltimaPeticion) return;
      filas.push(...contenido.data);
      paginas = contenido.paginas;
      pagina += 1;
    } while (pagina <= paginas);

    const veterinarios = [...new Map(filas.map((fila) => [fila.id, fila])).values()];
    const activos = veterinarios.filter((veterinario) => veterinario.is_active).length;
    const citas = filas.filter((fila) => fila.appointment_id != null);
    dibujarGraficos('veterinarios-graficos', [
      { titulo: 'Estado de los veterinarios', datos: [['Activos', activos], ['Inactivos', veterinarios.length - activos]], colores: ['#16a34a', '#ef4444'] },
      { titulo: 'Estado de las citas', datos: contarPor(citas, (cita) => cita.appointment_status) },
      { titulo: 'Veterinarios por especialidad', datos: contarPor(veterinarios, (veterinario) => veterinario.specialty) },
    ]);
  } catch (error) {
    if (numeroDeEstaPeticion === numeroDeUltimaPeticion) obtenerElementoPorId('veterinarios-graficos').hidden = true;
    console.error('No se pudieron calcular los gráficos:', error);
  }
}

/* ---------------------------------------------------------------------
   Eventos de la vista de veterinarios
   --------------------------------------------------------------------- */
obtenerElementoPorId('boton-actualizar-veterinarios').addEventListener('click', () => cargarVeterinarios(paginaActual));
obtenerElementoPorId('veterinarios-limite').addEventListener('change', () => cargarVeterinarios(1));

let temporizadorDeBusqueda;
const actualizarAyudaDeBusqueda = () => {
  obtenerElementoPorId('veterinarios-buscar').placeholder =
    obtenerElementoPorId('veterinarios-campo').value === 'cliente' ? 'Nombre del cliente…' : 'Nombre del veterinario…';
};
obtenerElementoPorId('veterinarios-buscar').addEventListener('input', () => {
  clearTimeout(temporizadorDeBusqueda);
  temporizadorDeBusqueda = setTimeout(() => cargarVeterinarios(1), 300);
});
obtenerElementoPorId('veterinarios-campo').addEventListener('change', () => {
  actualizarAyudaDeBusqueda();
  cargarVeterinarios(1);
});
obtenerElementoPorId('veterinarios-filtro-estado').addEventListener('change', () => cargarVeterinarios(1));
obtenerElementoPorId('veterinarios-limpiar').addEventListener('click', () => {
  clearTimeout(temporizadorDeBusqueda);
  obtenerElementoPorId('veterinarios-buscar').value = '';
  obtenerElementoPorId('veterinarios-campo').value = 'veterinario';
  obtenerElementoPorId('veterinarios-filtro-estado').value = '';
  filtroDeFechasDeVeterinarios.limpiar();
  actualizarAyudaDeBusqueda();
  cargarVeterinarios(1);
});

obtenerElementoPorId('veterinarios-primera-pagina').addEventListener('click', () => cargarVeterinarios(1));
obtenerElementoPorId('veterinarios-pagina-anterior').addEventListener('click', () => cargarVeterinarios(paginaActual - 1));
obtenerElementoPorId('veterinarios-pagina-siguiente').addEventListener('click', () => cargarVeterinarios(paginaActual + 1));
obtenerElementoPorId('veterinarios-ultima-pagina').addEventListener('click', () => cargarVeterinarios(totalDePaginas));

// Botones de cada fila de la tabla (editar, desactivar y activar).
obtenerElementoPorId('veterinarios-cuerpo').addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;

  const identificador = Number(boton.dataset.identificador);
  const accion = boton.dataset.accion;

  if (accion === 'editar') iniciarEdicionDelVeterinario(identificador);
  if (accion === 'desactivar') cambiarEstadoDelVeterinario(identificador, boton.dataset.nombre, false);
  if (accion === 'activar') cambiarEstadoDelVeterinario(identificador, boton.dataset.nombre, true);
});

/* ---------------------------------------------------------------------
   Diálogo de confirmación
   Usa <dialog>: Escape o "Cancelar" devuelven false, el botón de acción true.
   --------------------------------------------------------------------- */
function pedirConfirmacion({ debeActivarse, nombreCompleto }) {
  const dialogo = obtenerElementoPorId('dialogo-confirmacion');
  dialogo.className = `dialogo-confirmacion ${debeActivarse ? 'exito' : 'peligro'}`;
  obtenerElementoPorId('dialogo-icono').textContent = debeActivarse ? '✅' : '🗑️';
  obtenerElementoPorId('dialogo-titulo').textContent = `¿${debeActivarse ? 'Activar' : 'Desactivar'} a ${nombreCompleto}?`;
  obtenerElementoPorId('dialogo-texto').textContent = debeActivarse
    ? 'Volverá a figurar como veterinario activo.'
    : 'No se borra: conserva sus citas y vacunaciones. Solo deja de figurar como activo y podrás activarlo cuando quieras.';
  const botonConfirmar = obtenerElementoPorId('dialogo-confirmar');
  botonConfirmar.textContent = debeActivarse ? 'Sí, activar' : 'Sí, desactivar';
  botonConfirmar.className = `boton ${debeActivarse ? 'boton-exito' : 'boton-peligro'}`;

  return new Promise((resolver) => {
    dialogo.returnValue = '';
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'confirmar'), { once: true });
    dialogo.showModal();
  });
}
