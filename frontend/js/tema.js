/* VetCare - Modo claro / oscuro (se recuerda en este navegador) */
(() => {
  const CLAVE = 'vetcare-tema';
  const ICONOS = {
    luna: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
    sol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>',
  };
  let tema = 'claro';
  try { tema = localStorage.getItem(CLAVE) || 'claro'; } catch { /* sin almacenamiento */ }
  document.documentElement.dataset.tema = tema;

  document.addEventListener('DOMContentLoaded', () => {
    const boton = document.getElementById('boton-tema');
    if (!boton) return;
    const pintar = () => {
      const oscuro = tema === 'oscuro';
      const texto = oscuro ? 'Activar modo claro' : 'Activar modo oscuro';
      boton.innerHTML = oscuro ? ICONOS.sol : ICONOS.luna;
      boton.title = texto;
      boton.setAttribute('aria-label', texto);
      boton.setAttribute('aria-pressed', String(oscuro));
    };
    boton.addEventListener('click', () => {
      tema = tema === 'oscuro' ? 'claro' : 'oscuro';
      document.documentElement.dataset.tema = tema;
      try { localStorage.setItem(CLAVE, tema); } catch { /* sin almacenamiento */ }
      pintar();
    });
    pintar();
  });
})();
