/* =====================================================================
   VetCare - Navegación e inicialización
   Se carga al final: todo lo demás ya está definido.
   ===================================================================== */

obtenerElementoPorId('url-de-la-api').textContent = URL_BASE_DE_LA_API;

function mostrarVista(nombreDeLaVista) {
  document.querySelectorAll('.vista').forEach((vista) => {
    vista.hidden = vista.id !== 'vista-' + nombreDeLaVista;
  });
  document.querySelectorAll('.elemento-navegacion').forEach((boton) => {
    boton.classList.toggle('activo', boton.dataset.vista === nombreDeLaVista);
  });
  if (nombreDeLaVista === 'veterinarios' && !vistaDeVeterinariosYaCargada) {
    cargarVeterinarios();
  }
}

document.querySelectorAll('.elemento-navegacion').forEach((boton) =>
  boton.addEventListener('click', () => mostrarVista(boton.dataset.vista))
);

precargarEspecialidades();
