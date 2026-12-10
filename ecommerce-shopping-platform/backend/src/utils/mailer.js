const nodemailer = require('nodemailer');
const env = require('../config/env');

const outbox = []; // development only, newest first
let transporter;

const getTransport = async () => {
  if (transporter) return transporter;
  if (env.emailMode === 'smtp') {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
  } else if (env.emailMode === 'ethereal') {
    const acc = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: acc.smtp.host,
      port: acc.smtp.port,
      secure: acc.smtp.secure,
      auth: { user: acc.user, pass: acc.pass },
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
};

// Never throws, so an email problem can't break the main request
exports.send = async ({ to, subject, text, type, meta }) => {
  if (env.nodeEnv !== 'production') {
    outbox.unshift({ to, subject, type, text, meta, at: new Date() });
    if (outbox.length > 200) outbox.pop();
  }
  try {
    const info = await (await getTransport()).sendMail({ from: env.emailFrom, to, subject, text });
    if (env.emailMode === 'console') {
      console.log(`\n[EMAIL] To: ${to}\n[EMAIL] Subject: ${subject}`);
      if (env.nodeEnv !== 'production') console.log(`${text}\n`);
    } else if (env.emailMode === 'ethereal') {
      console.log(`[EMAIL] Preview: ${nodemailer.getTestMessageUrl(info)}`);
    }
  } catch (err) {
    console.error('[EMAIL] Failed to send:', err.message);
  }
};

exports.getOutbox = (email, limit = 10) => outbox.filter((m) => m.to === email).slice(0, limit);