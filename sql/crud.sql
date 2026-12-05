-- 1. LISTAR veterinarios con sus citas, búsqueda y paginación
--    $1 = texto sin comodines; '' devuelve todos
--    $2 = campo de búsqueda: 'veterinario' o 'cliente'
--    $3 = estado: TRUE = activos, FALSE = inactivos, NULL = todos
--    $4 = filas por página (LIMIT)
--    $5 = desde qué fila empezar (OFFSET)
SELECT
  T1.id AS id,
  T1.specialty_id AS specialty_id,
  T1.document_number AS document_number,
  T1.professional_card AS professional_card,
  T1.first_name AS first_name,
  T1.last_name AS last_name,
  T1.phone AS phone,
  T1.email AS email,
  TO_CHAR(T1.hire_date, 'YYYY-MM-DD') AS hire_date,
  T1.is_active AS is_active,
  T2.name AS specialty,
  T3.id AS appointment_id,
  T3.scheduled_at AS scheduled_at,
  T3.reason AS reason,
  T3.status AS appointment_status,
  T4.id AS pet_id,
  T4.name AS pet_name,
  T5.id AS client_id,
  T5.first_name AS client_first_name,
  T5.last_name AS client_last_name,
  T5.phone AS client_phone
FROM vetcare.veterinarians AS T1
INNER JOIN vetcare.specialties AS T2 ON T1.specialty_id = T2.id
LEFT JOIN vetcare.appointments AS T3 ON T1.id = T3.veterinarian_id
LEFT JOIN vetcare.pets AS T4 ON T3.pet_id = T4.id
LEFT JOIN vetcare.clients AS T5 ON T4.client_id = T5.id
WHERE (
  $1::text = ''
  OR (
    $2::text = 'cliente'
    AND CONCAT_WS(' ', T5.first_name, T5.last_name)
        ILIKE '%' || $1::text || '%'
  )
  OR (
    $2::text = 'veterinario'
    AND (
      CONCAT_WS(' ', T1.first_name, T1.last_name)
          ILIKE '%' || $1::text || '%'
      OR T1.document_number ILIKE '%' || $1::text || '%'
      OR T1.professional_card ILIKE '%' || $1::text || '%'
    )
  )
)
AND ($3::boolean IS NULL OR T1.is_active = $3)
ORDER BY T1.last_name ASC, T1.first_name ASC, T3.scheduled_at DESC, T3.id DESC
LIMIT $4 OFFSET $5;

-- 1b. CONTAR cuántas filas cumplen el mismo filtro (para calcular las páginas)
--     Usa los mismos $1, $2 y $3 que LISTAR_VETERINARIOS.
SELECT COUNT(*) AS total
FROM vetcare.veterinarians AS T1
INNER JOIN vetcare.specialties AS T2 ON T1.specialty_id = T2.id
LEFT JOIN vetcare.appointments AS T3 ON T1.id = T3.veterinarian_id
LEFT JOIN vetcare.pets AS T4 ON T3.pet_id = T4.id
LEFT JOIN vetcare.clients AS T5 ON T4.client_id = T5.id
WHERE (
  $1::text = ''
  OR (
    $2::text = 'cliente'
    AND CONCAT_WS(' ', T5.first_name, T5.last_name)
        ILIKE '%' || $1::text || '%'
  )
  OR (
    $2::text = 'veterinario'
    AND (
      CONCAT_WS(' ', T1.first_name, T1.last_name)
          ILIKE '%' || $1::text || '%'
      OR T1.document_number ILIKE '%' || $1::text || '%'
      OR T1.professional_card ILIKE '%' || $1::text || '%'
    )
  )
)
AND ($3::boolean IS NULL OR T1.is_active = $3);

-- 2. OBTENER UNO por id (para cargar el formulario de edición)
SELECT
  T1.id AS id,
  T1.specialty_id AS specialty_id,
  T1.document_number AS document_number,
  T1.professional_card AS professional_card,
  T1.first_name AS first_name,
  T1.last_name AS last_name,
  T1.phone AS phone,
  T1.email AS email,
  TO_CHAR(T1.hire_date, 'YYYY-MM-DD') AS hire_date,
  T1.is_active AS is_active,
  T2.name AS specialty
FROM vetcare.veterinarians AS T1
INNER JOIN vetcare.specialties AS T2 ON T1.specialty_id = T2.id
WHERE T1.id = $1;

-- 3. CREAR
--    $1 specialty_id, $2 document_number, $3 professional_card,
INSERT INTO vetcare.veterinarians
  (specialty_id, document_number, professional_card, first_name,
   last_name, phone, email, hire_date, is_active)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
RETURNING id;

-- 4. EDITAR
--    $9 = estado opcional; NULL conserva el estado actual
UPDATE vetcare.veterinarians
SET specialty_id = $1,
    document_number = $2,
    professional_card = $3,
    first_name = $4,
    last_name = $5,
    phone = $6,
    email = $7,
    hire_date = $8,
    is_active = COALESCE($9::boolean, is_active)
WHERE id = $10
RETURNING id;

-- 5. DESACTIVAR en lugar de borrar (reto particular del equipo)
UPDATE vetcare.veterinarians
SET is_active = FALSE
WHERE id = $1
RETURNING id;

-- 5b. ACTIVAR de nuevo un veterinario desactivado
UPDATE vetcare.veterinarians
SET is_active = TRUE
WHERE id = $1
RETURNING id;

-- 6. ESPECIALIDADES para la lista desplegable del formulario
SELECT
  T1.id AS id,
  T1.name AS name
FROM vetcare.specialties AS T1
ORDER BY T1.name ASC;
