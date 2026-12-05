
 // SQL de los reportes de veterinarios. Cada consulta es una constante,
// escrita a mano y sin concatenación de texto.

// 1. INNER JOIN de 3 tablas
// Pregunta: ¿Qué veterinarios trabajan en la clínica y cuál es su especialidad?
export const VETERINARIOS_POR_ESPECIALIDAD = `
  SELECT
      veterinario.id AS id_veterinario,
      veterinario.document_number AS documento,
      veterinario.professional_card AS tarjeta_profesional,
      veterinario.first_name || ' ' || veterinario.last_name AS veterinario,
      especialidad.name AS especialidad,
      veterinario.phone AS telefono,
      veterinario.email AS correo,
      veterinario.hire_date AS fecha_contratacion,
      veterinario.is_active AS estado
  FROM vetcare.veterinarians veterinario
  INNER JOIN vetcare.specialties especialidad ON veterinario.specialty_id = especialidad.id
  ORDER BY especialidad ASC, veterinario ASC
`;

// 2. LEFT JOIN
// Pregunta: ¿Qué veterinarios no tienen citas médicas asignadas?
export const VETERINARIOS_SIN_CITAS = `
  SELECT
      veterinario.id AS id_veterinario,
      veterinario.first_name || ' ' || veterinario.last_name AS veterinario,
      especialidad.name AS especialidad,
      veterinario.phone AS telefono,
      veterinario.email AS correo
  FROM vetcare.veterinarians veterinario
  INNER JOIN vetcare.specialties especialidad ON veterinario.specialty_id = especialidad.id
  LEFT JOIN vetcare.appointments cita ON veterinario.id = cita.veterinarian_id
  WHERE cita.id IS NULL
  ORDER BY veterinario ASC
`;

// 3. Función de agregación + GROUP BY
// Pregunta: ¿Cuántas citas médicas ha atendido cada veterinario?
export const CITAS_POR_VETERINARIO = `
  SELECT
      veterinario.id AS id_veterinario,
      veterinario.first_name || ' ' || veterinario.last_name AS veterinario,
      especialidad.name AS especialidad,
      COUNT(cita.id) AS total_citas
  FROM vetcare.veterinarians veterinario
  INNER JOIN vetcare.specialties especialidad ON veterinario.specialty_id = especialidad.id
  LEFT JOIN vetcare.appointments cita ON veterinario.id = cita.veterinarian_id
  GROUP BY veterinario.id, veterinario.first_name, veterinario.last_name, especialidad.name
  ORDER BY total_citas DESC, veterinario ASC
`;

// 4. GROUP BY + HAVING
// Pregunta: ¿Qué veterinarios han atendido más de cinco citas médicas?
export const VETERINARIOS_CON_MAS_DE_CINCO_CITAS = `
  SELECT
      veterinario.id AS id_veterinario,
      veterinario.first_name || ' ' || veterinario.last_name AS veterinario,
      especialidad.name AS especialidad,
      COUNT(cita.id) AS cantidad_citas
  FROM vetcare.veterinarians veterinario
  INNER JOIN vetcare.specialties especialidad ON veterinario.specialty_id = especialidad.id
  INNER JOIN vetcare.appointments cita ON veterinario.id = cita.veterinarian_id
  GROUP BY veterinario.id, veterinario.first_name, veterinario.last_name, especialidad.name
  HAVING COUNT(cita.id) > 5
  ORDER BY cantidad_citas DESC
`;
