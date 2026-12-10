/* =====================================================================
   VetCare - Navegación e inicialización
   Se carga al final: todo lo demás ya está definido.
   ===================================================================== */

/* ---------------------------------------------------------------------
   Menú hamburguesa: se abre con el botón, y se cierra con la X, el fondo,
   la tecla Escape o al elegir una sección.
   --------------------------------------------------------------------- */
const menuLateral = obtenerElementoPorId('menu-lateral');
const botonDelMenu = obtenerElementoPorId('boton-menu');
const veloDelMenu = obtenerElementoPorId('velo-menu');

function menuEstaAbierto() {
  return menuLateral.classList.contains('abierto');
}

function abrirMenu() {
  menuLateral.classList.add('abierto');
  veloDelMenu.classList.add('visible');
  menuLateral.inert = false;
  document.body.classList.add('menu-abierto');
  botonDelMenu.setAttribute('aria-expanded', 'true');
  botonDelMenu.setAttribute('aria-label', 'Cerrar menú');
  setTimeout(() => menuLateral.querySelector('.elemento-navegacion.activo')?.focus(), 60);
}

function cerrarMenu({ devolverFoco = true } = {}) {
  if (!menuEstaAbierto()) return;
  menuLateral.classList.remove('abierto');
  veloDelMenu.classList.remove('visible');
  menuLateral.inert = true;
  document.body.classList.remove('menu-abierto');
  botonDelMenu.setAttribute('aria-expanded', 'false');
  botonDelMenu.setAttribute('aria-label', 'Abrir menú');
  if (devolverFoco) botonDelMenu.focus();
}

botonDelMenu.addEventListener('click', () => (menuEstaAbierto() ? cerrarMenu() : abrirMenu()));
obtenerElementoPorId('boton-cerrar-menu').addEventListener('click', () => cerrarMenu());
veloDelMenu.addEventListener('click', () => cerrarMenu());
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && menuEstaAbierto()) cerrarMenu();
});

function mostrarVista(nombreDeLaVista) {
  document.querySelectorAll('.vista').forEach((vista) => {
    vista.hidden = vista.id !== 'vista-' + nombreDeLaVista;
  });
  document.querySelectorAll('.elemento-navegacion').forEach((boton) => {
    const esLaActiva = boton.dataset.vista === nombreDeLaVista;
    boton.classList.toggle('activo', esLaActiva);
    if (esLaActiva) obtenerElementoPorId('barra-titulo').textContent = boton.dataset.titulo;
  });
  if (nombreDeLaVista === 'mascotas') {
    cargarMascotas();
  }
  if (nombreDeLaVista === 'veterinarios' && !vistaDeVeterinariosYaCargada) {
    cargarVeterinarios();
    cargarEstadisticasDeVeterinarios();
  }
}

document.querySelectorAll('.elemento-navegacion').forEach((boton) =>
  boton.addEventListener('click', () => {
    mostrarVista(boton.dataset.vista);
    cerrarMenu();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  })
);

obtenerElementoPorId('boton-cerrar-sesion').addEventListener('click', cerrarSesion);

precargarEspecialidades();
cargarMascotas(); // la vista de mascotas es la pantalla inicial
