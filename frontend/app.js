const API = (window.API_URL || '').replace(/\/$/, '');
document.getElementById('api-url').textContent = API;

const $ = (id) => document.getElementById(id);

function marcar(nombre, estado, texto) {
  const badge = $('b-' + nombre);
  badge.textContent = estado === 'ok' ? 'OK' : estado === 'error' ? 'ERROR' : '…';
  badge.className = 'badge ' + (estado === 'cargando' ? '' : estado);
  $('r-' + nombre).textContent = texto;
}

async function fetchConMargen(ruta, opciones = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 70_000); // margen para el arranque en frío de Render
  try {
    const res = await fetch(API + ruta, { ...opciones, signal: ctrl.signal });
    clearTimeout(timer);
    const json = await res.json();
    return { res, json };
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// Llama a un endpoint y pinta el resultado en su tarjeta
async function probar(nombre, ruta) {
  marcar(nombre, 'cargando', 'Cargando…');
  try {
    const { res, json } = await fetchConMargen(ruta);
    marcar(nombre, res.ok && json.ok ? 'ok' : 'error', JSON.stringify(json, null, 2));
  } catch (err) {
    marcar(
      nombre,
      'error',
      `No se pudo conectar: ${err.message}\n(¿URL correcta en config.js? ¿CORS? ¿backend encendido?)`
    );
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

// Navegación entre pestañas
document.querySelectorAll('.menu-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.menu-item').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).classList.add('active');

    if (btn.dataset.tab === 'mascotas') cargarTablaMascotas();
    if (btn.dataset.tab === 'veterinarios') cargarTablaVeterinarios();
  });
});

// Mascotas -> GET /api/mascotas
async function cargarTablaMascotas() {
  const tbody = $('tbody-mascotas');
  tbody.innerHTML = '<tr><td colspan="6" class="muted">Cargando mascotas…</td></tr>';
  try {
    const { res, json } = await fetchConMargen('/api/mascotas');
    const rows = Array.isArray(json.data) ? json.data : [];
    if (!res.ok || !json.ok) {
      tbody.innerHTML = `<tr><td colspan="6" class="muted">Error: ${json.error || res.status}</td></tr>`;
      return;
    }
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="muted">Sin registros en vetcare.pets.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((m) => {
      const razaEspecie = [m.species_name || m.species, m.breed_name || m.breed].filter(Boolean).join(' · ')
        || (m.breed_id ? `Raza #${m.breed_id}` : '—');
      const cliente = m.client_name || (m.client_id ? `Cliente #${m.client_id}` : '—');
      const activo = m.is_active === false
        ? '<span class="badge error">Inactivo</span>'
        : '<span class="badge ok">Activo</span>';
      return `
        <tr>
          <td>${m.id}</td>
          <td><strong>${m.name}</strong></td>
          <td>${cliente} · ${razaEspecie}</td>
          <td>${m.sex || '—'}</td>
          <td>${m.weight_kg ?? '—'}</td>
          <td>${activo}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">No se pudo cargar: ${err.message}</td></tr>`;
  }
}

$('btn-refrescar-mascotas').addEventListener('click', cargarTablaMascotas);

// Veterinarios -> GET /api/veterinarios
async function cargarTablaVeterinarios() {
  const tbody = $('tbody-vets');
  tbody.innerHTML = '<tr><td colspan="6" class="muted">Cargando veterinarios…</td></tr>';
  try {
    const { res, json } = await fetchConMargen('/api/veterinarios');
    const rows = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
    if (!res.ok) {
      tbody.innerHTML = `<tr><td colspan="6" class="muted">Error ${res.status}: ${json.error || 'No disponible'}</td></tr>`;
      return;
    }
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="muted">Sin veterinarios para mostrar.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((v) => {
      const nombre = [v.first_name, v.last_name].filter(Boolean).join(' ') || v.name || '—';
      const esp = v.specialty_name || v.specialty || (v.specialty_id ? `Esp. #${v.specialty_id}` : '—');
      const contacto = [v.phone, v.email].filter(Boolean).join(' · ') || '—';
      const estado = v.is_active === false
        ? '<span class="badge error">Inactivo</span>'
        : '<span class="badge ok">Activo</span>';
      return `
        <tr>
          <td>${v.id}</td>
          <td>${v.professional_card || '—'}</td>
          <td><strong>${nombre}</strong></td>
          <td>${esp}</td>
          <td>${contacto}</td>
          <td>${estado}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">No se pudo cargar: ${err.message}</td></tr>`;
  }
}

$('btn-refrescar-vets').addEventListener('click', cargarTablaVeterinarios);

// Envío de formularios alineados con el DDL (cuando el backend tenga los POST correspondientes)
async function enviarFormulario(formId, msgId, ruta, construirPayload) {
  $(formId).addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $(msgId);
    const data = Object.fromEntries(new FormData(e.target).entries());
    const payload = construirPayload(data);
    if (!payload) return;

    msg.textContent = 'Enviando…';
    try {
      const { res, json } = await fetchConMargen(ruta, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok && json.ok !== false) {
        msg.textContent = `✅ Guardado correctamente: ${JSON.stringify(json)}`;
        e.target.reset();
      } else {
        msg.textContent = `⚠️ Respuesta (${res.status}): ${json.error || JSON.stringify(json)}`;
      }
    } catch (err) {
      msg.textContent = `❌ Error al enviar: ${err.message}`;
    }
  });
}

enviarFormulario('form-mascota', 'msg-mascota', '/api/mascotas', (d) => ({
  client_id: Number(d.client_id),
  breed_id: Number(d.breed_id),
  name: d.name.trim(),
  sex: d.sex,
  birth_date: d.birth_date || null,
  weight_kg: d.weight_kg ? Number(d.weight_kg) : null,
  color: d.color ? d.color.trim() : null,
}));

enviarFormulario('form-cita', 'msg-cita', '/api/citas', (d) => ({
  pet_id: Number(d.pet_id),
  veterinarian_id: Number(d.veterinarian_id),
  scheduled_at: d.scheduled_at,
  reason: d.reason.trim(),
  status: d.status,
  notes: d.notes ? d.notes.trim() : null,
}));

enviarFormulario('form-vacuna', 'msg-vacuna', '/api/vacunaciones', (d) => {
  if (d.next_dose_on && d.next_dose_on <= d.applied_on) {
    $('msg-vacuna').textContent = '⚠️ Según el DDL (chk_next_dose), próxima dosis debe ser posterior a la fecha de aplicación.';
    return null;
  }
  return {
    pet_id: Number(d.pet_id),
    vaccine_id: Number(d.vaccine_id),
    veterinarian_id: Number(d.veterinarian_id),
    applied_on: d.applied_on,
    next_dose_on: d.next_dose_on || null,
    batch_number: d.batch_number.trim(),
  };
});

enviarFormulario('form-venta', 'msg-venta', '/api/ventas', (d) => ({
  client_id: Number(d.client_id),
  payment_method: d.payment_method,
  items: [{
    product_id: Number(d.product_id),
    quantity: Number(d.quantity),
    unit_price: Number(d.unit_price),
  }],
}));