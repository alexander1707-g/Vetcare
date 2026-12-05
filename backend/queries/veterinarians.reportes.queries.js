 // SQL de los reportes de veterinarios.

// 1. INNER JOIN de 5 tablas
// Pregunta: ¿Cuáles son las 50 citas más recientes de la clínica,
// con el veterinario, su especialidad, la mascota y el dueño?

export const CITAS_RECIENTES = `
  SELECT
      veterinario.first_name || ' ' || veterinario.last_name AS veterinarian,
      especialidad.name AS specialty,
      TO_CHAR(cita.scheduled_at, 'YYYY-MM-DD HH24:MI') AS scheduled_at,
      cita.status AS status,
      mascota.name AS pet,
      cliente.first_name || ' ' || cliente.last_name AS owner
  FROM vetcare.veterinarians AS veterinario
  INNER JOIN vetcare.specialties AS especialidad
      ON veterinario.specialty_id = especialidad.id
  INNER JOIN vetcare.appointments AS cita
      ON cita.veterinarian_id = veterinario.id
  INNER JOIN vetcare.pets AS mascota
      ON cita.pet_id = mascota.id
  INNER JOIN vetcare.clients AS cliente
      ON mascota.client_id = cliente.id
  ORDER BY cita.scheduled_at DESC
  LIMIT 50
`;

// 2. LEFT JOIN
// Pregunta: ¿Qué veterinarios no tienen ninguna cita asignada?
export const VETERINARIOS_SIN_CITAS = `
  SELECT
      veterinario.id AS id,
      veterinario.first_name || ' ' || veterinario.last_name AS veterinarian,
      especialidad.name AS specialty,
      veterinario.phone AS phone,
      veterinario.is_active AS is_active
  FROM vetcare.veterinarians AS veterinario
  INNER JOIN vetcare.specialties AS especialidad
      ON veterinario.specialty_id = especialidad.id
  LEFT JOIN vetcare.appointments AS cita
      ON cita.veterinarian_id = veterinario.id
  WHERE cita.id IS NULL
  ORDER BY veterinario.last_name ASC
`;

// 3. Función de agregación + GROUP BY
// Pregunta: ¿Cuántas citas tiene registradas cada veterinario y cuál es la fecha más reciente en su calendario?
export const CITAS_POR_VETERINARIO = `
  SELECT
      veterinario.first_name || ' ' || veterinario.last_name AS veterinarian,
      especialidad.name AS specialty,
      COUNT(cita.id) AS total_appointments,
      TO_CHAR(MAX(cita.scheduled_at), 'YYYY-MM-DD') AS last_appointment
  FROM vetcare.veterinarians AS veterinario
  INNER JOIN vetcare.specialties AS especialidad
      ON veterinario.specialty_id = especialidad.id
  LEFT JOIN vetcare.appointments AS cita
      ON cita.veterinarian_id = veterinario.id
  GROUP BY
      veterinario.id,
      veterinario.first_name,
      veterinario.last_name,
      especialidad.name
  ORDER BY total_appointments DESC, veterinarian ASC
`;

// 4. GROUP BY + HAVING
// Pregunta: ¿Qué veterinarios han completado 20 citas o más?
export const VETERINARIOS_CON_20_O_MAS_CITAS_COMPLETADAS = `
  SELECT
      veterinario.first_name || ' ' || veterinario.last_name AS veterinarian,
      especialidad.name AS specialty,
      COUNT(cita.id) AS completed_appointments
  FROM vetcare.veterinarians AS veterinario
  INNER JOIN vetcare.specialties AS especialidad
      ON veterinario.specialty_id = especialidad.id
  INNER JOIN vetcare.appointments AS cita
      ON cita.veterinarian_id = veterinario.id
  WHERE cita.status = 'Completada'
  GROUP BY
      veterinario.id,
      veterinario.first_name,
      veterinario.last_name,
      especialidad.name
  HAVING COUNT(cita.id) >= 20
  ORDER BY completed_appointments DESC
`;
