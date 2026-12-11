 // Condición común del listado y del conteo: búsqueda por texto y por estado.
 //   $1 = texto (vacío = sin filtro), $2 = estado (true / false / null = todos)
 const FILTRO_VETERINARIOS = `
 WHERE (
     $1::text = ''
     OR CONCAT_WS(' ', T1.first_name, T1.last_name) ILIKE '%' || $1::text || '%'
     OR T1.document_number ILIKE '%' || $1::text || '%'
     OR T1.professional_card ILIKE '%' || $1::text || '%'
     OR T1.email ILIKE '%' || $1::text || '%'
     OR T2.name ILIKE '%' || $1::text || '%'
 )
 AND ($2::boolean IS NULL OR T1.is_active = $2)
 `;

 // 1. LISTAR VETERINARIOS (uno por fila, el más reciente primero)
 //   $1 = texto, $2 = estado, $3 = límite, $4 = desplazamiento
 export const LISTAR_VETERINARIOS = `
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

 INNER JOIN vetcare.specialties AS T2
     ON T1.specialty_id = T2.id
 ${FILTRO_VETERINARIOS}
 ORDER BY T1.id DESC

 LIMIT $3 OFFSET $4
 `;


 // 1b. CONTAR VETERINARIOS DEL LISTADO ($1 = texto, $2 = estado)
 export const CONTAR_VETERINARIOS = `
 SELECT
     COUNT(*) AS total

 FROM vetcare.veterinarians AS T1

 INNER JOIN vetcare.specialties AS T2
     ON T1.specialty_id = T2.id
 ${FILTRO_VETERINARIOS}
 `;


 // 1c. RESUMEN PARA LAS ESTADÍSTICAS (sin parámetros)
 export const RESUMEN_VETERINARIOS = `
 SELECT
     COUNT(*)::int AS total,
     COUNT(*) FILTER (WHERE T1.is_active)::int AS activos,
     COUNT(*) FILTER (WHERE NOT T1.is_active)::int AS inactivos,
     COUNT(DISTINCT T1.specialty_id)::int AS especialidades,
     EXTRACT(YEAR FROM MIN(T1.hire_date))::int AS primer_anio

 FROM vetcare.veterinarians AS T1
 `;

 // 1d. VETERINARIOS POR ESPECIALIDAD (para el gráfico de barras)
 export const VETERINARIOS_POR_ESPECIALIDAD = `
 SELECT
     T2.name AS specialty,
     COUNT(*)::int AS total

 FROM vetcare.veterinarians AS T1

 INNER JOIN vetcare.specialties AS T2
     ON T1.specialty_id = T2.id

 GROUP BY T2.id, T2.name

 ORDER BY total DESC, T2.name ASC
 `;


 // 2. OBTENER UN VETERINARIO POR ID
 export const OBTENER_VETERINARIO = `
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

 INNER JOIN vetcare.specialties AS T2
     ON T1.specialty_id = T2.id

 WHERE T1.id = $1
 `;

 // 3. CREAR VETERINARIO
 export const CREAR_VETERINARIO = `
 INSERT INTO vetcare.veterinarians (
     specialty_id,
     document_number,
     professional_card,
     first_name,
     last_name,
     phone,
     email,
     hire_date,
     is_active
 )

 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)

 RETURNING id
 `;


 // 4. ACTUALIZAR VETERINARIO
 export const EDITAR_VETERINARIO = `
 UPDATE vetcare.veterinarians

 SET
     specialty_id = $1,
     document_number = $2,
     professional_card = $3,
     first_name = $4,
     last_name = $5,
     phone = $6,
     email = $7,
     hire_date = $8,
     is_active = COALESCE($9::boolean, is_active)

 WHERE id = $10

 RETURNING id
 `;


 // 5. DESACTIVAR VETERINARIO
 export const DESACTIVAR_VETERINARIO = `
 UPDATE vetcare.veterinarians

 SET is_active = FALSE

 WHERE id = $1

 RETURNING id
 `;

 // 5b. ACTIVAR VETERINARIO
 export const ACTIVAR_VETERINARIO = `
 UPDATE vetcare.veterinarians

 SET is_active = TRUE

 WHERE id = $1

 RETURNING id
 `;


 // 6. LISTAR ESPECIALIDADES
 export const LISTAR_ESPECIALIDADES = `
 SELECT
     T1.id AS id,
     T1.name AS name

 FROM vetcare.specialties AS T1

 ORDER BY T1.name ASC
 `;
