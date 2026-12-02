
 // SQL de los reportes de veterinarios. Cada consulta es una constante,
// escrita a mano y sin concatenación de texto.

// 1. INNER JOIN de 3 tablas
// Pregunta: ¿Qué veterinarios trabajan en la clínica y cuál es su especialidad?
export const VETERINARIOS_POR_ESPECIALIDAD = `
  SELECT
      v.id AS id_veterinario,
      v.document_number AS documento,
      v.professional_card AS tarjeta_profesional,
      v.first_name || ' ' || v.last_name AS veterinario,
      s.name AS especialidad,
      v.phone AS telefono,
      v.email AS correo,
      v.hire_date AS fecha_contratacion,
      v.is_active AS estado
  FROM vetcare.veterinarians v
  INNER JOIN vetcare.specialties s ON v.specialty_id = s.id
  ORDER BY especialidad ASC, veterinario ASC
`;

// 2. LEFT JOIN
// Pregunta: ¿Qué veterinarios no tienen citas médicas asignadas?
export const VETERINARIOS_SIN_CITAS = `
  SELECT
      v.id AS id_veterinario,
      v.first_name || ' ' || v.last_name AS veterinario,
      s.name AS especialidad,
      v.phone AS telefono,
      v.email AS correo
  FROM vetcare.veterinarians v
  INNER JOIN vetcare.specialties s ON v.specialty_id = s.id
  LEFT JOIN vetcare.appointments a ON v.id = a.veterinarian_id
  WHERE a.id IS NULL
  ORDER BY veterinario ASC
`;

// 3. Función de agregación + GROUP BY
// Pregunta: ¿Cuántas citas médicas ha atendido cada veterinario?
export const CITAS_POR_VETERINARIO = `
  SELECT
      v.id AS id_veterinario,
      v.first_name || ' ' || v.last_name AS veterinario,
      s.name AS especialidad,
      COUNT(a.id) AS total_citas
  FROM vetcare.veterinarians v
  INNER JOIN vetcare.specialties s ON v.specialty_id = s.id
  LEFT JOIN vetcare.appointments a ON v.id = a.veterinarian_id
  GROUP BY v.id, v.first_name, v.last_name, s.name
  ORDER BY total_citas DESC, veterinario ASC
`;

// 4. GROUP BY + HAVING
// Pregunta: ¿Qué veterinarios han atendido más de cinco citas médicas?
export const VETERINARIOS_CON_MAS_DE_CINCO_CITAS = `
  SELECT
      v.id AS id_veterinario,
      v.first_name || ' ' || v.last_name AS veterinario,
      s.name AS especialidad,
      COUNT(a.id) AS cantidad_citas
  FROM vetcare.veterinarians v
  INNER JOIN vetcare.specialties s ON v.specialty_id = s.id
  INNER JOIN vetcare.appointments a ON v.id = a.veterinarian_id
  GROUP BY v.id, v.first_name, v.last_name, s.name
  HAVING COUNT(a.id) > 5
  ORDER BY cantidad_citas DESC
`;
