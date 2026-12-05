import { query } from '../db.js';

// Filtro compartido (parametrizado):
//   $1 = texto buscado ('' = sin filtro, con % y _ ya escapados)
//   $2 = campo de búsqueda: 'veterinario' o 'cliente'
// Alias de tablas: veterinario, especialidad, cita, mascota, cliente.

// Cuenta cuántas filas cumplen el filtro (para calcular el número de páginas).
export const contarVeterinarios = async ({ texto, campo }) => {
  const filas = await query(`
    SELECT COUNT(*) AS total
    FROM vetcare.veterinarians veterinario
    INNER JOIN vetcare.specialties especialidad
      ON veterinario.specialty_id = especialidad.id
    LEFT JOIN vetcare.appointments cita
      ON cita.veterinarian_id = veterinario.id
    LEFT JOIN vetcare.pets mascota
      ON cita.pet_id = mascota.id
    LEFT JOIN vetcare.clients cliente
      ON mascota.client_id = cliente.id
    WHERE $1::text = ''
       OR ($2::text = 'cliente'
           AND concat_ws(' ', cliente.first_name, cliente.last_name) ILIKE '%' || $1::text || '%')
       OR ($2::text <> 'cliente'
           AND concat_ws(' ', veterinario.first_name, veterinario.last_name) ILIKE '%' || $1::text || '%')
  `, [texto, campo]);
  return Number(filas[0].total);
};

// Lista una página de veterinarios con sus citas, la mascota atendida y el cliente.
// Devuelve una fila por cita. Los LEFT JOIN conservan a los veterinarios sin citas.
//   $3 = filas por página (LIMIT)   $4 = desde qué fila empezar (OFFSET)
export const listarVeterinarios = async ({ texto, campo, limite, desplazamiento }) => {
  return await query(`
    SELECT
      veterinario.id,
      veterinario.specialty_id,
      veterinario.document_number,
      veterinario.professional_card,
      veterinario.first_name,
      veterinario.last_name,
      veterinario.phone,
      veterinario.email,
      veterinario.hire_date,
      veterinario.is_active,
      especialidad.name AS specialty,
      cita.id AS appointment_id,
      cita.scheduled_at,
      cita.reason,
      cita.status AS appointment_status,
      mascota.id AS pet_id,
      mascota.name AS pet_name,
      cliente.id AS client_id,
      cliente.first_name AS client_first_name,
      cliente.last_name AS client_last_name,
      cliente.phone AS client_phone
    FROM vetcare.veterinarians veterinario
    INNER JOIN vetcare.specialties especialidad
      ON veterinario.specialty_id = especialidad.id
    LEFT JOIN vetcare.appointments cita
      ON cita.veterinarian_id = veterinario.id
    LEFT JOIN vetcare.pets mascota
      ON cita.pet_id = mascota.id
    LEFT JOIN vetcare.clients cliente
      ON mascota.client_id = cliente.id
    WHERE $1::text = ''
       OR ($2::text = 'cliente'
           AND concat_ws(' ', cliente.first_name, cliente.last_name) ILIKE '%' || $1::text || '%')
       OR ($2::text <> 'cliente'
           AND concat_ws(' ', veterinario.first_name, veterinario.last_name) ILIKE '%' || $1::text || '%')
    ORDER BY veterinario.id ASC, cita.scheduled_at DESC, cita.id DESC
    LIMIT $3::int OFFSET $4::int
  `, [texto, campo, limite, desplazamiento]);
};
