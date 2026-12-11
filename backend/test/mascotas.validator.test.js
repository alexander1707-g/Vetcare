import test from 'node:test';
import assert from 'node:assert/strict';
import { validarMascota, aEnteroPositivo } from '../validators/mascotas.validator.js';

const base = { name: 'Luna', sex: 'Hembra', client_id: 10 };

test('acepta la raza por id (lo que envía el formulario)', () => {
  const { errores, datos } = validarMascota({ ...base, breed_id: 5 });
  assert.deepEqual(errores, []);
  assert.equal(datos.breed_id, 5);
});

test('acepta la raza por nombres (species + breed)', () => {
  const { errores, datos } = validarMascota({ ...base, species: ' Perro ', breed: 'Beagle' });
  assert.deepEqual(errores, []);
  assert.equal(datos.breed_id, null);
  assert.equal(datos.species, 'Perro');
  assert.equal(datos.breed, 'Beagle');
});

test('rechaza si no llega ninguna raza', () => {
  const { errores, datos } = validarMascota(base);
  assert.equal(datos, null);
  assert.equal(errores.length, 2);
});

test('rechaza un breed_id que no es un entero positivo', () => {
  for (const malo of ['abc', 0, -1, 1.5, 99999999999]) {
    const { errores } = validarMascota({ ...base, breed_id: malo });
    assert.ok(errores.some((e) => e.includes('breed_id')), `debía rechazar ${malo}`);
  }
});

test('rechaza datos básicos inválidos', () => {
  assert.ok(validarMascota({ ...base, breed_id: 1, name: '' }).errores.length > 0);
  assert.ok(validarMascota({ ...base, breed_id: 1, name: 'a'.repeat(61) }).errores.length > 0);
  assert.ok(validarMascota({ ...base, breed_id: 1, sex: 'Otro' }).errores.length > 0);
  assert.ok(validarMascota({ ...base, breed_id: 1, client_id: 'x' }).errores.length > 0);
  assert.ok(validarMascota([]).errores.length > 0);
  assert.ok(validarMascota(null).errores.length > 0);
});

test('valida fecha de nacimiento, peso, color y estado', () => {
  const ok = { ...base, breed_id: 1 };
  assert.deepEqual(validarMascota({ ...ok, birth_date: '2024-02-29' }).errores, []);
  assert.ok(validarMascota({ ...ok, birth_date: '2024-02-31' }).errores.length > 0);
  assert.ok(validarMascota({ ...ok, birth_date: '2999-01-01' }).errores.length > 0);
  assert.ok(validarMascota({ ...ok, birth_date: '1850-01-01' }).errores.length > 0);
  assert.ok(validarMascota({ ...ok, weight_kg: 0 }).errores.length > 0);
  assert.ok(validarMascota({ ...ok, weight_kg: 1000 }).errores.length > 0);
  assert.deepEqual(validarMascota({ ...ok, weight_kg: '2.5' }).errores, []);
  assert.ok(validarMascota({ ...ok, color: 'c'.repeat(41) }).errores.length > 0);
  assert.ok(validarMascota({ ...ok, is_active: 'si' }).errores.length > 0);
});

test('aEnteroPositivo', () => {
  assert.equal(aEnteroPositivo('7'), 7);
  assert.equal(aEnteroPositivo(7), 7);
  assert.equal(aEnteroPositivo('7.5'), null);
  assert.equal(aEnteroPositivo(''), null);
  assert.equal(aEnteroPositivo(0), null);
});
