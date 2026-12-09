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
  const aviso = document.getElementById('login-exito');
  if (aviso) { aviso.hidden = true; aviso.textContent = ''; }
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

/* ---------------------------------------------------------------------
   Registro de cuenta nueva (POST /api/auth/register)
   --------------------------------------------------------------------- */
const formularioRegistro = document.getElementById('formulario-registro');
const subtitulo = document.getElementById('login-subtitulo');
const campoNombreRegistro = document.getElementById('registro-nombre');
const campoCorreoRegistro = document.getElementById('registro-correo');
const campoContrasenaRegistro = document.getElementById('registro-contrasena');
const campoConfirmarRegistro = document.getElementById('registro-confirmar');
const mensajeExitoRegistro = document.getElementById('registro-exito');
const mensajeExitoLogin = document.getElementById('login-exito');
const erroresRegistro = {
  nombre: document.getElementById('registro-nombre-error'),
  correo: document.getElementById('registro-correo-error'),
  contrasena: document.getElementById('registro-contrasena-error'),
  confirmar: document.getElementById('registro-confirmar-error'),
  general: document.getElementById('registro-error-general'),
};

function limpiarErroresRegistro() {
  Object.values(erroresRegistro).forEach((elemento) => { elemento.textContent = ''; });
  mensajeExitoRegistro.hidden = true;
  mensajeExitoRegistro.textContent = '';
}

function mostrarVista(vista) {
  const registrando = vista === 'registro';
  formulario.hidden = registrando;
  formularioRegistro.hidden = !registrando;
  subtitulo.textContent = registrando ? 'Crea tu cuenta' : 'Inicia sesión para continuar';
  limpiarErrores();
  limpiarErroresRegistro();
  [campoContrasenaRegistro, campoConfirmarRegistro].forEach((campo) => {
    campo.type = 'password';
    document.getElementById(`${campo.id}-mostrar`).textContent = 'Mostrar';
  });
  (registrando ? campoNombreRegistro : campoCorreo).focus();
}

document.getElementById('ir-a-registro').addEventListener('click', () => mostrarVista('registro'));
document.getElementById('ir-a-login').addEventListener('click', () => mostrarVista('login'));

formularioRegistro.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limpiarErroresRegistro();

  const nombre = campoNombreRegistro.value.trim();
  const correo = campoCorreoRegistro.value.trim().toLowerCase();
  const contrasena = campoContrasenaRegistro.value;
  const confirmacion = campoConfirmarRegistro.value;
  let hayErrores = false;

  if (!nombre) {
    erroresRegistro.nombre.textContent = 'Escribe tu nombre.';
    hayErrores = true;
  } else if (nombre.split(/\s+/).filter((palabra) => palabra.length >= 2).length < 2) {
    erroresRegistro.nombre.textContent = 'Escribe tu nombre completo (nombre y apellido).';
    hayErrores = true;
  } else if (nombre.length > 120) {
    erroresRegistro.nombre.textContent = 'El nombre no puede superar 120 caracteres.';
    hayErrores = true;
  }

  if (!correo) {
    erroresRegistro.correo.textContent = 'Escribe tu correo.';
    hayErrores = true;
  } else if (correo.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    erroresRegistro.correo.textContent = 'El correo no es válido.';
    hayErrores = true;
  }

  if (!contrasena) {
    erroresRegistro.contrasena.textContent = 'Escribe una contraseña.';
    hayErrores = true;
  } else if (contrasena.length < 12) {
    erroresRegistro.contrasena.textContent = 'La contraseña debe tener al menos 12 caracteres.';
    hayErrores = true;
  } else if (new TextEncoder().encode(contrasena).length > 72) {
    erroresRegistro.contrasena.textContent = 'La contraseña no puede superar 72 bytes.';
    hayErrores = true;
  }

  if (!confirmacion) {
    erroresRegistro.confirmar.textContent = 'Confirma tu contraseña.';
    hayErrores = true;
  } else if (confirmacion !== contrasena) {
    erroresRegistro.confirmar.textContent = 'Las contraseñas no coinciden.';
    hayErrores = true;
  }

  if (hayErrores) return;

  const botonCrear = formularioRegistro.querySelector('[type="submit"]');
  botonCrear.disabled = true;
  botonCrear.textContent = 'Creando cuenta…';
  try {
    const resultado = exigirRespuestaCorrecta(await pedirALaApi('/api/auth/register', {
      metodo: 'POST',
      cuerpo: { name: nombre, email: correo, password: contrasena },
    }));
    // La cuenta debe confirmarse por correo antes de entrar, así que se vuelve
    // al inicio de sesión con el correo ya escrito y un aviso de éxito.
    formularioRegistro.reset();
    mostrarVista('login');
    campoCorreo.value = correo;
    mensajeExitoLogin.textContent = resultado.message
      || 'Cuenta creada. Revisa tu correo y confirma el enlace para activarla.';
    mensajeExitoLogin.hidden = false;
    campoContrasena.focus();
  } catch (error) {
    erroresRegistro.general.textContent = error.message || 'No se pudo crear la cuenta. Inténtalo de nuevo.';
  } finally {
    botonCrear.disabled = false;
    botonCrear.textContent = 'Crear cuenta';
  }
});

// Botones para mostrar u ocultar las contraseñas del registro.
[campoContrasenaRegistro, campoConfirmarRegistro].forEach((campo) => {
  const boton = document.getElementById(`${campo.id}-mostrar`);
  boton.addEventListener('click', () => {
    const estaOculta = campo.type === 'password';
    campo.type = estaOculta ? 'text' : 'password';
    boton.textContent = estaOculta ? 'Ocultar' : 'Mostrar';
  });
});

[campoContrasenaRegistro, campoConfirmarRegistro].forEach((campo) => {
  campo.addEventListener('input', () => {
    campo.closest('.campo-formulario').classList.remove('con-error');
  });
});
