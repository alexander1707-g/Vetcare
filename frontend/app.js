/* =====================================================================
   VetCare - Lógica del frontend
   Secciones:
     1. Utilidades generales
     2. Navegación entre vistas
     3. Comunicación con la API
     4. Vista 1: Diagnóstico y Conexión
     5. Notificaciones
     6. Paneles desplegables
     7. Desplegable de especialidades
     8. Formularios de veterinarios (crear y editar)
     9. Vista 2: Listado de veterinarios y citas
    10. Eventos de la vista de veterinarios
    11. Diálogo de confirmación (activar y desactivar)
    12. Vista 3: Reportes
   ===================================================================== */

/* ---------------------------------------------------------------------
   1. Utilidades generales
   --------------------------------------------------------------------- */
const URL_BASE_DE_LA_API = (window.API_URL || '').replace(/\/$/, '');
const obtenerElementoPorId = (identificador) => document.getElementById(identificador);
obtenerElementoPorId('url-de-la-api').textContent = URL_BASE_DE_LA_API;

// Convierte texto en HTML seguro para evitar inyección de código.
const escaparHtml = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (caracter) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[caracter]));

const formatearFechaDeLaCita = (fecha) =>
  fecha ? new Date(fecha).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/* ---------------------------------------------------------------------
   2. Navegación entre vistas
   --------------------------------------------------------------------- */
let vistaDeVeterinariosYaCargada = false;

function mostrarVista(nombreDeLaVista) {
  document.querySelectorAll('.vista').forEach((vista) => {
    vista.hidden = vista.id !== 'vista-' + nombreDeLaVista;
  });
  document.querySelectorAll('.elemento-navegacion').forEach((boton) => {
    boton.classList.toggle('activo', boton.dataset.vista === nombreDeLaVista);
  });
  if (nombreDeLaVista === 'veterinarios' && !vistaDeVeterinariosYaCargada) {
    cargarVeterinarios();
  }
}

document.querySelectorAll('.elemento-navegacion').forEach((boton) =>
  boton.addEventListener('click', () => mostrarVista(boton.dataset.vista))
);

/* ---------------------------------------------------------------------
   3. Comunicación con la API
   Margen de 70 s para el arranque en frío del plan gratuito de Render.
   --------------------------------------------------------------------- */
async function pedirALaApi(ruta, { metodo = 'GET', cuerpo } = {}) {
  const controladorDeCancelacion = new AbortController();
  const temporizadorDeCancelacion = setTimeout(() => controladorDeCancelacion.abort(), 70_000);

  const opciones = { method: metodo, signal: controladorDeCancelacion.signal };
  if (cuerpo !== undefined) {
    opciones.headers = { 'Content-Type': 'application/json' };
    opciones.body = JSON.stringify(cuerpo);
  }

  try {
    const respuesta = await fetch(URL_BASE_DE_LA_API + ruta, opciones);
    const contenidoJson = await respuesta.json();
    return { respuesta, contenidoJson };
  } finally {
    clearTimeout(temporizadorDeCancelacion);
  }
}

// Lanza un error legible cuando la API responde con fallo.
function exigirRespuestaCorrecta({ respuesta, contenidoJson }) {
  if (!respuesta.ok || !contenidoJson.ok) {
    const error = new Error(contenidoJson.error || `HTTP ${respuesta.status}`);
    error.erroresPorCampo = contenidoJson.errores || null;
    throw error;
  }
  return contenidoJson;
}

/* ---------------------------------------------------------------------
   4. Vista 1: Diagnóstico y Conexión
   --------------------------------------------------------------------- */
function marcarResultadoDeDiagnostico(nombre, estado, texto) {
  const insignia = obtenerElementoPorId('insignia-' + nombre);
  insignia.textContent = estado === 'ok' ? 'OK' : estado === 'error' ? 'ERROR' : '…';
  insignia.className = 'insignia ' + (estado === 'cargando' ? '' : estado);
  obtenerElementoPorId('resultado-' + nombre).textContent = texto;
}

async function probarEndpointDeDiagnostico(nombre, ruta) {
  marcarResultadoDeDiagnostico(nombre, 'cargando', 'Cargando…');
  try {
    const { respuesta, contenidoJson } = await pedirALaApi(ruta);
    const fueCorrecto = respuesta.ok && contenidoJson.ok;
    marcarResultadoDeDiagnostico(nombre, fueCorrecto ? 'ok' : 'error', JSON.stringify(contenidoJson, null, 2));
  } catch (error) {
    marcarResultadoDeDiagnostico(
      nombre,
      'error',
      `No se pudo conectar: ${error.message}\n(¿URL correcta en config.js? ¿CORS? ¿backend encendido?)`
    );
  }
}

obtenerElementoPorId('boton-probar-todo').addEventListener('click', async () => {
  const botonProbarTodo = obtenerElementoPorId('boton-probar-todo');
  botonProbarTodo.disabled = true;
  await probarEndpointDeDiagnostico('backend', '/');
  await probarEndpointDeDiagnostico('base-de-datos', '/api/health');
  await probarEndpointDeDiagnostico('tablas', '/api/tablas');
  await probarEndpointDeDiagnostico('mascotas', '/api/mascotas');
  botonProbarTodo.disabled = false;
});

/* ---------------------------------------------------------------------
   5. Notificaciones (mensajes de éxito y de error)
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
   6. Paneles desplegables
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
   7. Desplegable de especialidades
   Un botón muestra la especialidad elegida; al pulsarlo se despliega la
   lista con cada una de las especialidades que devuelve el backend.
   --------------------------------------------------------------------- */
let especialidadesDisponibles = [];
let promesaDeCargaDeEspecialidades = null;
const desplegablesDeEspecialidadesCreados = [];

// Pide las especialidades al backend (una sola petición a la vez).
function cargarEspecialidades() {
  if (promesaDeCargaDeEspecialidades) return promesaDeCargaDeEspecialidades;

  promesaDeCargaDeEspecialidades = pedirALaApi('/api/veterinarios/especialidades')
    .then((resultado) => exigirRespuestaCorrecta(resultado))
    .then((contenidoJson) => {
      especialidadesDisponibles = contenidoJson.data;
    })
    .finally(() => {
      promesaDeCargaDeEspecialidades = null;
    });

  return promesaDeCargaDeEspecialidades;
}

function crearDesplegableDeEspecialidades(prefijoDelFormulario) {
  const contenedor = obtenerElementoPorId(`${prefijoDelFormulario}-desplegable-especialidades`);
  const botonAlternar = contenedor.querySelector('.desplegable-boton');
  const textoSeleccionado = contenedor.querySelector('.desplegable-texto');
  const envoltorioDeLaLista = contenedor.querySelector('.desplegable-lista-envoltorio');
  const listaDeOpciones = contenedor.querySelector('.desplegable-lista');
  const campoOculto = obtenerElementoPorId(`${prefijoDelFormulario}-specialty_id`);

  let nombreDeRespaldo = ''; // se usa si la lista aún no terminó de cargar

  const estaAbierto = () => envoltorioDeLaLista.classList.contains('abierto');

  function actualizarTextoSeleccionado() {
    const identificadorSeleccionado = Number(campoOculto.value) || null;
    const especialidad = especialidadesDisponibles.find((elemento) => elemento.id === identificadorSeleccionado);
    const nombre = especialidad ? especialidad.name : identificadorSeleccionado ? nombreDeRespaldo : '';

    textoSeleccionado.textContent = nombre || 'Selecciona una especialidad';
    textoSeleccionado.classList.toggle('sin-seleccion', !nombre);
  }

  function dibujarOpciones(mensaje) {
    if (mensaje) {
      listaDeOpciones.innerHTML = `<p class="desplegable-mensaje">${escaparHtml(mensaje)}</p>`;
      return;
    }

    const identificadorSeleccionado = Number(campoOculto.value) || null;
    listaDeOpciones.innerHTML = especialidadesDisponibles
      .map(
        (especialidad) => `
        <button type="button" class="desplegable-opcion" role="option"
                data-identificador="${especialidad.id}"
                aria-selected="${especialidad.id === identificadorSeleccionado}">
          ${escaparHtml(especialidad.name)}
        </button>`
      )
      .join('');
    actualizarTextoSeleccionado();
  }

  function abrir() {
    envoltorioDeLaLista.classList.add('abierto');
    envoltorioDeLaLista.inert = false;
    botonAlternar.setAttribute('aria-expanded', 'true');

    if (especialidadesDisponibles.length === 0) {
      dibujarOpciones('Cargando especialidades…');
      cargarEspecialidades()
        .then(() => desplegablesDeEspecialidadesCreados.forEach((desplegable) => desplegable.dibujarOpciones()))
        .catch((error) => dibujarOpciones(`No se pudieron cargar: ${error.message}. Pulsa de nuevo para reintentar.`));
    }
  }

  function cerrar() {
    envoltorioDeLaLista.classList.remove('abierto');
    envoltorioDeLaLista.inert = true;
    botonAlternar.setAttribute('aria-expanded', 'false');
  }

  function seleccionar(identificador) {
    campoOculto.value = String(identificador);
    campoOculto.dispatchEvent(new Event('input', { bubbles: true })); // limpia el error del campo
    dibujarOpciones();
    cerrar();
    botonAlternar.focus();
  }

  function establecerValor(identificador, nombre = '') {
    campoOculto.value = identificador ? String(identificador) : '';
    nombreDeRespaldo = nombre;
    if (especialidadesDisponibles.length > 0) dibujarOpciones();
    else actualizarTextoSeleccionado();
  }

  const obtenerValor = () => (campoOculto.value ? Number(campoOculto.value) : null);

  function reiniciar() {
    establecerValor(null);
    cerrar();
  }

  botonAlternar.addEventListener('click', () => (estaAbierto() ? cerrar() : abrir()));

  listaDeOpciones.addEventListener('click', (evento) => {
    const opcion = evento.target.closest('.desplegable-opcion');
    if (opcion) seleccionar(Number(opcion.dataset.identificador));
  });

  // Teclado: flechas para recorrer las opciones y Escape para cerrar.
  contenedor.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && estaAbierto()) {
      cerrar();
      botonAlternar.focus();
      return;
    }
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;

    const opciones = [...listaDeOpciones.querySelectorAll('.desplegable-opcion')];
    if (opciones.length === 0) return;
    evento.preventDefault();
    if (!estaAbierto()) abrir();

    const posicionActual = opciones.indexOf(document.activeElement);
    const desplazamiento = evento.key === 'ArrowDown' ? 1 : -1;
    const siguientePosicion = (posicionActual + desplazamiento + opciones.length) % opciones.length;
    opciones[siguientePosicion].focus();
  });

  // Se cierra al hacer clic fuera del desplegable.
  document.addEventListener('click', (evento) => {
    if (estaAbierto() && !contenedor.contains(evento.target)) cerrar();
  });

  envoltorioDeLaLista.inert = true;
  actualizarTextoSeleccionado();

  const desplegable = { establecerValor, obtenerValor, reiniciar, dibujarOpciones, cerrar };
  desplegablesDeEspecialidadesCreados.push(desplegable);
  return desplegable;
}

/* ---------------------------------------------------------------------
   8. Formularios de veterinarios (crear y editar)
   Ambos formularios comparten los mismos campos; solo cambia el prefijo
   de los identificadores ("crear" o "editar").
   --------------------------------------------------------------------- */
const camposDeTextoDelVeterinario = [
  { nombre: 'first_name', etiqueta: 'Nombre', tipo: 'text', marcadorDePosicion: 'Ej. Laura', autocompletar: 'off' },
  { nombre: 'last_name', etiqueta: 'Apellido', tipo: 'text', marcadorDePosicion: 'Ej. Gómez', autocompletar: 'off' },
  { nombre: 'document_number', etiqueta: 'Documento', tipo: 'text', marcadorDePosicion: 'Ej. 1020304050', autocompletar: 'off' },
  { nombre: 'professional_card', etiqueta: 'Tarjeta profesional', tipo: 'text', marcadorDePosicion: 'Ej. TP-12345', autocompletar: 'off' },
  { nombre: 'phone', etiqueta: 'Teléfono', tipo: 'tel', marcadorDePosicion: 'Ej. 3001234567', autocompletar: 'off' },
  { nombre: 'email', etiqueta: 'Correo electrónico', tipo: 'email', marcadorDePosicion: 'nombre@correo.com', autocompletar: 'off' },
  { nombre: 'hire_date', etiqueta: 'Fecha de contratación', tipo: 'date', marcadorDePosicion: '', autocompletar: 'off' },
];

// Construye el HTML de todos los campos de un formulario.
function construirCamposDelFormulario(prefijo) {
  const camposDeTexto = camposDeTextoDelVeterinario
    .map(
      (campo) => `
      <div class="campo-formulario" id="${prefijo}-${campo.nombre}-contenedor">
        <label for="${prefijo}-${campo.nombre}">${campo.etiqueta}</label>
        <input id="${prefijo}-${campo.nombre}" name="${campo.nombre}" type="${campo.tipo}"
               placeholder="${campo.marcadorDePosicion}" autocomplete="${campo.autocompletar}">
        <p class="campo-error" id="${prefijo}-${campo.nombre}-error" role="alert"></p>
      </div>`
    )
    .join('');

  const campoDeEspecialidad = `
      <div class="campo-formulario campo-ancho" id="${prefijo}-specialty_id-contenedor">
        <span class="etiqueta-del-campo">Especialidad</span>
        <div class="desplegable-especialidades" id="${prefijo}-desplegable-especialidades">
          <button type="button" class="desplegable-boton" aria-haspopup="listbox"
                  aria-expanded="false" aria-controls="${prefijo}-lista-de-especialidades">
            <span class="desplegable-texto sin-seleccion">Selecciona una especialidad</span>
            <span class="flecha-desplegable" aria-hidden="true"></span>
          </button>
          <div class="desplegable-lista-envoltorio">
            <div class="desplegable-lista-interior">
              <div class="desplegable-lista" id="${prefijo}-lista-de-especialidades" role="listbox"
                   aria-label="Especialidades disponibles"></div>
            </div>
          </div>
        </div>
        <input type="hidden" id="${prefijo}-specialty_id" name="specialty_id">
        <p class="campo-error" id="${prefijo}-specialty_id-error" role="alert"></p>
      </div>`;

  const campoDeEstado = `
      <div class="campo-formulario campo-ancho" id="${prefijo}-is_active-contenedor">
        <span class="etiqueta-del-campo">Estado</span>
        <label class="interruptor">
          <input type="checkbox" id="${prefijo}-is_active" name="is_active" checked>
          <span class="interruptor-pista" aria-hidden="true"></span>
          <span class="interruptor-texto" id="${prefijo}-is_active-texto">Veterinario activo</span>
        </label>
        <p class="campo-error" id="${prefijo}-is_active-error" role="alert"></p>
      </div>`;

  return camposDeTexto + campoDeEspecialidad + campoDeEstado;
}

obtenerElementoPorId('campos-formulario-crear').innerHTML = construirCamposDelFormulario('crear');
obtenerElementoPorId('campos-formulario-editar').innerHTML = construirCamposDelFormulario('editar');

const desplegableDeEspecialidadesAlCrear = crearDesplegableDeEspecialidades('crear');
const desplegableDeEspecialidadesAlEditar = crearDesplegableDeEspecialidades('editar');

// Cambia el texto del interruptor según su estado.
['crear', 'editar'].forEach((prefijo) => {
  const interruptor = obtenerElementoPorId(`${prefijo}-is_active`);
  interruptor.addEventListener('change', () => {
    obtenerElementoPorId(`${prefijo}-is_active-texto`).textContent = interruptor.checked
      ? 'Veterinario activo'
      : 'Veterinario inactivo';
  });
});

const nombresDeTodosLosCampos = [...camposDeTextoDelVeterinario.map((campo) => campo.nombre), 'specialty_id', 'is_active'];

/* ----- Errores por campo ----- */
function limpiarErroresDelFormulario(prefijo) {
  nombresDeTodosLosCampos.forEach((nombre) => {
    obtenerElementoPorId(`${prefijo}-${nombre}-error`).textContent = '';
    obtenerElementoPorId(`${prefijo}-${nombre}-contenedor`).classList.remove('con-error');
  });
}

// Muestra cada error junto a su campo. Devuelve los errores que no pertenecen a ningún campo.
function mostrarErroresDelFormulario(prefijo, erroresPorCampo) {
  const erroresSinCampo = [];
  Object.entries(erroresPorCampo).forEach(([nombre, mensaje]) => {
    const elementoDelError = document.getElementById(`${prefijo}-${nombre}-error`);
    if (!elementoDelError) {
      erroresSinCampo.push(mensaje);
      return;
    }
    elementoDelError.textContent = mensaje;
    obtenerElementoPorId(`${prefijo}-${nombre}-contenedor`).classList.add('con-error');
  });
  return erroresSinCampo;
}

// Al escribir en un campo se borra su error.
['crear', 'editar'].forEach((prefijo) => {
  obtenerElementoPorId(`formulario-${prefijo}`).addEventListener('input', (evento) => {
    const contenedor = evento.target.closest('.campo-formulario');
    if (!contenedor) return;
    contenedor.classList.remove('con-error');
    const elementoDelError = contenedor.querySelector('.campo-error');
    if (elementoDelError) elementoDelError.textContent = '';
  });
});

/* ----- Lectura y validación de los datos (mismas reglas que el backend) ----- */
const PATRON_DOCUMENTO = /^[A-Za-z0-9-]{5,20}$/;
const PATRON_TARJETA_PROFESIONAL = /^[A-Za-z0-9-]{3,20}$/;
const PATRON_TELEFONO = /^[0-9+()\s-]{7,20}$/;
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PATRON_NOMBRE = /^[\p{L}][\p{L}\s'.-]*$/u;

function obtenerFechaActualComoTexto() {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function leerDatosDelFormulario(prefijo, desplegableDeEspecialidades) {
  const datos = {};
  camposDeTextoDelVeterinario.forEach((campo) => {
    datos[campo.nombre] = obtenerElementoPorId(`${prefijo}-${campo.nombre}`).value.trim();
  });
  datos.email = datos.email.toLowerCase();
  datos.specialty_id = desplegableDeEspecialidades.obtenerValor();
  datos.is_active = obtenerElementoPorId(`${prefijo}-is_active`).checked;
  return datos;
}

function validarDatosDelVeterinario(datos) {
  const errores = {};

  if (!datos.specialty_id) errores.specialty_id = 'Seleccione una especialidad';

  if (!datos.document_number) errores.document_number = 'El documento es obligatorio';
  else if (!PATRON_DOCUMENTO.test(datos.document_number)) errores.document_number = 'Documento de 5 a 20 letras, números o guiones';

  if (!datos.professional_card) errores.professional_card = 'La tarjeta profesional es obligatoria';
  else if (!PATRON_TARJETA_PROFESIONAL.test(datos.professional_card)) errores.professional_card = 'Tarjeta de 3 a 20 letras, números o guiones';

  [['first_name', 'El nombre'], ['last_name', 'El apellido']].forEach(([campo, etiqueta]) => {
    if (!datos[campo]) errores[campo] = `${etiqueta} es obligatorio`;
    else if (datos[campo].length > 60) errores[campo] = `${etiqueta} admite máximo 60 caracteres`;
    else if (!PATRON_NOMBRE.test(datos[campo])) errores[campo] = `${etiqueta} solo admite letras`;
  });

  if (!datos.phone) errores.phone = 'El teléfono es obligatorio';
  else if (!PATRON_TELEFONO.test(datos.phone) || datos.phone.replace(/\D/g, '').length < 7) errores.phone = 'Teléfono de 7 a 20 caracteres y mínimo 7 dígitos';

  if (!datos.email) errores.email = 'El correo es obligatorio';
  else if (datos.email.length > 120 || !PATRON_CORREO.test(datos.email)) errores.email = 'Correo no válido';

  if (!datos.hire_date) errores.hire_date = 'La fecha de contratación es obligatoria';
  else if (datos.hire_date > obtenerFechaActualComoTexto()) errores.hire_date = 'La fecha no puede ser futura';

  return errores;
}

/* ----- Paneles de crear y editar (al abrir uno se cierra el otro) ----- */
let identificadorDelVeterinarioEnEdicion = null;

const panelDelFormularioDeCrear = crearPanelDesplegable({
  identificadorDelPanel: 'panel-formulario-crear',
  identificadorDelBoton: 'boton-alternar-formulario-crear',
  alAbrir: () => panelDelFormularioDeEditar.cerrar(),
});

const panelDelFormularioDeEditar = crearPanelDesplegable({
  identificadorDelPanel: 'panel-formulario-editar',
  alAbrir: () => panelDelFormularioDeCrear.cerrar(),
});

// Precarga las especialidades al entrar a la vista para que el desplegable responda rápido.
function precargarEspecialidades() {
  cargarEspecialidades()
    .then(() => desplegablesDeEspecialidadesCreados.forEach((desplegable) => desplegable.dibujarOpciones()))
    .catch(() => {
      /* si falla, se vuelve a intentar al abrir el desplegable */
    });
}

/* ----- Crear ----- */
function reiniciarFormularioDeCrear() {
  obtenerElementoPorId('formulario-crear').reset();
  desplegableDeEspecialidadesAlCrear.reiniciar();
  obtenerElementoPorId('crear-is_active-texto').textContent = 'Veterinario activo';
  limpiarErroresDelFormulario('crear');
}

obtenerElementoPorId('formulario-crear').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limpiarErroresDelFormulario('crear');

  const datos = leerDatosDelFormulario('crear', desplegableDeEspecialidadesAlCrear);
  const erroresLocales = validarDatosDelVeterinario(datos);
  if (Object.keys(erroresLocales).length > 0) {
    mostrarErroresDelFormulario('crear', erroresLocales);
    mostrarNotificacion('Revisa los campos marcados en el formulario.', 'error');
    return;
  }

  const botonEnviar = obtenerElementoPorId('boton-enviar-crear');
  botonEnviar.disabled = true;
  botonEnviar.textContent = 'Guardando…';

  try {
    const resultado = await pedirALaApi('/api/veterinarios', { metodo: 'POST', cuerpo: datos });
    const contenidoJson = exigirRespuestaCorrecta(resultado);

    mostrarNotificacion(contenidoJson.mensaje || 'Veterinario creado correctamente');
    reiniciarFormularioDeCrear();
    panelDelFormularioDeCrear.cerrar();
    cargarVeterinarios(1);
  } catch (error) {
    if (error.erroresPorCampo) {
      const erroresSinCampo = mostrarErroresDelFormulario('crear', error.erroresPorCampo);
      erroresSinCampo.forEach((mensaje) => mostrarNotificacion(mensaje, 'error'));
    }
    mostrarNotificacion(`No se pudo crear: ${error.message}`, 'error');
  } finally {
    botonEnviar.disabled = false;
    botonEnviar.textContent = 'Guardar veterinario';
  }
});

obtenerElementoPorId('boton-cancelar-crear').addEventListener('click', () => {
  reiniciarFormularioDeCrear();
  panelDelFormularioDeCrear.cerrar();
});

/* ----- Editar ----- */
function limpiarSeleccionDeEdicion() {
  identificadorDelVeterinarioEnEdicion = null;
  obtenerElementoPorId('formulario-editar').reset();
  desplegableDeEspecialidadesAlEditar.reiniciar();
  limpiarErroresDelFormulario('editar');
}

// Carga los datos actuales del veterinario en el formulario y despliega el panel.
async function iniciarEdicionDelVeterinario(identificador) {
  try {
    const resultado = await pedirALaApi(`/api/veterinarios/${identificador}`);
    const veterinario = exigirRespuestaCorrecta(resultado).data;

    identificadorDelVeterinarioEnEdicion = veterinario.id;
    limpiarErroresDelFormulario('editar');

    camposDeTextoDelVeterinario.forEach((campo) => {
      obtenerElementoPorId(`editar-${campo.nombre}`).value = veterinario[campo.nombre] ?? '';
    });
    desplegableDeEspecialidadesAlEditar.establecerValor(veterinario.specialty_id, veterinario.specialty);

    const interruptor = obtenerElementoPorId('editar-is_active');
    interruptor.checked = Boolean(veterinario.is_active);
    interruptor.dispatchEvent(new Event('change'));

    obtenerElementoPorId('editar-nombre-del-veterinario').textContent = `${veterinario.first_name} ${veterinario.last_name}`;

    panelDelFormularioDeEditar.abrir();
    panelDelFormularioDeEditar.panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    mostrarNotificacion(`No se pudo cargar el veterinario: ${error.message}`, 'error');
  }
}

obtenerElementoPorId('formulario-editar').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (identificadorDelVeterinarioEnEdicion === null) return;
  limpiarErroresDelFormulario('editar');

  const datos = leerDatosDelFormulario('editar', desplegableDeEspecialidadesAlEditar);
  const erroresLocales = validarDatosDelVeterinario(datos);
  if (Object.keys(erroresLocales).length > 0) {
    mostrarErroresDelFormulario('editar', erroresLocales);
    mostrarNotificacion('Revisa los campos marcados en el formulario.', 'error');
    return;
  }

  const botonEnviar = obtenerElementoPorId('boton-enviar-editar');
  botonEnviar.disabled = true;
  botonEnviar.textContent = 'Guardando…';

  try {
    const resultado = await pedirALaApi(`/api/veterinarios/${identificadorDelVeterinarioEnEdicion}`, {
      metodo: 'PUT',
      cuerpo: datos,
    });
    const contenidoJson = exigirRespuestaCorrecta(resultado);

    mostrarNotificacion(contenidoJson.mensaje || 'Veterinario actualizado correctamente');
    limpiarSeleccionDeEdicion();
    panelDelFormularioDeEditar.cerrar();
    cargarVeterinarios(paginaActual);
  } catch (error) {
    if (error.erroresPorCampo) {
      const erroresSinCampo = mostrarErroresDelFormulario('editar', error.erroresPorCampo);
      erroresSinCampo.forEach((mensaje) => mostrarNotificacion(mensaje, 'error'));
    }
    mostrarNotificacion(`No se pudo actualizar: ${error.message}`, 'error');
  } finally {
    botonEnviar.disabled = false;
    botonEnviar.textContent = 'Guardar cambios';
  }
});

obtenerElementoPorId('boton-cancelar-editar').addEventListener('click', () => {
  limpiarSeleccionDeEdicion();
  panelDelFormularioDeEditar.cerrar();
});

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
   9. Vista 2: Listado de veterinarios y citas
   GET /api/veterinarios con JOIN y paginación en el servidor.
   --------------------------------------------------------------------- */
let paginaActual = 1;
let totalDePaginas = 1;
let numeroDeUltimaPeticion = 0; // descarta respuestas viejas si el usuario sigue escribiendo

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
                  data-accion="editar" data-identificador="${veterinario.id}">✏️ Editar</button>
          <button type="button" class="boton boton-pequeno ${estaActivo ? 'boton-peligro' : 'boton-exito'}"
                  data-accion="${estaActivo ? 'desactivar' : 'activar'}"
                  data-identificador="${veterinario.id}"
                  data-nombre="${escaparHtml(nombreCompleto)}">${estaActivo ? '🚫 Desactivar' : '✅ Activar'}</button>
        </div>
      </td>
    </tr>`;
}

// Pide al backend UNA página; la búsqueda, el estado y el límite se filtran en SQL (LIMIT/OFFSET).
async function cargarVeterinarios(pagina = 1) {
  const numeroDeEstaPeticion = ++numeroDeUltimaPeticion;
  const mensajeDeEstado = obtenerElementoPorId('veterinarios-mensaje-de-estado');
  const tabla = obtenerElementoPorId('veterinarios-tabla');
  const textoDeBusqueda = obtenerElementoPorId('veterinarios-buscar').value.trim();
  const botonActualizar = obtenerElementoPorId('boton-actualizar-veterinarios');

  botonActualizar.disabled = true;
  mensajeDeEstado.hidden = false;
  mensajeDeEstado.className = 'texto-tenue';
  mensajeDeEstado.textContent = 'Cargando veterinarios… (si el backend estaba dormido puede tardar ~50 s)';

  try {
    const parametros = new URLSearchParams({
      q: textoDeBusqueda,
      campo: obtenerElementoPorId('veterinarios-campo').value,
      estado: obtenerElementoPorId('veterinarios-filtro-estado').value,
      limite: obtenerElementoPorId('veterinarios-limite').value,
      pagina,
    });
    const resultado = await pedirALaApi('/api/veterinarios?' + parametros);
    if (numeroDeEstaPeticion !== numeroDeUltimaPeticion) return;
    const contenidoJson = exigirRespuestaCorrecta(resultado);

    vistaDeVeterinariosYaCargada = true;
    paginaActual = contenidoJson.pagina;
    totalDePaginas = contenidoJson.paginas;

    if (contenidoJson.total === 0) {
      tabla.hidden = true;
      obtenerElementoPorId('veterinarios-contador').hidden = true;
      obtenerElementoPorId('veterinarios-paginacion').hidden = true;
      mensajeDeEstado.textContent = textoDeBusqueda
        ? `Sin resultados para "${textoDeBusqueda}" en ${obtenerElementoPorId('veterinarios-campo').value === 'cliente' ? 'clientes' : 'veterinarios'}.`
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
    mensajeDeEstado.textContent = `No se pudo cargar: ${error.message}. (¿URL correcta en config.js? ¿CORS? ¿backend encendido?)`;
  } finally {
    if (numeroDeEstaPeticion === numeroDeUltimaPeticion) botonActualizar.disabled = false;
  }
}

/* ---------------------------------------------------------------------
   10. Eventos de la vista de veterinarios
   --------------------------------------------------------------------- */
let temporizadorDeBusqueda;

obtenerElementoPorId('boton-actualizar-veterinarios').addEventListener('click', () => cargarVeterinarios(paginaActual));

obtenerElementoPorId('veterinarios-buscar').addEventListener('input', () => {
  clearTimeout(temporizadorDeBusqueda);
  temporizadorDeBusqueda = setTimeout(() => cargarVeterinarios(1), 300); // espera a que termine de escribir
});

obtenerElementoPorId('veterinarios-campo').addEventListener('change', () => {
  obtenerElementoPorId('veterinarios-buscar').placeholder =
    obtenerElementoPorId('veterinarios-campo').value === 'cliente' ? 'Nombre del cliente…' : 'Nombre del veterinario…';
  cargarVeterinarios(1);
});

obtenerElementoPorId('veterinarios-filtro-estado').addEventListener('change', () => cargarVeterinarios(1));
obtenerElementoPorId('veterinarios-limite').addEventListener('change', () => cargarVeterinarios(1));

obtenerElementoPorId('veterinarios-limpiar').addEventListener('click', () => {
  obtenerElementoPorId('veterinarios-buscar').value = '';
  obtenerElementoPorId('veterinarios-campo').value = 'veterinario';
  obtenerElementoPorId('veterinarios-filtro-estado').value = '';
  obtenerElementoPorId('veterinarios-limite').value = '10';
  obtenerElementoPorId('veterinarios-buscar').placeholder = 'Nombre del veterinario…';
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
   11. Diálogo de confirmación
   Usa <dialog>: Escape o "Cancelar" devuelven false, el botón de acción true.
   --------------------------------------------------------------------- */
function pedirConfirmacion({ debeActivarse, nombreCompleto }) {
  const dialogo = obtenerElementoPorId('dialogo-confirmacion');
  dialogo.className = `dialogo-confirmacion ${debeActivarse ? 'exito' : 'peligro'}`;
  obtenerElementoPorId('dialogo-icono').textContent = debeActivarse ? '✅' : '🚫';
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

/* ---------------------------------------------------------------------
   12. Vista 3: Reportes
   Cada tarjeta llama a un endpoint de /api/reportes y dibuja su tabla.
   --------------------------------------------------------------------- */
const REPORTES = [
  { grupo: 'mascotas', icono: '🐕', titulo: 'Mascotas por cliente', tecnica: 'JOIN de 4 tablas', ruta: '/api/reportes/mascotas/mascotas-por-cliente', pregunta: '¿Qué mascotas tiene cada cliente, con su raza, especie, sexo y peso?' },
  { grupo: 'mascotas', icono: '🔍', titulo: 'Mascotas sin citas', tecnica: 'LEFT JOIN', ruta: '/api/reportes/mascotas/sin-citas', pregunta: '¿Qué mascotas registradas nunca han tenido una cita médica?' },
  { grupo: 'mascotas', icono: '⚖️', titulo: 'Mascotas por especie', tecnica: 'COUNT, AVG, MIN, MAX + GROUP BY', ruta: '/api/reportes/mascotas/por-especie', pregunta: '¿Cuántas mascotas hay por especie y cuál es su peso promedio, mínimo y máximo?' },
  { grupo: 'mascotas', icono: '👨‍👩‍👧', titulo: 'Clientes con varias mascotas', tecnica: 'GROUP BY + HAVING', ruta: '/api/reportes/mascotas/clientes-varias-mascotas', pregunta: '¿Qué clientes tienen más de una mascota y cuántas?' },
  { grupo: 'veterinarios', icono: '📅', titulo: 'Citas recientes', tecnica: 'JOIN de 5 tablas', ruta: '/api/reportes/veterinarios/citas-recientes', pregunta: '¿Cuáles son las 50 citas más recientes, con veterinario, especialidad, mascota y dueño?' },
  { grupo: 'veterinarios', icono: '🪑', titulo: 'Veterinarios sin citas', tecnica: 'LEFT JOIN', ruta: '/api/reportes/veterinarios/veterinarios-sin-citas', pregunta: '¿Qué veterinarios no tienen ninguna cita asignada?' },
  { grupo: 'veterinarios', icono: '📈', titulo: 'Citas por veterinario', tecnica: 'COUNT + GROUP BY', ruta: '/api/reportes/veterinarios/citas-por-veterinario', pregunta: '¿Cuántas citas tiene cada veterinario y cuál es la fecha más reciente?' },
  { grupo: 'veterinarios', icono: '🏅', titulo: 'Veterinarios con más citas completadas', tecnica: 'GROUP BY + HAVING', ruta: '/api/reportes/veterinarios/veterinarios-con-20-o-mas-citas-completadas', pregunta: '¿Qué veterinarios han completado 20 citas o más?' },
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
let filasDelReporte = [];
let columnasDelReporte = [];
let paginaDelReporte = 1;

// Dibuja solo la página actual del reporte (el backend entrega todas las filas).
function dibujarPaginaDelReporte() {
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
  contador.textContent = `Mostrando ${inicio + 1}–${inicio + filasDeLaPagina.length} de ${filasDelReporte.length} ${filasDelReporte.length === 1 ? 'fila' : 'filas'}`;

  obtenerElementoPorId('reporte-paginacion').hidden = totalDePaginas <= 1;
  obtenerElementoPorId('reporte-informacion-de-pagina').textContent = `Página ${paginaDelReporte} de ${totalDePaginas}`;
  obtenerElementoPorId('reporte-primera-pagina').disabled = obtenerElementoPorId('reporte-pagina-anterior').disabled = paginaDelReporte <= 1;
  obtenerElementoPorId('reporte-pagina-siguiente').disabled = obtenerElementoPorId('reporte-ultima-pagina').disabled = paginaDelReporte >= totalDePaginas;
  obtenerElementoPorId('reporte-control-de-filas').hidden = false;
}

function irAPaginaDelReporte(pagina) {
  paginaDelReporte = pagina;
  dibujarPaginaDelReporte();
  obtenerElementoPorId('reporte-resultado').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function cargarReporte(indice) {
  const reporte = REPORTES[indice];
  const numeroDeEsteReporte = ++numeroDeUltimoReporte;
  const tabla = obtenerElementoPorId('reporte-tabla');
  const estado = obtenerElementoPorId('reporte-estado');

  document.querySelectorAll('.tarjeta-de-reporte').forEach((tarjeta) =>
    tarjeta.classList.toggle('activa', Number(tarjeta.dataset.indice) === indice));
  obtenerElementoPorId('reporte-resultado').hidden = false;
  obtenerElementoPorId('reporte-titulo').textContent = `${reporte.icono} ${reporte.titulo}`;
  obtenerElementoPorId('reporte-pregunta').textContent = reporte.pregunta;
  obtenerElementoPorId('reporte-contador').hidden = true;
  obtenerElementoPorId('reporte-paginacion').hidden = true;
  obtenerElementoPorId('reporte-control-de-filas').hidden = true;
  tabla.hidden = true;
  estado.hidden = false;
  estado.className = 'texto-tenue';
  estado.textContent = 'Consultando… (si el backend estaba dormido puede tardar ~50 s)';
  obtenerElementoPorId('reporte-resultado').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  try {
    const contenidoJson = exigirRespuestaCorrecta(await pedirALaApi(reporte.ruta));
    if (numeroDeEsteReporte !== numeroDeUltimoReporte) return;
    if (contenidoJson.data.length === 0) {
      estado.textContent = 'Esta consulta no devolvió filas.';
      return;
    }
    columnasDelReporte = Object.keys(contenidoJson.data[0]);
    filasDelReporte = contenidoJson.data;
    paginaDelReporte = 1;
    estado.hidden = true;
    dibujarPaginaDelReporte();
  } catch (error) {
    if (numeroDeEsteReporte !== numeroDeUltimoReporte) return;
    estado.className = 'mensaje-de-error';
    estado.textContent = `No se pudo generar el reporte: ${error.message}`;
  }
}

REPORTES.forEach((reporte, indice) => {
  obtenerElementoPorId('reportes-' + reporte.grupo).insertAdjacentHTML('beforeend', `
    <button type="button" class="tarjeta-de-reporte" data-indice="${indice}">
      <span class="reporte-icono" aria-hidden="true">${reporte.icono}</span>
      <strong>${escaparHtml(reporte.titulo)}</strong>
      <span class="etiqueta-sql">${escaparHtml(reporte.tecnica)}</span>
      <span class="texto-tenue texto-pequeno">${escaparHtml(reporte.pregunta)}</span>
    </button>`);
});
document.querySelectorAll('.tarjeta-de-reporte').forEach((tarjeta) =>
  tarjeta.addEventListener('click', () => cargarReporte(Number(tarjeta.dataset.indice))));

obtenerElementoPorId('reporte-limite').addEventListener('change', () => irAPaginaDelReporte(1));
obtenerElementoPorId('reporte-primera-pagina').addEventListener('click', () => irAPaginaDelReporte(1));
obtenerElementoPorId('reporte-pagina-anterior').addEventListener('click', () => irAPaginaDelReporte(paginaDelReporte - 1));
obtenerElementoPorId('reporte-pagina-siguiente').addEventListener('click', () => irAPaginaDelReporte(paginaDelReporte + 1));
obtenerElementoPorId('reporte-ultima-pagina').addEventListener('click', () => irAPaginaDelReporte(Infinity));

precargarEspecialidades();
