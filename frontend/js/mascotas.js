/* =====================================================================
   VetCare - Vista: Mascotas (CRUD)
   C = Crear (POST), R = Leer (GET), U = Actualizar (PUT), D = Eliminar (DELETE)
   Todas las peticiones van a /api/mascotas.
   ===================================================================== */

/* ---------------------------------------------------------------------
   Estado de la vista (lo que la pantalla "recuerda")
   --------------------------------------------------------------------- */
let todasLasMascotas = [];          // lista completa que devuelve el backend
let paginaDeMascotas = 1;           // página que se está mostrando
let idDeLaMascotaEnEdicion = null;  // null = el formulario está creando; un número = está editando

const formularioDeMascota = obtenerElementoPorId('formulario-mascota');
const panelDelFormularioDeMascota = crearPanelDesplegable({ identificadorDelPanel: 'panel-formulario-mascota' });
const botonNuevaMascota = obtenerElementoPorId('boton-nueva-mascota');

// Pestaña plegable de estadísticas (se recuerda si quedó abierta o cerrada).
crearPestanaDeEstadisticas({
  identificadorDelBoton: 'mascotas-pestana-estadisticas',
  identificadorDelPanel: 'mascotas-panel-estadisticas',
  clave: 'mascotas',
});

// Filtro por fecha de nacimiento (rango Desde / Hasta).
const filtroDeFechasDeMascotas = crearFiltroDeFechas({
  identificadorDelContenedor: 'mascotas-fechas',
  identificadorDesde: 'mascotas-fecha-desde',
  identificadorHasta: 'mascotas-fecha-hasta',
  identificadorBorrar: 'mascotas-fechas-borrar',
  alCambiar: () => irAPaginaDeMascotas(1),
});

// Endpoint del backend con TODAS las razas: responde { ok: true, data: [{ id, name, species }] }.
// Si falla (o si es null), la lista se arma con las razas de las mascotas ya registradas.
const RUTA_DE_RAZAS = '/api/razas';
let razasDisponibles = []; // [{ id, name, species }]

// Campos que tienen un mensaje de error propio debajo.
const camposDeLaMascota = ['name', 'sex', 'client_id', 'breed_id', 'birth_date', 'weight_kg', 'color'];

/* ---------------------------------------------------------------------
   Clientes: el formulario muestra "Nombre — Cliente #ID" (no solo el número).
   La lista se arma con los dueños de las mascotas ya registradas; si el cliente
   todavía no tiene mascotas, se puede escribir su ID numérico directamente.
   --------------------------------------------------------------------- */
let clientesDisponibles = []; // [{ id, name }]

const etiquetaDeCliente = (id, nombre) => (nombre ? `${nombre} — Cliente #${id}` : `Cliente #${id}`);

function dibujarOpcionesDeCliente() {
  const porId = new Map();
  todasLasMascotas.forEach((m) => {
    if (m.client_id != null && !porId.has(m.client_id)) porId.set(m.client_id, { id: m.client_id, name: m.client_name || '' });
  });
  clientesDisponibles = [...porId.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  obtenerElementoPorId('mascota-clientes-lista').innerHTML = clientesDisponibles
    .map((c) => `<option value="${escaparHtml(etiquetaDeCliente(c.id, c.name))}"></option>`)
    .join('');
}

// Acepta lo que elige de la lista, un ID escrito ("3", "#3") o el nombre exacto de un cliente.
function obtenerIdDeClienteEscrito(texto) {
  const limpio = texto.trim();
  if (/^#?\d+$/.test(limpio)) return Number(limpio.replace('#', ''));
  const conNumeral = limpio.match(/#(\d+)\s*$/);
  if (conNumeral) return Number(conNumeral[1]);
  const coincidencias = clientesDisponibles.filter((c) => c.name.trim().toLowerCase() === limpio.toLowerCase());
  return coincidencias.length === 1 ? coincidencias[0].id : NaN;
}

/* ---------------------------------------------------------------------
   R - LEER: pedir la lista al backend y dibujarla
   --------------------------------------------------------------------- */
async function cargarMascotas() {
  const mensaje = obtenerElementoPorId('mascotas-mensaje-de-estado');
  const botonActualizar = obtenerElementoPorId('boton-actualizar-mascotas');

  botonActualizar.disabled = true;
  mensaje.hidden = false;
  mensaje.className = 'texto-tenue';
  mensaje.textContent = 'Cargando mascotas… (si el backend estaba dormido puede tardar ~50 s)';

  try {
    const contenidoJson = exigirRespuestaCorrecta(await pedirALaApi('/api/mascotas'));
    todasLasMascotas = [...contenidoJson.data].sort((a, b) => b.id - a.id); // las nuevas van primero
    await cargarRazas();
    dibujarOpcionesDeCliente();
    dibujarMascotas();
  } catch (error) {
    obtenerElementoPorId('mascotas-tabla').hidden = true;
    mensaje.className = 'mensaje-de-error';
    mensaje.textContent = `No se pudo cargar: ${error.message}. (¿URL correcta en js/config.js? ¿CORS? ¿backend encendido?)`;
  } finally {
    botonActualizar.disabled = false;
  }
}

/* ---------------------------------------------------------------------
   Razas: el formulario muestra el nombre de la raza (no su ID numérico)
   --------------------------------------------------------------------- */
async function cargarRazas() {
  const porId = new Map();
  if (RUTA_DE_RAZAS) {
    try {
      exigirRespuestaCorrecta(await pedirALaApi(RUTA_DE_RAZAS)).data
        .forEach((raza) => porId.set(raza.id, { id: raza.id, name: raza.name, species: raza.species || '' }));
    } catch { /* si falla, se usan las razas de las mascotas */ }
  }
  todasLasMascotas.forEach((m) => {
    if (m.breed_id != null && !porId.has(m.breed_id)) porId.set(m.breed_id, { id: m.breed_id, name: m.breed, species: m.species || '' });
  });
  razasDisponibles = [...porId.values()];
  dibujarOpcionesDeRaza();
}

// Llena el selector agrupando por especie y conserva la raza elegida.
function dibujarOpcionesDeRaza() {
  const selector = obtenerElementoPorId('mascota-breed_id');
  const seleccionada = selector.value;
  const porEspecie = new Map();
  razasDisponibles.forEach((raza) => {
    const clave = raza.species || 'Otras';
    if (!porEspecie.has(clave)) porEspecie.set(clave, []);
    porEspecie.get(clave).push(raza);
  });
  selector.innerHTML = '<option value="">Selecciona…</option>' +
    [...porEspecie.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'es'))
      .map(([especie, razas]) =>
        `<optgroup label="${escaparHtml(especie)}">` +
        razas.sort((a, b) => a.name.localeCompare(b.name, 'es'))
          .map((raza) => `<option value="${raza.id}">${escaparHtml(raza.name)}</option>`).join('') +
        '</optgroup>')
      .join('');
  selector.value = seleccionada;
}

// Aplica la búsqueda y el filtro de estado sobre la lista completa.
function filtrarMascotas() {
  const texto = obtenerElementoPorId('mascotas-buscar').value.trim().toLowerCase();
  const estado = obtenerElementoPorId('mascotas-filtro-estado').value;
  const { desde, hasta } = filtroDeFechasDeMascotas.obtener();

  return todasLasMascotas.filter((mascota) => {
    const coincideConElTexto =
      texto === '' ||
      mascota.name.toLowerCase().includes(texto) ||
      mascota.client_name.toLowerCase().includes(texto);
    const coincideConElEstado = estado === '' || (estado === 'activas') === mascota.is_active;
    // birth_date llega como AAAA-MM-DD, así que se compara como texto.
    const coincideConLaFecha =
      (!desde && !hasta) ||
      (Boolean(mascota.birth_date) &&
        (!desde || mascota.birth_date >= desde) &&
        (!hasta || mascota.birth_date <= hasta));
    return coincideConElTexto && coincideConElEstado && coincideConLaFecha;
  });
}

// "2021-03-15" -> "15/03/2021" (se parte el texto para evitar problemas de zona horaria).
function formatearFechaDeNacimiento(fecha) {
  if (!fecha) return '—';
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

function construirFilaDeMascota(mascota) {
  return `
    <tr>
      <td>${mascota.id}</td>
      <td>
        <strong>${escaparHtml(mascota.name)}</strong><br>
        <span class="texto-tenue texto-pequeno">${escaparHtml(mascota.color || 'Sin color')}</span>
      </td>
      <td>${escaparHtml(mascota.species)}<br><span class="texto-tenue texto-pequeno">${escaparHtml(mascota.breed)}</span></td>
      <td>${escaparHtml(mascota.sex)}</td>
      <td>${formatearFechaDeNacimiento(mascota.birth_date)}</td>
      <td>${mascota.weight_kg == null ? '—' : mascota.weight_kg + ' kg'}</td>
      <td>${escaparHtml(mascota.client_name)}<br><span class="texto-tenue texto-pequeno">Cliente #${mascota.client_id}</span></td>
      <td><span class="etiqueta-de-estado ${mascota.is_active ? 'activo' : 'inactivo'}">${mascota.is_active ? 'Activa' : 'Inactiva'}</span></td>
      <td>
        <div class="celda-de-acciones">
          <button type="button" class="boton boton-pequeno boton-secundario"
                  data-accion="editar" data-identificador="${mascota.id}"
                  title="Editar" aria-label="Editar a ${escaparHtml(mascota.name)}">✏️</button>
          <button type="button" class="boton boton-pequeno boton-peligro"
                  data-accion="eliminar" data-identificador="${mascota.id}"
                  title="Eliminar" aria-label="Eliminar a ${escaparHtml(mascota.name)}">🗑️</button>
        </div>
      </td>
    </tr>`;
}

// Dibuja solo la página actual (el backend entrega todas las mascotas juntas).
function dibujarMascotas() {
  const mensaje = obtenerElementoPorId('mascotas-mensaje-de-estado');
  const tabla = obtenerElementoPorId('mascotas-tabla');
  const contador = obtenerElementoPorId('mascotas-contador');
  const paginacion = obtenerElementoPorId('mascotas-paginacion');

  const mascotasFiltradas = filtrarMascotas();
  actualizarEstadisticasDeMascotas(mascotasFiltradas);

  if (mascotasFiltradas.length === 0) {
    tabla.hidden = contador.hidden = paginacion.hidden = true;
    mensaje.hidden = false;
    mensaje.className = 'texto-tenue';
    mensaje.textContent = todasLasMascotas.length === 0
      ? 'No hay mascotas registradas.'
      : 'Ninguna mascota coincide con la búsqueda.';
    return;
  }

  const filasPorPagina = Number(obtenerElementoPorId('mascotas-limite').value);
  const totalDePaginas = Math.ceil(mascotasFiltradas.length / filasPorPagina);
  paginaDeMascotas = Math.min(Math.max(paginaDeMascotas, 1), totalDePaginas);

  const inicio = (paginaDeMascotas - 1) * filasPorPagina;
  const mascotasDeLaPagina = mascotasFiltradas.slice(inicio, inicio + filasPorPagina);

  obtenerElementoPorId('mascotas-cuerpo').innerHTML = mascotasDeLaPagina.map(construirFilaDeMascota).join('');
  mensaje.hidden = true;
  tabla.hidden = false;

  contador.hidden = false;
  contador.textContent = `Mostrando ${inicio + 1}–${inicio + mascotasDeLaPagina.length} de ${mascotasFiltradas.length} mascotas`;

  paginacion.hidden = totalDePaginas <= 1;
  obtenerElementoPorId('mascotas-informacion-de-pagina').textContent = `Página ${paginaDeMascotas} de ${totalDePaginas}`;
  obtenerElementoPorId('mascotas-primera-pagina').disabled = obtenerElementoPorId('mascotas-pagina-anterior').disabled = paginaDeMascotas <= 1;
  obtenerElementoPorId('mascotas-pagina-siguiente').disabled = obtenerElementoPorId('mascotas-ultima-pagina').disabled = paginaDeMascotas >= totalDePaginas;
}

function irAPaginaDeMascotas(pagina) {
  paginaDeMascotas = pagina;
  dibujarMascotas();
}

// Quita la búsqueda y los filtros y vuelve a la página 1, para que una mascota recién
// creada siempre se vea en la primera fila (un filtro o la página 3 la esconderían).
function prepararVistaParaVerLoNuevo() {
  obtenerElementoPorId('mascotas-buscar').value = '';
  obtenerElementoPorId('mascotas-filtro-estado').value = '';
  filtroDeFechasDeMascotas.limpiar();
  paginaDeMascotas = 1;
}

/* ---------------------------------------------------------------------
   Formulario: abrir, cerrar y limpiar
   --------------------------------------------------------------------- */
function limpiarErroresDeMascota() {
  camposDeLaMascota.forEach((nombre) => {
    obtenerElementoPorId(`mascota-${nombre}-error`).textContent = '';
    obtenerElementoPorId(`mascota-${nombre}-contenedor`).classList.remove('con-error');
  });
  obtenerElementoPorId('mascota-errores-del-servidor').textContent = '';
}

function actualizarTextoDelInterruptor() {
  obtenerElementoPorId('mascota-is_active-texto').textContent =
    obtenerElementoPorId('mascota-is_active').checked ? 'Mascota activa' : 'Mascota inactiva';
}

function abrirFormularioDeMascota() {
  panelDelFormularioDeMascota.abrir();
  botonNuevaMascota.setAttribute('aria-expanded', 'true');
  obtenerElementoPorId('mascota-name').focus();
}

function cerrarFormularioDeMascota() {
  panelDelFormularioDeMascota.cerrar();
  botonNuevaMascota.setAttribute('aria-expanded', 'false');
  idDeLaMascotaEnEdicion = null;
}

// Bloquea (o libera) los campos de ID del dueño y de la raza.
function establecerCamposDeIdBloqueados(bloqueados) {
  ['client_id', 'breed_id'].forEach((nombre) => {
    const campo = obtenerElementoPorId(`mascota-${nombre}`);
    campo.disabled = bloqueados;
    campo.title = bloqueados ? 'Este dato no se puede modificar al editar' : '';
  });
}

// Prepara el formulario vacío para CREAR una mascota.
function iniciarCreacionDeMascota() {
  idDeLaMascotaEnEdicion = null;
  formularioDeMascota.reset();
  limpiarErroresDeMascota();
  actualizarTextoDelInterruptor();
  obtenerElementoPorId('mascota-birth_date').max = obtenerFechaActualComoTexto(); // no permite fechas futuras
  establecerCamposDeIdBloqueados(false);

  obtenerElementoPorId('panel-formulario-mascota').classList.remove('editando');
  obtenerElementoPorId('mascota-formulario-titulo').textContent = '➕ Registrar nueva mascota';
  obtenerElementoPorId('boton-guardar-mascota').textContent = 'Guardar mascota';
  abrirFormularioDeMascota();
}

// Prepara el formulario con los datos de una mascota para EDITARLA.
function iniciarEdicionDeMascota(identificador) {
  const mascota = todasLasMascotas.find((fila) => fila.id === identificador);
  if (!mascota) return;

  iniciarCreacionDeMascota(); // parte del formulario limpio y luego lo rellena
  idDeLaMascotaEnEdicion = mascota.id;

  obtenerElementoPorId('mascota-name').value = mascota.name;
  obtenerElementoPorId('mascota-sex').value = mascota.sex;
  obtenerElementoPorId('mascota-client_id').value = etiquetaDeCliente(mascota.client_id, mascota.client_name);
  obtenerElementoPorId('mascota-breed_id').value = mascota.breed_id;
  obtenerElementoPorId('mascota-birth_date').value = mascota.birth_date || '';
  obtenerElementoPorId('mascota-weight_kg').value = mascota.weight_kg ?? '';
  obtenerElementoPorId('mascota-color').value = mascota.color || '';
  obtenerElementoPorId('mascota-is_active').checked = mascota.is_active;
  actualizarTextoDelInterruptor();
  establecerCamposDeIdBloqueados(true); // al editar no se pueden cambiar los IDs

  obtenerElementoPorId('panel-formulario-mascota').classList.add('editando');
  obtenerElementoPorId('mascota-formulario-titulo').textContent = `✏️ Editando a ${mascota.name}`;
  obtenerElementoPorId('boton-guardar-mascota').textContent = 'Guardar cambios';
  obtenerElementoPorId('panel-formulario-mascota').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------------------------------------------------------------------
   Validación en el navegador (las mismas reglas que valida el backend)
   Devuelve { errores, datos }: errores = { campo: mensaje }, datos = lo que se envía.
   --------------------------------------------------------------------- */
function leerYValidarMascota() {
  const errores = {};
  const valorDe = (nombre) => obtenerElementoPorId(`mascota-${nombre}`).value.trim();

  const name = valorDe('name');
  if (!name) errores.name = 'El nombre es obligatorio.';
  else if (name.length > 60) errores.name = 'Máximo 60 caracteres.';

  const sex = valorDe('sex');
  if (!sex) errores.sex = 'Selecciona el sexo.';

  const client_id = obtenerIdDeClienteEscrito(valorDe('client_id'));
  if (!Number.isInteger(client_id) || client_id < 1) errores.client_id = 'Elige un cliente de la lista o escribe su ID (entero positivo).';

  const breed_id = Number(valorDe('breed_id'));
  if (!Number.isInteger(breed_id) || breed_id < 1) errores.breed_id = 'Selecciona la raza.';

  const birth_date = valorDe('birth_date');
  if (birth_date && birth_date > obtenerFechaActualComoTexto()) errores.birth_date = 'La fecha no puede ser futura.';
  if (birth_date && birth_date < '1900-01-01') errores.birth_date = 'La fecha no puede ser anterior a 1900.';

  let weight_kg = null;
  if (valorDe('weight_kg') !== '') {
    weight_kg = Number(valorDe('weight_kg'));
    if (!Number.isFinite(weight_kg) || weight_kg < 0.01 || weight_kg > 999.99) errores.weight_kg = 'El peso debe estar entre 0.01 y 999.99 kg.';
  }

  const color = valorDe('color');
  if (color.length > 40) errores.color = 'Máximo 40 caracteres.';

  const datos = {
    name,
    sex,
    client_id,
    breed_id,
    birth_date: birth_date || null,
    weight_kg,
    color: color || null,
    is_active: obtenerElementoPorId('mascota-is_active').checked,
  };
  return { errores, datos };
}

/* ---------------------------------------------------------------------
   C - CREAR y U - ACTUALIZAR: ambos usan el mismo formulario
   --------------------------------------------------------------------- */
async function guardarMascota(evento) {
  evento.preventDefault();
  limpiarErroresDeMascota();

  const { errores, datos } = leerYValidarMascota();
  if (Object.keys(errores).length > 0) {
    Object.entries(errores).forEach(([nombre, mensaje]) => {
      obtenerElementoPorId(`mascota-${nombre}-error`).textContent = mensaje;
      obtenerElementoPorId(`mascota-${nombre}-contenedor`).classList.add('con-error');
    });
    return;
  }

  const estaEditando = idDeLaMascotaEnEdicion !== null;
  const ruta = estaEditando ? `/api/mascotas/${idDeLaMascotaEnEdicion}` : '/api/mascotas';
  const botonGuardar = obtenerElementoPorId('boton-guardar-mascota');
  botonGuardar.disabled = true;

  try {
    exigirRespuestaCorrecta(await pedirALaApi(ruta, { metodo: estaEditando ? 'PUT' : 'POST', cuerpo: datos }));
    mostrarNotificacion(estaEditando ? 'Mascota actualizada correctamente' : 'Mascota creada correctamente');
    cerrarFormularioDeMascota();
    if (!estaEditando) prepararVistaParaVerLoNuevo();
    await cargarMascotas();
  } catch (error) {
    // El backend puede devolver una lista de errores (ej. "El cliente con id 99 no existe").
    const detalle = Array.isArray(error.erroresPorCampo) ? error.erroresPorCampo.join(' · ') : error.message;
    obtenerElementoPorId('mascota-errores-del-servidor').textContent = detalle;
    mostrarNotificacion(`No se pudo guardar: ${error.message}`, 'error');
  } finally {
    botonGuardar.disabled = false;
  }
}

/* ---------------------------------------------------------------------
   D - ELIMINAR: pide confirmación y llama a DELETE
   --------------------------------------------------------------------- */
// Reutiliza el <dialog> de index.html. Devuelve true si la persona confirma.
function pedirConfirmacionParaEliminarMascota(nombre) {
  const dialogo = obtenerElementoPorId('dialogo-confirmacion');
  dialogo.className = 'dialogo-confirmacion peligro';
  obtenerElementoPorId('dialogo-icono').textContent = '🗑️';
  obtenerElementoPorId('dialogo-titulo').textContent = `¿Eliminar a ${nombre}?`;
  obtenerElementoPorId('dialogo-texto').textContent =
    'Se borrará de forma definitiva. Si tiene citas o vacunaciones no se podrá eliminar; en ese caso puedes marcarla como inactiva.';
  const botonConfirmar = obtenerElementoPorId('dialogo-confirmar');
  botonConfirmar.textContent = 'Sí, eliminar';
  botonConfirmar.className = 'boton boton-peligro';

  return new Promise((resolver) => {
    dialogo.returnValue = '';
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'confirmar'), { once: true });
    dialogo.showModal();
  });
}

async function eliminarMascota(identificador) {
  const mascota = todasLasMascotas.find((fila) => fila.id === identificador);
  if (!mascota) return;
  if (!(await pedirConfirmacionParaEliminarMascota(mascota.name))) return;

  try {
    const contenidoJson = exigirRespuestaCorrecta(await pedirALaApi(`/api/mascotas/${identificador}`, { metodo: 'DELETE' }));
    mostrarNotificacion(contenidoJson.mensaje || 'Mascota eliminada');
    if (idDeLaMascotaEnEdicion === identificador) cerrarFormularioDeMascota();
    await cargarMascotas();
  } catch (error) {
    mostrarNotificacion(`No se pudo eliminar: ${error.message}`, 'error');
  }
}

/* ---------------------------------------------------------------------
   Eventos de la vista
   --------------------------------------------------------------------- */
// "Nueva mascota": abre el formulario vacío, o lo cierra si ya estaba abierto creando.
botonNuevaMascota.addEventListener('click', () => {
  if (panelDelFormularioDeMascota.estaAbierto() && idDeLaMascotaEnEdicion === null) cerrarFormularioDeMascota();
  else iniciarCreacionDeMascota();
});

obtenerElementoPorId('boton-cancelar-mascota').addEventListener('click', cerrarFormularioDeMascota);
formularioDeMascota.addEventListener('submit', guardarMascota);
obtenerElementoPorId('mascota-is_active').addEventListener('change', actualizarTextoDelInterruptor);

// Al escribir en un campo se borra su mensaje de error.
formularioDeMascota.addEventListener('input', (evento) => {
  const contenedor = evento.target.closest('.campo-formulario');
  if (!contenedor) return;
  contenedor.classList.remove('con-error');
  const elementoDelError = contenedor.querySelector('.campo-error');
  if (elementoDelError) elementoDelError.textContent = '';
});

obtenerElementoPorId('boton-actualizar-mascotas').addEventListener('click', cargarMascotas);

// Buscar, filtrar y cambiar filas por página: solo se vuelve a dibujar (no se pide nada al servidor).
obtenerElementoPorId('mascotas-buscar').addEventListener('input', () => irAPaginaDeMascotas(1));
obtenerElementoPorId('mascotas-filtro-estado').addEventListener('change', () => irAPaginaDeMascotas(1));
obtenerElementoPorId('mascotas-limite').addEventListener('change', () => irAPaginaDeMascotas(1));

obtenerElementoPorId('mascotas-limpiar').addEventListener('click', () => {
  obtenerElementoPorId('mascotas-buscar').value = '';
  obtenerElementoPorId('mascotas-filtro-estado').value = '';
  filtroDeFechasDeMascotas.limpiar();
  obtenerElementoPorId('mascotas-limite').value = '10';
  irAPaginaDeMascotas(1);
});

obtenerElementoPorId('mascotas-primera-pagina').addEventListener('click', () => irAPaginaDeMascotas(1));
obtenerElementoPorId('mascotas-pagina-anterior').addEventListener('click', () => irAPaginaDeMascotas(paginaDeMascotas - 1));
obtenerElementoPorId('mascotas-pagina-siguiente').addEventListener('click', () => irAPaginaDeMascotas(paginaDeMascotas + 1));
obtenerElementoPorId('mascotas-ultima-pagina').addEventListener('click', () => irAPaginaDeMascotas(Infinity));

// Botones de cada fila de la tabla (editar y eliminar).
obtenerElementoPorId('mascotas-cuerpo').addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;

  const identificador = Number(boton.dataset.identificador);
  if (boton.dataset.accion === 'editar') iniciarEdicionDeMascota(identificador);
  if (boton.dataset.accion === 'eliminar') eliminarMascota(identificador);
});
