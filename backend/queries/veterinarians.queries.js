import { query } from '../db.js';

// Lista los veterinarios junto con el nombre de su especialidad
export const listarVeterinarios = async () => {
  return await query(`
    SELECT
      v.id,
      v.specialty_id,
      v.document_number,
      v.professional_card,
      v.first_name,
      v.last_name,
      v.phone,
      v.email,
      v.hire_date,
      v.is_active,
      s.name AS specialty
    FROM vetcare.veterinarians v
    INNER JOIN vetcare.specialties s
      ON v.specialty_id = s.id
    ORDER BY v.id ASC
  `);
};