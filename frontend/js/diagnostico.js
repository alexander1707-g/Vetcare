/* =====================================================================
   VetCare - Vista: Diagnóstico y Conexión
   ===================================================================== */

/* ---------------------------------------------------------------------
   Vista 1: Diagnóstico y Conexión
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
      `No se pudo conectar: ${error.message}\n(¿URL correcta en js/config.js? ¿CORS? ¿backend encendido?)`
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
