/* VetCare - Sesión autenticada */

const CLAVE_DE_SESION = 'vetcare-sesion';

function obtenerSesion() {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_DE_SESION) || 'null');
    if (sesion && typeof sesion.token === 'string' && sesion.user && typeof sesion.user === 'object') {
      return sesion;
    }
  } catch {
    // El almacenamiento vacío, inválido o inaccesible se considera sin sesión.
  }
  return null;
}

function haySesion() {
  return Boolean(obtenerSesion()?.token);
}

function obtenerTokenSesion() {
  return obtenerSesion()?.token || null;
}

function obtenerUsuarioAutenticado() {
  return obtenerSesion()?.user || null;
}

function guardarSesion(token, user) {
  if (typeof token !== 'string' || !token || !user || typeof user !== 'object') {
    throw new Error('El servidor no devolvió una sesión válida.');
  }
  localStorage.setItem(CLAVE_DE_SESION, JSON.stringify({ token, user }));
}

function actualizarUsuarioAutenticado(user) {
  const sesion = obtenerSesion();
  if (!sesion || !user || typeof user !== 'object') {
    throw new Error('No hay una sesión válida para actualizar.');
  }
  guardarSesion(sesion.token, user);
}

function eliminarSesion() {
  try {
    localStorage.removeItem(CLAVE_DE_SESION);
  } catch (error) {
    console.error('No se pudo borrar la sesión local:', error);
  }
}

async function cerrarSesion() {
  try {
    if (obtenerTokenSesion()) {
      await pedirALaApi('/api/auth/logout', { metodo: 'POST' });
    }
  } catch (error) {
    console.error('No se pudo invalidar la sesión en el servidor:', error);
  } finally {
    eliminarSesion();
    window.location.replace('login.html');
  }
}
