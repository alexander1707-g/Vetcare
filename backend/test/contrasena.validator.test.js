import test from 'node:test';
import assert from 'node:assert/strict';
import { validarLongitudContrasena } from '../validators/contrasena.validator.js';

test('acepta contraseñas con longitud entre 8 y 20 caracteres, inclusive', () => {
  assert.equal(validarLongitudContrasena('12345678'), null);
  assert.equal(validarLongitudContrasena('12345678901234567890'), null);
});

test('rechaza contraseñas fuera del rango de 8 a 20 caracteres', () => {
  const errorEsperado = 'La contraseña debe tener entre 8 y 20 caracteres';

  assert.equal(validarLongitudContrasena('1234567'), errorEsperado);
  assert.equal(validarLongitudContrasena('123456789012345678901'), errorEsperado);
});
