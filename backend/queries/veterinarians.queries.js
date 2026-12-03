import { query } from '../db.js';

// Lista los veterinarios con sus citas, la mascota atendida y el cliente dueño.
// Devuelve una fila por cita. Los LEFT JOIN conservan a los veterinarios que
// aún no tienen citas (los campos de cita, mascota y cliente llegan en NULL).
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
      s.name AS specialty,
      a.id AS appointment_id,
      a.scheduled_at,
      a.reason,
      a.status AS appointment_status,
      p.id AS pet_id,
      p.name AS pet_name,
      c.id AS client_id,
      c.first_name AS client_first_name,
      c.last_name AS client_last_name,
      c.phone AS client_phone
    FROM vetcare.veterinarians v
    INNER JOIN vetcare.specialties s
      ON v.specialty_id = s.id
    LEFT JOIN vetcare.appointments a
      ON a.veterinarian_id = v.id
    LEFT JOIN vetcare.pets p
      ON a.pet_id = p.id
    LEFT JOIN vetcare.clients c
      ON p.client_id = c.id
    ORDER BY v.id ASC, a.scheduled_at DESC
  `);
};
