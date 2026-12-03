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

let vetsDatos = [];

const normalizar = (t) =>
  String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const fechaCita = (f) =>
  f ? new Date(f).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

function filaVeterinario(v) {
  const sinCita = v.appointment_id == null;
  const clase = { Programada: 'activo', Completada: 'activo', Cancelada: 'inactivo' }[v.appointment_status] || '';
  return `
    <tr>
      <td><strong>${esc(v.first_name)} ${esc(v.last_name)}</strong><br><span class="muted small">Tarj. ${esc(v.professional_card)}</span></td>
      <td>${esc(v.specialty)}</td>
      <td>${sinCita ? '<span class="muted">Sin citas</span>' : esc(fechaCita(v.scheduled_at))}</td>
      <td>${sinCita ? '—' : esc(v.pet_name)}</td>
      <td>${sinCita ? '—' : `${esc(v.client_first_name)} ${esc(v.client_last_name)}<br><span class="muted small">${esc(v.client_phone)}</span>`}</td>
      <td>${sinCita ? '—' : esc(v.reason)}</td>
      <td>${sinCita ? '—' : `<span class="pill ${clase}">${esc(v.appointment_status)}</span>`}</td>
    </tr>`;
}

// Aplica búsqueda (por veterinario o por cliente) y el límite de filas
function renderVeterinarios() {
  const texto = normalizar($('vets-buscar').value);
  const campo = $('vets-campo').value;
  const limite = Number($('vets-limite').value);
  const estado = $('vets-estado');
  const tabla = $('vets-tabla');
  const contador = $('vets-contador');

  const filtrados = vetsDatos.filter((v) => {
    if (!texto) return true;
    const nombre =
      campo === 'cliente'
        ? `${v.client_first_name ?? ''} ${v.client_last_name ?? ''}`
        : `${v.first_name} ${v.last_name}`;
    return normalizar(nombre).includes(texto);
  });

  const visibles = limite > 0 ? filtrados.slice(0, limite) : filtrados;
  $('vets-body').innerHTML = visibles.map(filaVeterinario).join('');

  if (filtrados.length === 0) {
    tabla.hidden = true;
    contador.hidden = true;
    estado.hidden = false;
    estado.className = 'muted';
    estado.textContent = vetsDatos.length === 0
      ? 'No hay veterinarios ni citas registradas.'
      : `Sin resultados para "${$('vets-buscar').value}" en ${campo === 'cliente' ? 'clientes' : 'veterinarios'}.`;
    return;
  }

  estado.hidden = true;
  tabla.hidden = false;
  contador.hidden = false;
  contador.textContent = `Mostrando ${visibles.length} de ${filtrados.length} filas` +
    (filtrados.length !== vetsDatos.length ? ` (filtradas de ${vetsDatos.length})` : '');
}

async function cargarVeterinarios() {
  const btn = $('btn-vets');
  const estado = $('vets-estado');
  const tabla = $('vets-tabla');
  btn.disabled = true;
  tabla.hidden = true;
  $('vets-contador').hidden = true;
  estado.hidden = false;
  estado.className = 'muted';
  estado.textContent = 'Cargando veterinarios… (si el backend estaba dormido puede tardar ~50 s)';

  try {
    const { res, json } = await pedir('/api/veterinarios');
    if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);

    vetsDatos = json.data;
    vetsCargados = true;
    renderVeterinarios();
  } catch (err) {
    estado.className = 'error-msg';
    estado.textContent = `No se pudo cargar: ${err.message}. (¿URL correcta en config.js? ¿CORS? ¿backend encendido?)`;
  } finally {
    btn.disabled = false;
  }
}

$('btn-vets').addEventListener('click', cargarVeterinarios);
$('vets-buscar').addEventListener('input', renderVeterinarios);
$('vets-campo').addEventListener('change', () => {
  $('vets-buscar').placeholder = $('vets-campo').value === 'cliente' ? 'Nombre del cliente…' : 'Nombre del veterinario…';
  renderVeterinarios();
});
$('vets-limite').addEventListener('change', renderVeterinarios);
$('vets-limpiar').addEventListener('click', () => {
  $('vets-buscar').value = '';
  $('vets-campo').value = 'veterinario';
  $('vets-limite').value = '10';
  $('vets-buscar').placeholder = 'Nombre del veterinario…';
  renderVeterinarios();
});
