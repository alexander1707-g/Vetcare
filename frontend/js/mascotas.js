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

// Filtro por fecha de nacimiento (rango Desde / Hasta).
const filtroDeFechasDeMascotas = crearFiltroDeFechas({
  identificadorDelContenedor: 'mascotas-fechas',
  etiqueta: 'Fecha de nacimiento',
  alCambiar: () => irAPaginaDeMascotas(1),
});

// Campos que tienen un mensaje de error propio debajo.
const camposDeLaMascota = ['name', 'sex', 'client_id', 'species', 'breed', 'birth_date', 'weight_kg', 'color'];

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
    todasLasMascotas = [...contenidoJson.data].sort((a, b) => b.id - a.id); // las nuevas arriba
    dibujarMascotas();
  } catch (error) {
    obtenerElementoPorId('mascotas-tabla').hidden = true;
    mensaje.className = 'mensaje-de-error';
    mensaje.textContent = `No se pudo cargar: ${error.message}. (¿URL correcta en js/config.js? ¿CORS? ¿backend encendido?)`;
  } finally {
    botonActualizar.disabled = false;
  }
}

<<<<<<< HEAD
// Aplica el filtro del calendario (fecha de nacimiento) sobre la lista completa.
function filtrarMascotas() {
  const { desde, hasta } = filtroDeFechasDeMascotas.obtener();
  if (!desde) return todasLasMascotas;
  // birth_date llega como AAAA-MM-DD, así que se compara como texto.
  return todasLasMascotas.filter((mascota) =>
    Boolean(mascota.birth_date) && mascota.birth_date >= desde && mascota.birth_date <= hasta);
}

// Sugerencias de tipo de animal y raza a partir de las mascotas ya registradas.
function actualizarSugerencias() {
  const tipo = obtenerElementoPorId('mascota-species').value.trim().toLowerCase();
  const opciones = (valores) => [...new Set(valores)].sort()
    .map((valor) => `<option value="${escaparHtml(valor)}"></option>`).join('');
  obtenerElementoPorId('lista-species').innerHTML = opciones(todasLasMascotas.map((m) => m.species));
  obtenerElementoPorId('lista-breed').innerHTML = opciones(
    todasLasMascotas.filter((m) => !tipo || m.species.toLowerCase() === tipo).map((m) => m.breed));
=======
// Aplica la búsqueda y el calendario (fecha de nacimiento) sobre la lista completa.
function filtrarMascotas() {
  const { desde, hasta } = filtroDeFechasDeMascotas.obtener();
  const texto = obtenerElementoPorId('mascotas-buscar').value.trim().toLowerCase();

  return todasLasMascotas.filter((mascota) => {
    const coincideConElTexto =
      mascota.name.toLowerCase().includes(texto) || mascota.client_name.toLowerCase().includes(texto);
    // birth_date llega como AAAA-MM-DD, así que se compara como texto.
    const coincideConLaFecha =
      !desde || (Boolean(mascota.birth_date) && mascota.birth_date >= desde && mascota.birth_date <= hasta);
    return coincideConElTexto && coincideConLaFecha;
  });
>>>>>>> f05d98a ( espero este si sea)
}

// Sugerencias de tipo de animal y raza a partir de las mascotas ya registradas.
function actualizarSugerencias() {
  const tipo = obtenerElementoPorId('mascota-species').value.trim().toLowerCase();
  const opciones = (valores) => [...new Set(valores)].sort()
    .map((valor) => `<option value="${escaparHtml(valor)}"></option>`).join('');
  obtenerElementoPorId('lista-species').innerHTML = opciones(todasLasMascotas.map((m) => m.species));
  obtenerElementoPorId('lista-breed').innerHTML = opciones(
    todasLasMascotas.filter((m) => !tipo || m.species.toLowerCase() === tipo).map((m) => m.breed));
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

  if (mascotasFiltradas.length === 0) {
    tabla.hidden = contador.hidden = paginacion.hidden = true;
    mensaje.hidden = false;
    mensaje.className = 'texto-tenue';
    mensaje.textContent = todasLasMascotas.length === 0
      ? 'No hay mascotas registradas.'
      : 'No hay mascotas nacidas en las fechas elegidas.';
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

// Bloquea (o libera) los campos de dueño, tipo de animal y raza.
function establecerCamposDeIdBloqueados(bloqueados) {
  ['client_id', 'species', 'breed'].forEach((nombre) => {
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
  actualizarSugerencias();

  obtenerElementoPorId('panel-formulario-mascota').classList.remove('editando');
  obtenerElementoPorId('mascota-formulario-titulo').textContent = '➕ Registrar nueva mascota';
  obtenerElementoPorId('mascota-formulario-ayuda').innerHTML = 'Los campos con <span class="requerido" aria-hidden="true">*</span> son obligatorios.';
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
  obtenerElementoPorId('mascota-client_id').value = mascota.client_id;
  obtenerElementoPorId('mascota-species').value = mascota.species;
  obtenerElementoPorId('mascota-breed').value = mascota.breed;
  obtenerElementoPorId('mascota-birth_date').value = mascota.birth_date || '';
  obtenerElementoPorId('mascota-weight_kg').value = mascota.weight_kg ?? '';
  obtenerElementoPorId('mascota-color').value = mascota.color || '';
  obtenerElementoPorId('mascota-is_active').checked = mascota.is_active;
  actualizarTextoDelInterruptor();
  establecerCamposDeIdBloqueados(true); // al editar no se pueden cambiar los IDs

  obtenerElementoPorId('panel-formulario-mascota').classList.add('editando');
  obtenerElementoPorId('mascota-formulario-titulo').textContent = `✏️ Editando a ${mascota.name}`;
  obtenerElementoPorId('mascota-formulario-ayuda').textContent = '';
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

  const client_id = Number(valorDe('client_id'));
  if (!Number.isInteger(client_id) || client_id < 1) errores.client_id = 'Escribe un ID de cliente válido (entero positivo).';

  const species = valorDe('species');
  if (!species) errores.species = 'Escribe el tipo de animal.';

  const breed = valorDe('breed');
  if (!breed) errores.breed = 'Escribe el nombre de la raza.';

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
    species,
    breed,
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

obtenerElementoPorId('mascota-species').addEventListener('input', actualizarSugerencias);
<<<<<<< HEAD
=======
obtenerElementoPorId('mascotas-buscar').addEventListener('input', () => irAPaginaDeMascotas(1));
>>>>>>> f05d98a ( espero este si sea)
obtenerElementoPorId('mascotas-limite').addEventListener('change', () => irAPaginaDeMascotas(1));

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
