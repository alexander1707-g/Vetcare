// SQL de los reportes de mascotas (pets). Cada consulta es una constante,
// escrita a mano. No reciben parámetros del usuario, por lo que no hay
// concatenación de texto.

// 1. JOIN de 3 o más tablas
// Pregunta: ¿Qué mascotas tiene cada cliente, indicando su raza, especie,
// sexo y peso en kilogramos?
export const MASCOTAS_POR_CLIENTE = `
  SELECT
      p.id AS id_mascota,
      p.name AS mascota,
      sp.name AS especie,
      b.name AS raza,
      p.sex AS sexo,
      p.weight_kg AS peso_kg,
      c.first_name || ' ' || c.last_name AS dueno,
      c.phone AS telefono_dueno
  FROM vetcare.pets p
  INNER JOIN vetcare.clients c ON p.client_id = c.id
  INNER JOIN vetcare.breeds b ON p.breed_id = b.id
  INNER JOIN vetcare.species sp ON b.species_id = sp.id
  ORDER BY dueno ASC, p.name ASC
`;

// 2. LEFT JOIN
// Pregunta: ¿Qué mascotas registradas en la clínica nunca han tenido una cita médica?
export const MASCOTAS_SIN_CITAS = `
  SELECT
      p.id AS id_mascota,
      p.name AS mascota,
      sp.name AS especie,
      b.name AS raza,
      c.first_name || ' ' || c.last_name AS dueno,
      c.phone AS telefono_dueno
  FROM vetcare.pets p
  INNER JOIN vetcare.clients c ON p.client_id = c.id
  INNER JOIN vetcare.breeds b ON p.breed_id = b.id
  INNER JOIN vetcare.species sp ON b.species_id = sp.id
  LEFT JOIN vetcare.appointments a ON p.id = a.pet_id
  WHERE a.id IS NULL
  ORDER BY p.name ASC
`;

// 3. Función de agregación + GROUP BY
// Pregunta: ¿Cuántas mascotas hay por especie y cuál es su peso promedio, mínimo y máximo?
export const MASCOTAS_POR_ESPECIE = `
  SELECT
      sp.name AS especie,
      COUNT(p.id) AS total_mascotas,
      ROUND(AVG(p.weight_kg), 2) AS peso_promedio_kg,
      MIN(p.weight_kg) AS peso_minimo_kg,
      MAX(p.weight_kg) AS peso_maximo_kg
  FROM vetcare.species sp
  INNER JOIN vetcare.breeds b ON sp.id = b.species_id
  INNER JOIN vetcare.pets p ON b.id = p.breed_id
  GROUP BY sp.id, sp.name
  ORDER BY total_mascotas DESC
`;

// 4. GROUP BY + HAVING
// Pregunta: ¿Qué clientes tienen más de una mascota registrada y cuántas tienen en total?
export const CLIENTES_CON_VARIAS_MASCOTAS = `
  SELECT
      c.document_number AS documento,
      c.first_name || ' ' || c.last_name AS cliente,
      c.phone AS telefono,
      COUNT(p.id) AS cantidad_mascotas
  FROM vetcare.clients c
  INNER JOIN vetcare.pets p ON c.id = p.client_id
  GROUP BY c.id, c.document_number, c.first_name, c.last_name, c.phone
  HAVING COUNT(p.id) > 1
  ORDER BY cantidad_mascotas DESC, cliente ASC
`;
