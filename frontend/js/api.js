/* =====================================================================
   VetCare - Comunicación con la API
   Funciones reutilizables para hablar con el backend.
   ===================================================================== */

/* ---------------------------------------------------------------------
   Comunicación con la API
   Margen de 70 s para el arranque en frío del plan gratuito de Render.
   --------------------------------------------------------------------- */
async function pedirALaApi(ruta, { metodo = 'GET', cuerpo } = {}) {
  if (!ruta.startsWith('/api/auth/') && window.vetcareAuthReady) {
    const usuario = await window.vetcareAuthReady;
    if (!usuario) throw new Error('Debes iniciar sesión para continuar.');
  }

  const controladorDeCancelacion = new AbortController();
  const temporizadorDeCancelacion = setTimeout(() => controladorDeCancelacion.abort(), 70_000);

  const opciones = { method: metodo, signal: controladorDeCancelacion.signal };
  const encabezados = {};
  if (cuerpo !== undefined) {
    encabezados['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }
  const token = obtenerTokenSesion();
  if (token) encabezados.Authorization = `Bearer ${token}`;
  if (Object.keys(encabezados).length > 0) opciones.headers = encabezados;

  try {
    const respuesta = await fetch(URL_BASE_DE_LA_API + ruta, opciones);
    const contenidoJson = await respuesta.json().catch(() => ({}));
    if (respuesta.status === 401 && ruta !== '/api/auth/login') {
      eliminarSesion();
      if (window.location.pathname.endsWith('/index.html') || window.location.pathname === '/') {
        window.location.replace('login.html');
      }
    }
    return { respuesta, contenidoJson };
  } finally {
    clearTimeout(temporizadorDeCancelacion);
  }
}

// Lanza un error legible cuando la API responde con fallo.
function exigirRespuestaCorrecta({ respuesta, contenidoJson }) {
  if (!respuesta.ok || !contenidoJson.ok) {
    const mensaje = respuesta.status === 403
      ? (contenidoJson.error || 'No tienes permiso para realizar esta acción.')
      : (contenidoJson.error || `HTTP ${respuesta.status}`);
    const error = new Error(mensaje);
    error.status = respuesta.status;
    error.erroresPorCampo = contenidoJson.errores || null;
    throw error;
  }
  return contenidoJson;
}
