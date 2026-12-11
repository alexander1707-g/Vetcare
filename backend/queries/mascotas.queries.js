/**
 * SQL del CRUD de mascotas (vetcare.pets).
 * Son consultas fijas: los valores del usuario siempre viajan como parámetros ($1, $2...),
 * nunca se concatenan dentro del texto SQL.
 */

/**
 * Base para leer mascotas: une cada una con su cliente, raza y especie.
 * Fecha como texto AAAA-MM-DD y peso como número para que el JSON salga limpio.
 */
const SELECT_MASCOTA = `
  SELECT
      p.id,
      p.client_id,
      c.first_name || ' ' || c.last_name AS client_name,
      p.breed_id,
      b.name AS breed,
      sp.name AS species,
      p.name,
      p.sex,
      TO_CHAR(p.birth_date, 'YYYY-MM-DD') AS birth_date,
      CAST(p.weight_kg AS FLOAT8) AS weight_kg,
      p.color,
      p.is_active,
      p.created_at
  FROM vetcare.pets p
  INNER JOIN vetcare.clients c ON p.client_id = c.id
  INNER JOIN vetcare.breeds b ON p.breed_id = b.id
  INNER JOIN vetcare.species sp ON b.species_id = sp.id
`;

/** Lista todas las mascotas, la más reciente primero. */
export const LISTAR_MASCOTAS = `${SELECT_MASCOTA} ORDER BY p.id DESC`;

/** Busca una mascota por id. Parámetros: $1 = id. */
export const OBTENER_MASCOTA = `${SELECT_MASCOTA} WHERE p.id = $1`;

/** Comprueba que exista un cliente. Parámetros: $1 = id del cliente. */
export const EXISTE_CLIENTE = `SELECT 1 FROM vetcare.clients WHERE id = $1`;

/** Comprueba que exista una raza. Parámetros: $1 = id de la raza. */
export const EXISTE_RAZA = `SELECT 1 FROM vetcare.breeds WHERE id = $1`;

/** Busca una especie sin distinguir mayúsculas. Parámetros: $1 = nombre. */
export const BUSCAR_ESPECIE = `SELECT id FROM vetcare.species WHERE LOWER(name) = LOWER($1) LIMIT 1`;

/** Crea una especie. Parámetros: $1 = nombre. */
export const INSERTAR_ESPECIE = `
  INSERT INTO vetcare.species (name) VALUES ($1)
  ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
  RETURNING id
`;

/** Busca una raza de una especie. Parámetros: $1 = id de la especie, $2 = nombre. */
export const BUSCAR_RAZA = `SELECT id FROM vetcare.breeds WHERE species_id = $1 AND LOWER(name) = LOWER($2) LIMIT 1`;

/** Crea una raza. Parámetros: $1 = id de la especie, $2 = nombre. */
export const INSERTAR_RAZA = `
  INSERT INTO vetcare.breeds (species_id, name) VALUES ($1, $2)
  ON CONFLICT (species_id, name) DO UPDATE SET name = EXCLUDED.name
  RETURNING id
`;

/**
 * Crea una mascota y devuelve su id.
 * Parámetros: $1 client_id, $2 breed_id, $3 name, $4 sex, $5 birth_date,
 * $6 weight_kg, $7 color, $8 is_active (si es null queda activa).
 */
export const INSERTAR_MASCOTA = `
  INSERT INTO vetcare.pets (client_id, breed_id, name, sex, birth_date, weight_kg, color, is_active)
  VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, TRUE))
  RETURNING id
`;

/**
 * Actualiza una mascota y devuelve su id (no devuelve nada si no existe).
 * Parámetros: del $1 al $8 igual que INSERTAR_MASCOTA (con is_active en null conserva
 * el valor actual) y $9 = id de la mascota.
 */
export const ACTUALIZAR_MASCOTA = `
  UPDATE vetcare.pets
  SET client_id  = $1,
      breed_id   = $2,
      name       = $3,
      sex        = $4,
      birth_date = $5,
      weight_kg  = $6,
      color      = $7,
      is_active  = COALESCE($8, is_active)
  WHERE id = $9
  RETURNING id
`;

/** Elimina una mascota y devuelve su id (no devuelve nada si no existe). Parámetros: $1 = id. */
export const ELIMINAR_MASCOTA = `DELETE FROM vetcare.pets WHERE id = $1 RETURNING id`;
