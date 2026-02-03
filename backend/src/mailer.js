import nodemailer from 'nodemailer';

export async function sendMail({ to, subject, html, text }) {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
  const secure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || 'QuizMaster AI <noreply@quizmaster.ai>';

  if (!host || !user || !pass) {
    return { configured: false, sent: false };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  await transporter.sendMail({ from, to, subject, html, text });
  return { configured: true, sent: true };
}
