/* =====================================================================
   VetCare - Pantalla de login
   Valida correo y contraseña y, si son correctos, abre index.html.

   IMPORTANTE: el backend aún no tiene autenticación, así que las
   credenciales se comprueban aquí en el navegador (solo sirve para
   desarrollo). Cuando exista un endpoint de login, reemplaza el
   cuerpo de la función `validarCredenciales` por una petición a la API.
   ===================================================================== */

// Usuario de prueba. Cámbialo por el tuyo.
const USUARIOS_PERMITIDOS = [
  { correo: 'admin@vetcare.com', contrasena: 'vetcare123' },
];

// Si ya hay sesión, no hace falta volver a iniciar.
if (obtenerSesion()) {
  window.location.href = 'index.html';
}

const formulario = document.getElementById('formulario-login');
const campoCorreo = document.getElementById('login-correo');
const campoContrasena = document.getElementById('login-contrasena');
const errorCorreo = document.getElementById('login-correo-error');
const errorContrasena = document.getElementById('login-contrasena-error');
const errorGeneral = document.getElementById('login-error-general');
const botonMostrar = document.getElementById('login-mostrar-contrasena');

function validarCredenciales(correo, contrasena) {
  return USUARIOS_PERMITIDOS.some(
    (usuario) => usuario.correo === correo && usuario.contrasena === contrasena
  );
}

function limpiarErrores() {
  errorCorreo.textContent = '';
  errorContrasena.textContent = '';
  errorGeneral.textContent = '';
}

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  limpiarErrores();

  const correo = campoCorreo.value.trim().toLowerCase();
  const contrasena = campoContrasena.value;
  let hayErrores = false;

  if (!correo) {
    errorCorreo.textContent = 'Escribe tu correo.';
    hayErrores = true;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    errorCorreo.textContent = 'El correo no es válido.';
    hayErrores = true;
  }

  if (!contrasena) {
    errorContrasena.textContent = 'Escribe tu contraseña.';
    hayErrores = true;
  }

  if (hayErrores) return;

  if (validarCredenciales(correo, contrasena)) {
    guardarSesion(correo);
    window.location.href = 'index.html';
  } else {
    errorGeneral.textContent = 'Correo o contraseña incorrectos.';
    campoContrasena.value = '';
    campoContrasena.focus();
  }
});

// Botón para ver u ocultar la contraseña.
botonMostrar.addEventListener('click', () => {
  const estaOculta = campoContrasena.type === 'password';
  campoContrasena.type = estaOculta ? 'text' : 'password';
  botonMostrar.textContent = estaOculta ? 'Ocultar' : 'Mostrar';
});
