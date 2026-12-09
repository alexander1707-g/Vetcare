if (haySesion()) {
  window.location.href = 'index.html';
}

const formulario = document.getElementById('formulario-login');
const campoCorreo = document.getElementById('login-correo');
const campoContrasena = document.getElementById('login-contrasena');
const errorCorreo = document.getElementById('login-correo-error');
const errorContrasena = document.getElementById('login-contrasena-error');
const errorGeneral = document.getElementById('login-error-general');
const botonMostrar = document.getElementById('login-mostrar-contrasena');

function limpiarErrores() {
  errorCorreo.textContent = '';
  errorContrasena.textContent = '';
  errorGeneral.textContent = '';
}

formulario.addEventListener('submit', async (evento) => {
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

  const botonIngresar = formulario.querySelector('[type="submit"]');
  botonIngresar.disabled = true;
  botonIngresar.textContent = 'Ingresando…';
  try {
    const resultado = exigirRespuestaCorrecta(await pedirALaApi('/api/auth/login', {
      metodo: 'POST',
      cuerpo: { email: correo, password: contrasena },
    }));
    guardarSesion(resultado.token, resultado.user);
    window.location.replace('index.html');
  } catch (error) {
    errorGeneral.textContent = error.message || 'No se pudo iniciar sesión. Inténtalo de nuevo.';
    campoContrasena.focus();
  } finally {
    botonIngresar.disabled = false;
    botonIngresar.textContent = 'Ingresar';
  }
});

// Botón para ver u ocultar la contraseña.
botonMostrar.addEventListener('click', () => {
  const estaOculta = campoContrasena.type === 'password';
  campoContrasena.type = estaOculta ? 'text' : 'password';
  botonMostrar.textContent = estaOculta ? 'Ocultar' : 'Mostrar';
});
