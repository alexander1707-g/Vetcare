import test from 'node:test';
import assert from 'node:assert/strict';
import { validarVeterinario } from '../utils/validarVeterinario.js';

const valido = {
  specialty_id: 1, document_number: 'CC-123456', professional_card: 'TP-1234',
  first_name: 'Laura', last_name: 'Gómez', phone: '3001234567',
  email: 'Laura@Correo.com', hire_date: '2020-05-10', is_active: true,
};

test('acepta un veterinario válido y normaliza el correo', () => {
  const { errores, datos } = validarVeterinario(valido);
  assert.deepEqual(errores, {});
  assert.equal(datos.email, 'laura@correo.com');
});

test('marca cada campo inválido', () => {
  const casos = {
    specialty_id: { specialty_id: null },
    document_number: { document_number: '123' },
    professional_card: { professional_card: '' },
    first_name: { first_name: 'Ana123' },
    last_name: { last_name: '' },
    phone: { phone: 'abc' },
    email: { email: 'sin-arroba' },
    hire_date: { hire_date: '2999-01-01' },
  };
  for (const [campo, cambio] of Object.entries(casos)) {
    const { errores } = validarVeterinario({ ...valido, ...cambio });
    assert.ok(errores[campo], `debía rechazar ${campo}`);
  }
});

test('rechaza fechas de contratación imposibles o demasiado antiguas', () => {
  assert.ok(validarVeterinario({ ...valido, hire_date: '2024-02-31' }).errores.hire_date);
  assert.ok(validarVeterinario({ ...valido, hire_date: '1800-01-01' }).errores.hire_date);
});

test('rechaza un cuerpo que no es un objeto', () => {
  assert.ok(validarVeterinario([]).errores.cuerpo);
  assert.ok(validarVeterinario(null).errores.cuerpo);
});
