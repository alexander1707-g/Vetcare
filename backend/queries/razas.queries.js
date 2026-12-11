/**
 * Consultas SQL del catálogo de razas (se usa para llenar el selector del formulario de mascotas).
 */

/** Todas las razas con su especie, ordenadas por especie y luego por nombre. */
export const LISTAR_RAZAS = `
  SELECT
      b.id,
      b.name,
      sp.id   AS species_id,
      sp.name AS species
  FROM vetcare.breeds b
  INNER JOIN vetcare.species sp ON b.species_id = sp.id
  ORDER BY sp.name, b.name
`;
