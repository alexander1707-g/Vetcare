import jwt from 'jsonwebtoken';
import config from '../config.js';
import {
  actualizarPerfil,
  buscarUsuarioPorEmail,
  confirmarCorreo,
  crearUsuario,
  emitirTokenVerificacion,
  establecerUsuarioActivo,
  listarUsuarios,
  revocarSesiones,
  verificarPassword,
} from '../models/auth.model.js';
import { enviarEnlaceVerificacion } from '../services/correo.service.js';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LONGITUD_MAX_PASSWORD = 72;

const validarCuenta = ({ name, email, password }, requierePassword = true) => {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
    return 'El nombre debe tener entre 2 y 120 caracteres';
  }
  if (typeof email !== 'string' || email.trim().length > 180 || !EMAIL_VALIDO.test(email.trim())) {
    return 'Ingresa un correo válido de hasta 180 caracteres';
  }
  if (requierePassword && (typeof password !== 'string' || password.length < 12)) {
    return 'La contraseña debe tener al menos 12 caracteres';
  }
  if (typeof password === 'string' && password && Buffer.byteLength(password, 'utf8') > LONGITUD_MAX_PASSWORD) {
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
    if (!usuario.email_verified) {
      return res.status(403).json({
        ok: false,
        error: 'Confirma tu correo desde el enlace que enviamos antes de iniciar sesión.',
      });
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
  if (!config.email.enabled) {
    return res.status(503).json({
      ok: false,
      error: 'El servicio de correo no está configurado. No se creó la cuenta; contacta al administrador.',
    });
  }

  try {
    const usuario = await crearUsuario({ ...cuenta, name: cuenta.name.trim(), role: 'user' });
    const errorEnvio = await enviarVerificacion(usuario, res, 'registrarUsuario');
    if (errorEnvio) return errorEnvio;
    return res.status(201).json({
      ok: true,
      message: 'Cuenta creada. Revisa tu correo y confirma el enlace para activarla.',
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ ok: false, error: 'Ya existe una cuenta con ese correo' });
    }
    return responderErrorInterno(res, 'registrarUsuario', error);
  }
};

const enviarVerificacion = async (usuario, res, accion) => {
  const verificacion = await emitirTokenVerificacion(usuario.id);
  if (!verificacion) {
    return responderErrorInterno(res, accion, new Error('No se pudo generar el enlace de verificación'));
  }
  try {
    await enviarEnlaceVerificacion({
      email: verificacion.usuario.email,
      name: verificacion.usuario.name,
      token: verificacion.token,
    });
  } catch (error) {
    console.error(`${accion}: no se pudo enviar el correo:`, error.message);
    return res.status(503).json({
      ok: false,
      error: 'La cuenta quedó pendiente de verificación, pero no se pudo enviar el correo. Solicita reenviar el enlace.',
      requiresVerification: true,
      email: verificacion.usuario.email,
    });
  }
  return null;
};

export const reenviarVerificacion = async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!EMAIL_VALIDO.test(email)) {
    return res.status(400).json({ ok: false, error: 'Ingresa un correo electrónico válido' });
  }
  if (!config.email.enabled) {
    return res.status(503).json({ ok: false, error: 'El servicio de correo no está configurado' });
  }

  try {
    const usuario = await buscarUsuarioPorEmail(email);
    if (usuario && usuario.is_active && !usuario.email_verified) {
      const resultado = await enviarVerificacion(usuario, res, 'reenviarVerificacion');
      if (resultado) return resultado;
    }
    return res.json({
      ok: true,
      message: 'Si la cuenta existe y necesita verificación, enviaremos un nuevo enlace.',
    });
  } catch (error) {
    return responderErrorInterno(res, 'reenviarVerificacion', error);
  }
};

export const verificarCorreo = async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ ok: false, error: 'El enlace de verificación no es válido o expiró' });
  }

  try {
    const usuario = await confirmarCorreo(token);
    if (!usuario) {
      return res.status(400).json({ ok: false, error: 'El enlace de verificación no es válido o expiró' });
    }
    return res.json({
      ok: true,
      message: 'Correo confirmado. Ya puedes iniciar sesión.',
      user: usuario,
    });
  } catch (error) {
    return responderErrorInterno(res, 'verificarCorreo', error);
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
  const cambioCorreo = cuenta.email !== req.usuario.email.toLowerCase();
  if (cambioCorreo && !config.email.enabled) {
    return res.status(503).json({
      ok: false,
      error: 'Configura el servicio de correo antes de cambiar una dirección de correo.',
    });
  }

  try {
    const usuario = await actualizarPerfil({
      id: req.usuario.id,
      ...cuenta,
      name: cuenta.name.trim(),
    });
    if (!usuario) return res.status(401).json({ ok: false, error: 'La cuenta está inactiva' });
    if (cambioCorreo) {
      const errorEnvio = await enviarVerificacion(usuario, res, 'actualizarMiCuenta');
      if (errorEnvio) return errorEnvio;
      return res.json({
        ok: true,
        user: usuario,
        requiresVerification: true,
        message: 'Confirma la nueva dirección desde el enlace enviado. Inicia sesión después de verificarla.',
      });
    }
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
  if (!config.email.enabled) {
    return res.status(503).json({
      ok: false,
      error: 'El servicio de correo no está configurado. No se creó la cuenta.',
    });
  }

  try {
    const usuario = await crearUsuario({ ...cuenta, name: cuenta.name.trim(), role: 'admin' });
    const errorEnvio = await enviarVerificacion(usuario, res, 'registrarAdministrador');
    if (errorEnvio) return errorEnvio;
    return res.status(201).json({
      ok: true,
      message: 'Administrador creado con autorización. Debe confirmar su correo antes de iniciar sesión.',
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
