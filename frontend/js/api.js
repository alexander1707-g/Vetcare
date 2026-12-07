/* =====================================================================
   VetCare - Comunicación con la API
   Funciones reutilizables para hablar con el backend.
   ===================================================================== */

/* ---------------------------------------------------------------------
   Comunicación con la API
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
