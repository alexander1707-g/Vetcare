const API = (window.API_URL || '').replace(/\/$/, '');
const $ = (id) => document.getElementById(id);
$('api-url').textContent = API;

/* ---------- Navegación entre vistas ---------- */
let vetsCargados = false;

function mostrarVista(nombre) {
  document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== 'view-' + nombre));
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === nombre));
  if (nombre === 'veterinarios' && !vetsCargados) cargarVeterinarios();
}

document.querySelectorAll('.nav-item').forEach((b) =>
  b.addEventListener('click', () => mostrarVista(b.dataset.view))
);

/* ---------- Fetch con margen para el arranque en frío de Render ---------- */
async function pedir(ruta) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 70_000);
  try {
    const res = await fetch(API + ruta, { signal: ctrl.signal });
    const json = await res.json();
    return { res, json };
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- Vista 1: Diagnóstico y Conexión ---------- */
function marcar(nombre, estado, texto) {
  const badge = $('b-' + nombre);
  badge.textContent = estado === 'ok' ? 'OK' : estado === 'error' ? 'ERROR' : '…';
  badge.className = 'badge ' + (estado === 'cargando' ? '' : estado);
  $('r-' + nombre).textContent = texto;
}

async function probar(nombre, ruta) {
  marcar(nombre, 'cargando', 'Cargando…');
  try {
    const { res, json } = await pedir(ruta);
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

/* ---------- Vista 2: Veterinarios y Citas (GET /api/veterinarios con JOIN) ---------- */
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function cargarVeterinarios() {
  const btn = $('btn-vets');
  const estado = $('vets-estado');
  const tabla = $('vets-tabla');
  btn.disabled = true;
  tabla.hidden = true;
  estado.hidden = false;
  estado.className = 'muted';
  estado.textContent = 'Cargando veterinarios… (si el backend estaba dormido puede tardar ~50 s)';

  try {
    const { res, json } = await pedir('/api/veterinarios');
    if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);

    const fecha = (f) =>
      f ? new Date(f).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

    $('vets-body').innerHTML = json.data
      .map((v) => {
        const sinCita = v.appointment_id == null;
        const clase = { Programada: 'activo', Completada: 'activo', Cancelada: 'inactivo' }[v.appointment_status] || '';
        return `
        <tr>
          <td><strong>${esc(v.first_name)} ${esc(v.last_name)}</strong><br><span class="muted small">Tarj. ${esc(v.professional_card)}</span></td>
          <td>${esc(v.specialty)}</td>
          <td>${sinCita ? '<span class="muted">Sin citas</span>' : esc(fecha(v.scheduled_at))}</td>
          <td>${sinCita ? '—' : esc(v.pet_name)}</td>
          <td>${sinCita ? '—' : `${esc(v.client_first_name)} ${esc(v.client_last_name)}<br><span class="muted small">${esc(v.client_phone)}</span>`}</td>
          <td>${sinCita ? '—' : esc(v.reason)}</td>
          <td>${sinCita ? '—' : `<span class="pill ${clase}">${esc(v.appointment_status)}</span>`}</td>
        </tr>`;
      })
      .join('');

    vetsCargados = true;
    if (json.data.length === 0) {
      estado.textContent = 'No hay veterinarios ni citas registradas.';
    } else {
      estado.hidden = true;
      tabla.hidden = false;
    }
  } catch (err) {
    estado.className = 'error-msg';
    estado.textContent = `No se pudo cargar: ${err.message}. (¿URL correcta en config.js? ¿CORS? ¿backend encendido?)`;
  } finally {
    btn.disabled = false;
  }
}

$('btn-vets').addEventListener('click', cargarVeterinarios);
