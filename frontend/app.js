const API = (window.API_URL || '').replace(/\/$/, '');
document.getElementById('api-url').textContent = API;

const $ = (id) => document.getElementById(id);

function marcar(nombre, estado, texto) {
  const badge = $('b-' + nombre);
  badge.textContent = estado === 'ok' ? 'OK' : estado === 'error' ? 'ERROR' : '…';
  badge.className = 'badge ' + (estado === 'cargando' ? '' : estado);
  $('r-' + nombre).textContent = texto;
}

// Llama a un endpoint y pinta el resultado en su tarjeta
async function probar(nombre, ruta) {
  marcar(nombre, 'cargando', 'Cargando…');
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 70_000); // margen para el arranque en frío de Render
    const res = await fetch(API + ruta, { signal: ctrl.signal });
    clearTimeout(timer);
    const json = await res.json();
    marcar(nombre, res.ok && json.ok ? 'ok' : 'error', JSON.stringify(json, null, 2));
  } catch (err) {
    marcar(nombre, 'error', `No se pudo conectar: ${err.message}\n(¿URL correcta en config.js? ¿CORS? ¿backend encendido?)`);
  }
}

$('probar').addEventListener('click', async () => {
  const btn = $('probar');
  btn.disabled = true;
  await probar('backend', '/');
  await probar('bd', '/api/health');
  await probar('tablas', '/api/tablas');
  await probar('mascotas', '/api/mascotas');
  btn.disabled = false;
});
