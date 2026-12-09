/**
 * SQL de los reportes de mascotas (vetcare.pets).
 * Son consultas fijas, sin parámetros del usuario, por lo que no hay concatenación de texto.
 */

/**
 * Reporte 1: INNER JOIN de 4 tablas.
 * Pregunta: ¿Qué mascotas tiene cada cliente, indicando su raza, especie, sexo y peso en kilogramos?
 */
export const MASCOTAS_POR_CLIENTE = `
  SELECT
      mascota.id AS id_mascota,
      mascota.name AS mascota,
      especie.name AS especie,
      raza.name AS raza,
      mascota.sex AS sexo,
      mascota.weight_kg AS peso_kg,
      cliente.first_name || ' ' || cliente.last_name AS dueno,
      cliente.phone AS telefono_dueno
  FROM vetcare.pets mascota
  INNER JOIN vetcare.clients cliente ON mascota.client_id = cliente.id
  INNER JOIN vetcare.breeds raza ON mascota.breed_id = raza.id
  INNER JOIN vetcare.species especie ON raza.species_id = especie.id
  ORDER BY dueno ASC, mascota.name ASC
`;

/**
 * Reporte 2: LEFT JOIN.
 * Pregunta: ¿Qué mascotas registradas en la clínica nunca han tenido una cita médica?
 */
export const MASCOTAS_SIN_CITAS = `
  SELECT
      mascota.id AS id_mascota,
      mascota.name AS mascota,
      especie.name AS especie,
      raza.name AS raza,
      cliente.first_name || ' ' || cliente.last_name AS dueno,
      cliente.phone AS telefono_dueno
  FROM vetcare.pets mascota
  INNER JOIN vetcare.clients cliente ON mascota.client_id = cliente.id
  INNER JOIN vetcare.breeds raza ON mascota.breed_id = raza.id
  INNER JOIN vetcare.species especie ON raza.species_id = especie.id
  LEFT JOIN vetcare.appointments cita ON mascota.id = cita.pet_id
  WHERE cita.id IS NULL
  ORDER BY mascota.name ASC
`;

/**
 * Reporte 3: funciones de agregación (COUNT, AVG, MIN, MAX) + GROUP BY.
 * Pregunta: ¿Cuántas mascotas hay por especie y cuál es su peso promedio, mínimo y máximo?
 */
export const MASCOTAS_POR_ESPECIE = `
  SELECT
      especie.name AS especie,
      COUNT(mascota.id) AS total_mascotas,
      ROUND(AVG(mascota.weight_kg), 2) AS peso_promedio_kg,
      MIN(mascota.weight_kg) AS peso_minimo_kg,
      MAX(mascota.weight_kg) AS peso_maximo_kg
  FROM vetcare.species especie
  INNER JOIN vetcare.breeds raza ON especie.id = raza.species_id
  INNER JOIN vetcare.pets mascota ON raza.id = mascota.breed_id
  GROUP BY especie.id, especie.name
  ORDER BY total_mascotas DESC
`;

/**
 * Reporte 4: GROUP BY + HAVING.
 * Pregunta: ¿Qué clientes tienen más de una mascota registrada y cuántas tienen en total?
 */
export const CLIENTES_CON_VARIAS_MASCOTAS = `
  SELECT
      cliente.document_number AS documento,
      cliente.first_name || ' ' || cliente.last_name AS cliente,
      cliente.phone AS telefono,
      COUNT(mascota.id) AS cantidad_mascotas
  FROM vetcare.clients cliente
  INNER JOIN vetcare.pets mascota ON cliente.id = mascota.client_id
  GROUP BY cliente.id, cliente.document_number, cliente.first_name, cliente.last_name, cliente.phone
  HAVING COUNT(mascota.id) > 1
  ORDER BY cantidad_mascotas DESC, cliente ASC
`;