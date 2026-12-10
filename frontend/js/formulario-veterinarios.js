/* =====================================================================
   VetCare - Formularios de veterinarios (crear y editar)
   ===================================================================== */

/* ---------------------------------------------------------------------
   Formularios de veterinarios (crear y editar)
   Ambos formularios comparten los mismos campos; solo cambia el prefijo
   de los identificadores ("crear" o "editar").
   --------------------------------------------------------------------- */
// Datos únicos de cada veterinario: se escriben al crear y ya no se pueden cambiar al editar.
const camposBloqueadosAlEditar = ['document_number', 'professional_card'];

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
      (campo) => {
        const bloqueado = prefijo === 'editar' && camposBloqueadosAlEditar.includes(campo.nombre);
        return `
      <div class="campo-formulario${bloqueado ? ' campo-bloqueado' : ''}" id="${prefijo}-${campo.nombre}-contenedor">
        <label for="${prefijo}-${campo.nombre}">${campo.etiqueta} <span class="requerido" aria-hidden="true">*</span>${bloqueado ? `<span class="insignia-bloqueado"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>Solo lectura</span>` : ''}</label>
        <input id="${prefijo}-${campo.nombre}" name="${campo.nombre}" type="${campo.tipo}" aria-required="true"
               placeholder="${campo.marcadorDePosicion}" autocomplete="${campo.autocompletar}"
               ${bloqueado ? `disabled aria-describedby="${prefijo}-${campo.nombre}-nota" title="Este dato es único y no se puede modificar"` : ''}>
        ${bloqueado ? `<p class="campo-nota" id="${prefijo}-${campo.nombre}-nota">Es un dato único y no se puede modificar.</p>` : ''}
        <p class="campo-error" id="${prefijo}-${campo.nombre}-error" role="alert"></p>
      </div>`;
      }
    )
    .join('');

  const campoDeEspecialidad = `
      <div class="campo-formulario campo-ancho" id="${prefijo}-specialty_id-contenedor">
        <span class="etiqueta-del-campo">Especialidad <span class="requerido" aria-hidden="true">*</span></span>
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
let datosBloqueadosDelVeterinario = {}; // documento y tarjeta tal como llegaron del servidor

const panelDelFormularioDeCrear = crearPanelDesplegable({
  identificadorDelPanel: 'panel-formulario-crear',
  identificadorDelBoton: 'boton-alternar-formulario-crear',
  alAbrir: () => panelDelFormularioDeEditar.cerrar(),
});

const panelDelFormularioDeEditar = crearPanelDesplegable({
  identificadorDelPanel: 'panel-formulario-editar',
  alAbrir: () => panelDelFormularioDeCrear.cerrar(),
});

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
    cargarEstadisticasDeVeterinarios();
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
  datosBloqueadosDelVeterinario = {};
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
    datosBloqueadosDelVeterinario = Object.fromEntries(camposBloqueadosAlEditar.map((campo) => [campo, veterinario[campo] ?? '']));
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

  const datos = { ...leerDatosDelFormulario('editar', desplegableDeEspecialidadesAlEditar), ...datosBloqueadosDelVeterinario };
  const erroresLocales = validarDatosDelVeterinario(datos);
  camposBloqueadosAlEditar.forEach((campo) => delete erroresLocales[campo]); // no se pueden corregir desde aquí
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
    cargarEstadisticasDeVeterinarios();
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
