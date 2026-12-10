/* =====================================================================
   VetCare - Desplegable de especialidades
   Se usa en los formularios de crear y editar veterinarios.
   ===================================================================== */

/* ---------------------------------------------------------------------
   Desplegable de especialidades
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

// Precarga las especialidades al entrar a la vista para que el desplegable responda rápido.
function precargarEspecialidades() {
  cargarEspecialidades()
    .then(() => desplegablesDeEspecialidadesCreados.forEach((desplegable) => desplegable.dibujarOpciones()))
    .catch(() => {
      /* si falla, se vuelve a intentar al abrir el desplegable */
    });
}
