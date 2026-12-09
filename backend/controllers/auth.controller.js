import jwt from 'jsonwebtoken';
import config from '../config.js';
import {
  actualizarPerfil,
  buscarUsuarioPorEmail,
  crearUsuario,
  establecerUsuarioActivo,
  listarUsuarios,
  revocarSesiones,
  verificarPassword,
} from '../models/auth.model.js';
import { validarLongitudContrasena } from '../validators/contrasena.validator.js';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LONGITUD_MAX_BYTES_PASSWORD = 72;

const validarCuenta = ({ name, email, password }, requierePassword = true) => {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
    return 'El nombre debe tener entre 2 y 120 caracteres';
  }
  if (typeof email !== 'string' || email.trim().length > 180 || !EMAIL_VALIDO.test(email.trim())) {
    return 'Ingresa un correo válido de hasta 180 caracteres';
  }
  if (requierePassword) {
    const errorContrasena = validarLongitudContrasena(password);
    if (errorContrasena) return errorContrasena;
  }
  if (typeof password === 'string' && password && Buffer.byteLength(password, 'utf8') > LONGITUD_MAX_BYTES_PASSWORD) {
    return 'La contraseña no puede superar 72 bytes';
  }
  return null;
};

const tokenPara = (usuario) => jwt.sign(
  { ver: Number(usuario.token_version || 0) },
  config.auth.jwtSecret,
  { subject: String(usuario.id), expiresIn: config.auth.jwtExpiresIn }
);

const responderErrorInterno = (res, accion, error) => {
  console.error(`${accion}:`, error.message);
  return res.status(500).json({ ok: false, error: 'No se pudo completar la solicitud' });
};

export const iniciarSesion = async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ ok: false, error: 'Correo y contraseña son obligatorios' });
  }
  if (!config.auth.jwtSecret || config.auth.jwtSecret.length < 32) {
    return res.status(503).json({ ok: false, error: 'La autenticación no está configurada correctamente' });
  }

  try {
    const usuario = await buscarUsuarioPorEmail(email);
    if (!usuario || !usuario.is_active || !(await verificarPassword(password, usuario.password_hash))) {
      return res.status(401).json({ ok: false, error: 'Correo o contraseña incorrectos' });
    }
    const { id, email: correo, name, role } = usuario;
    return res.json({
      ok: true,
      token: tokenPara(usuario),
      user: { id, email: correo, name, role },
    });
  } catch (error) {
    return responderErrorInterno(res, 'iniciarSesion', error);
  }
};

export const registrarUsuario = async (req, res) => {
  const cuenta = {
    name: req.body?.name,
    email: typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '',
    password: req.body?.password,
  };
  const errorValidacion = validarCuenta(cuenta);
  if (errorValidacion) return res.status(400).json({ ok: false, error: errorValidacion });

  try {
    const usuario = await crearUsuario({ ...cuenta, name: cuenta.name.trim(), role: 'user' });
    return res.status(201).json({
      ok: true,
      message: 'Cuenta creada. Ya puedes iniciar sesión.',
      user: usuario,
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ ok: false, error: 'Ya existe una cuenta con ese correo' });
    }
    return responderErrorInterno(res, 'registrarUsuario', error);
  }
};

export const obtenerUsuarioActual = (req, res) => {
  res.json({ ok: true, user: req.usuario });
};

export const cerrarSesion = async (req, res) => {
  try {
    await revocarSesiones(req.usuario.id);
    return res.json({ ok: true });
  } catch (error) {
    return responderErrorInterno(res, 'cerrarSesion', error);
  }
};

export const actualizarMiCuenta = async (req, res) => {
  const password = req.body?.password;
  const cuenta = {
    name: req.body?.name,
    email: typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '',
    password: password === undefined || password === '' ? '' : password,
  };
  const errorValidacion = validarCuenta(cuenta, false);
  if (errorValidacion) return res.status(400).json({ ok: false, error: errorValidacion });
  if (cuenta.password && (typeof cuenta.password !== 'string' || cuenta.password.length < 12)) {
    return res.status(400).json({ ok: false, error: 'La nueva contraseña debe tener al menos 12 caracteres' });
  }
  try {
    const usuario = await actualizarPerfil({
      id: req.usuario.id,
      ...cuenta,
      name: cuenta.name.trim(),
    });
    if (!usuario) return res.status(401).json({ ok: false, error: 'La cuenta está inactiva' });
    return res.json({ ok: true, user: usuario });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ ok: false, error: 'Ya existe una cuenta con ese correo' });
    }
    return responderErrorInterno(res, 'actualizarMiCuenta', error);
  }
};

export const registrarAdministrador = async (req, res) => {
  const cuenta = {
    name: req.body?.name,
    email: typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '',
    password: req.body?.password,
  };
  const errorValidacion = validarCuenta(cuenta);
  if (errorValidacion) return res.status(400).json({ ok: false, error: errorValidacion });

  try {
    const usuario = await crearUsuario({ ...cuenta, name: cuenta.name.trim(), role: 'admin' });
    return res.status(201).json({
      ok: true,
      message: 'Administrador creado. Ya puede iniciar sesión.',
      user: usuario,
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ ok: false, error: 'Ya existe una cuenta con ese correo' });
    }
    return responderErrorInterno(res, 'registrarAdministrador', error);
  }
};

export const obtenerUsuarios = async (_req, res) => {
  try {
    const usuarios = await listarUsuarios();
    return res.json({ ok: true, data: usuarios });
  } catch (error) {
    return responderErrorInterno(res, 'obtenerUsuarios', error);
  }
};

export const cambiarEstadoUsuario = async (req, res) => {
  if (typeof req.body?.active !== 'boolean') {
    return res.status(400).json({ ok: false, error: 'active debe ser un valor booleano' });
  }
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ ok: false, error: 'El identificador de usuario no es válido' });
  }

  try {
    const resultado = await establecerUsuarioActivo({
      id,
      activo: req.body.active,
      actorId: req.usuario.id,
    });
    if (resultado.kind === 'not_found') {
      return res.status(404).json({ ok: false, error: 'No se encontró la cuenta' });
    }
    if (resultado.kind === 'self_deactivation') {
      return res.status(403).json({ ok: false, error: 'No puedes desactivar tu propia cuenta' });
    }
    if (resultado.kind === 'last_admin') {
      return res.status(409).json({ ok: false, error: 'Debe quedar al menos un administrador activo' });
    }
    return res.json({ ok: true, user: resultado.usuario });
  } catch (error) {
    return responderErrorInterno(res, 'cambiarEstadoUsuario', error);
  }
};
