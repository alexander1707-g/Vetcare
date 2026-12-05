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

/* ---------- Vista 2: Veterinarios y Citas (GET /api/veterinarios con JOIN y paginación) ---------- */
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fechaCita = (f) =>
  f ? new Date(f).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

let paginaActual = 1;
let totalPaginas = 1;
let ultimaPeticion = 0; // descarta respuestas viejas si el usuario sigue escribiendo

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

// Pide al backend UNA página; la búsqueda y el límite se filtran en SQL (LIMIT/OFFSET)
async function cargarVeterinarios(pagina = 1) {
  const idPeticion = ++ultimaPeticion;
  const estado = $('vets-estado');
  const tabla = $('vets-tabla');
  $('btn-vets').disabled = true;
  estado.hidden = false;
  estado.className = 'muted';
  estado.textContent = 'Cargando veterinarios… (si el backend estaba dormido puede tardar ~50 s)';

  try {
    const params = new URLSearchParams({
      q: $('vets-buscar').value.trim(),
      campo: $('vets-campo').value,
      limite: $('vets-limite').value,
      pagina,
    });
    const { res, json } = await pedir('/api/veterinarios?' + params);
    if (idPeticion !== ultimaPeticion) return;
    if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);

    vetsCargados = true;
    paginaActual = json.pagina;
    totalPaginas = json.paginas;

    if (json.total === 0) {
      tabla.hidden = true;
      $('vets-contador').hidden = true;
      $('vets-paginacion').hidden = true;
      estado.textContent = $('vets-buscar').value.trim()
        ? `Sin resultados para "${$('vets-buscar').value.trim()}" en ${$('vets-campo').value === 'cliente' ? 'clientes' : 'veterinarios'}.`
        : 'No hay veterinarios ni citas registradas.';
      return;
    }

    $('vets-body').innerHTML = json.data.map(filaVeterinario).join('');
    estado.hidden = true;
    tabla.hidden = false;

    const desde = (json.pagina - 1) * json.limite + 1;
    const hasta = desde + json.data.length - 1;
    $('vets-contador').hidden = false;
    $('vets-contador').textContent = `Mostrando ${desde}–${hasta} de ${json.total} filas`;

    $('vets-paginacion').hidden = json.paginas <= 1;
    $('vets-info').textContent = `Página ${json.pagina} de ${json.paginas}`;
    $('vets-primera').disabled = $('vets-anterior').disabled = json.pagina <= 1;
    $('vets-siguiente').disabled = $('vets-ultima').disabled = json.pagina >= json.paginas;
  } catch (err) {
    if (idPeticion !== ultimaPeticion) return;
    tabla.hidden = true;
    estado.className = 'error-msg';
    estado.textContent = `No se pudo cargar: ${err.message}. (¿URL correcta en config.js? ¿CORS? ¿backend encendido?)`;
  } finally {
    if (idPeticion === ultimaPeticion) $('btn-vets').disabled = false;
  }
}

let temporizador;
$('btn-vets').addEventListener('click', () => cargarVeterinarios(paginaActual));
$('vets-buscar').addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => cargarVeterinarios(1), 300); // espera a que termine de escribir
});
$('vets-campo').addEventListener('change', () => {
  $('vets-buscar').placeholder = $('vets-campo').value === 'cliente' ? 'Nombre del cliente…' : 'Nombre del veterinario…';
  cargarVeterinarios(1);
});
$('vets-limite').addEventListener('change', () => cargarVeterinarios(1));
$('vets-limpiar').addEventListener('click', () => {
  $('vets-buscar').value = '';
  $('vets-campo').value = 'veterinario';
  $('vets-limite').value = '10';
  $('vets-buscar').placeholder = 'Nombre del veterinario…';
  cargarVeterinarios(1);
});
$('vets-primera').addEventListener('click', () => cargarVeterinarios(1));
$('vets-anterior').addEventListener('click', () => cargarVeterinarios(paginaActual - 1));
$('vets-siguiente').addEventListener('click', () => cargarVeterinarios(paginaActual + 1));
$('vets-ultima').addEventListener('click', () => cargarVeterinarios(totalPaginas));
