window.vetcareAuthReady = new Promise((resolver) => {
  document.addEventListener('DOMContentLoaded', async () => {
    const elementoEstadoAutenticacion = document.getElementById('estado-autenticacion');
    const mensajeEstadoAutenticacion = document.getElementById('estado-autenticacion-mensaje');
    const aplicacion = document.getElementById('aplicacion');
    const botonReintentar = document.getElementById('autenticacion-reintentar');
    const botonCerrarSesion = document.getElementById('autenticacion-cerrar-sesion');

    botonReintentar.addEventListener('click', () => window.location.reload());
    botonCerrarSesion.addEventListener('click', cerrarSesion);

    const sesion = obtenerSesion();
    if (!sesion?.token) {
      window.location.replace('login.html');
      resolver(null);
      return;
    }

    let respuesta;
    try {
      respuesta = await fetch(`${URL_BASE_DE_LA_API}/api/auth/me`, {
        headers: { Authorization: `Bearer ${sesion.token}` },
      });
    } catch (error) {
      console.error('No se pudo validar la sesión con el backend:', error);
      mensajeEstadoAutenticacion.textContent = 'No se pudo conectar con VetCare para validar tu sesión. Comprueba tu conexión e inténtalo de nuevo.';
      botonReintentar.hidden = false;
      resolver(null);
      return;
    }

    const contenido = await respuesta.json().catch(() => ({}));
    if (respuesta.status === 401) {
      eliminarSesion();
      window.location.replace('login.html');
      resolver(null);
      return;
    }
    if (!respuesta.ok || !contenido.ok || !contenido.user) {
      mensajeEstadoAutenticacion.textContent = contenido.error || 'No se pudo validar tu sesión.';
      botonReintentar.hidden = false;
      resolver(null);
      return;
    }

    try {
      actualizarUsuarioAutenticado(contenido.user);
    } catch (error) {
      console.error('No se pudo actualizar la sesión local:', error);
      eliminarSesion();
      window.location.replace('login.html');
      resolver(null);
      return;
    }
    if (contenido.user.role !== 'admin') {
      mensajeEstadoAutenticacion.textContent = 'Tu cuenta no tiene acceso al panel clínico. Contacta a un administrador.';
      botonCerrarSesion.hidden = false;
      resolver(null);
      return;
    }

    const nombreVisible = contenido.user.name || 'Administrador';
    const inicial = nombreVisible.trim().charAt(0).toUpperCase() || 'A';
    document.getElementById('usuario-nombre').textContent = nombreVisible;
    document.getElementById('usuario-correo').textContent = contenido.user.email || '';
    document.getElementById('usuario-inicial').textContent = inicial;
    document.getElementById('barra-usuario-inicial').textContent = inicial;
    document.getElementById('barra-usuario-nombre').textContent = nombreVisible;
    elementoEstadoAutenticacion.hidden = true;
    aplicacion.hidden = false;
    resolver(contenido.user);
  }, { once: true });
});
