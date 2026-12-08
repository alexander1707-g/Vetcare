/* =====================================================================
   VetCare - Sesión
   Guarda en el navegador si el usuario ya inició sesión.
   Lo usan login.html (para entrar) e index.html (para proteger las pantallas).
   ===================================================================== */

const CLAVE_DE_SESION = 'vetcare-sesion';

// Devuelve el correo de la sesión activa, o null si no hay sesión.
function obtenerSesion() {
  try {
    return localStorage.getItem(CLAVE_DE_SESION);
  } catch {
    return null;
  }
}

function guardarSesion(correo) {
  try {
    localStorage.setItem(CLAVE_DE_SESION, correo);
  } catch {
    // Si el navegador bloquea el almacenamiento, no se puede mantener la sesión.
  }
}

function cerrarSesion() {
  try {
    localStorage.removeItem(CLAVE_DE_SESION);
  } catch {
    // Nada que borrar.
  }
  window.location.href = 'login.html';
}
