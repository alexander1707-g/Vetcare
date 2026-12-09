import nodemailer from 'nodemailer';
import config from '../config.js';

const escaparHtml = (texto) => texto.replace(/[&<>"']/g, (caracter) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
})[caracter]);

export const enviarEnlaceVerificacion = async ({ email, name, token }) => {
  if (!config.email.enabled) {
    throw new Error('La configuración SMTP no está completa');
  }

  const transporte = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: {
      user: config.email.user,
      pass: config.email.password,
    },
  });
  const enlace = `${config.email.frontendUrl}/#verificar=${encodeURIComponent(token)}`;

  await transporte.sendMail({
    from: config.email.from,
    to: email,
    subject: 'Confirma tu correo para VetCare',
    text: `Hola ${name}, confirma tu correo abriendo este enlace (válido por 24 horas): ${enlace}`,
    html: `<p>Hola ${escaparHtml(name)},</p>
      <p>Confirma tu correo para activar tu cuenta de VetCare. El enlace es válido por 24 horas.</p>
      <p><a href="${enlace}">Confirmar correo</a></p>`,
  });
};
