import test from 'node:test';
import assert from 'node:assert/strict';
import { autorizarRol } from '../middleware/roles.middleware.js';

const response = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('denies a normal user from admin-only actions with 403', () => {
  const res = response();
  let continued = false;
  autorizarRol('admin')({ usuario: { role: 'user' } }, res, () => { continued = true; });

  assert.equal(res.statusCode, 403);
  assert.equal(continued, false);
});

test('allows an administrator to continue', () => {
  const res = response();
  let continued = false;
  autorizarRol('admin')({ usuario: { role: 'admin' } }, res, () => { continued = true; });

  assert.equal(res.statusCode, null);
  assert.equal(continued, true);
});

test('denies requests without an authenticated user', () => {
  const res = response();
  let continued = false;
  autorizarRol('admin')({}, res, () => { continued = true; });

  assert.equal(res.statusCode, 403);
  assert.equal(continued, false);
});
