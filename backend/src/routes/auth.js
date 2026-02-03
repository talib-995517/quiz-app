import express from 'express';
import bcrypt from 'bcryptjs';

import { Teacher } from '../models/Teacher.js';
import { PasswordReset } from '../models/PasswordReset.js';
import { signToken, requireAuth } from '../auth.js';
import { httpError } from '../utils/httpError.js';
import { sendMail } from '../mailer.js';
import { toClientId } from '../utils/serialize.js';

export const authRouter = express.Router();

authRouter.post('/login', async (req, res, next) => {
  try {
    const { adminId, password } = req.body || {};

    if (!adminId || !password) {
      throw httpError(400, 'adminId and password are required');
    }

    const teacher = await Teacher.findOne({ adminId });
    if (!teacher) {
      throw httpError(401, 'Invalid credentials');
    }

    const ok = await bcrypt.compare(password, teacher.passwordHash);
    if (!ok) {
      throw httpError(401, 'Invalid credentials');
    }

    const token = signToken({ teacherId: String(teacher._id), adminId: teacher.adminId });

    const teacherObj = toClientId(teacher);
    delete teacherObj.passwordHash;

    res.json({ token, teacher: teacherObj });
  } catch (e) {
    next(e);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const teacher = await Teacher.findById(req.auth.teacherId);
    if (!teacher) {
      throw httpError(401, 'Invalid token');
    }

    const teacherObj = toClientId(teacher);
    delete teacherObj.passwordHash;

    res.json({ teacher: teacherObj });
  } catch (e) {
    next(e);
  }
});

authRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      throw httpError(400, 'currentPassword and newPassword are required');
    }

    if (String(newPassword).length < 6) {
      throw httpError(400, 'Password must be at least 6 characters long');
    }

    const teacher = await Teacher.findById(req.auth.teacherId);
    if (!teacher) {
      throw httpError(401, 'Invalid token');
    }

    const ok = await bcrypt.compare(currentPassword, teacher.passwordHash);
    if (!ok) {
      throw httpError(400, 'Current password is incorrect');
    }

    teacher.passwordHash = await bcrypt.hash(newPassword, 10);
    await teacher.save();

    res.json({ success: true });
  } catch (e) {
    next(e);
  }
});

authRouter.post('/request-password-reset', async (req, res, next) => {
  try {
    const { adminId, email } = req.body || {};

    if (!adminId || !email) {
      throw httpError(400, 'adminId and email are required');
    }

    const teacher = await Teacher.findOne({ adminId });
    if (!teacher) {
      throw httpError(404, 'Admin ID not found');
    }

    if (String(teacher.email).toLowerCase() !== String(email).toLowerCase()) {
      throw httpError(400, 'Email does not match our records');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await PasswordReset.create({ teacherId: teacher._id, codeHash, expiresAt });

    const subject = 'QuizMaster AI - Password Reset OTP';
    const text = `Your OTP is: ${otp}. It expires in 15 minutes.`;
    const html = `<p>Your OTP is: <strong>${otp}</strong></p><p>It expires in 15 minutes.</p>`;

    const mailResult = await sendMail({ to: teacher.email, subject, html, text });

    const devReturnOtp = String(process.env.DEV_RETURN_OTP || 'false').toLowerCase() === 'true';

    res.json({
      success: true,
      emailConfigured: mailResult.configured,
      emailSent: mailResult.sent,
      otp: devReturnOtp ? otp : undefined,
    });
  } catch (e) {
    next(e);
  }
});

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const { adminId, code, newPassword } = req.body || {};

    if (!adminId || !code || !newPassword) {
      throw httpError(400, 'adminId, code, and newPassword are required');
    }

    if (String(newPassword).length < 6) {
      throw httpError(400, 'Password must be at least 6 characters long');
    }

    const teacher = await Teacher.findOne({ adminId });
    if (!teacher) {
      throw httpError(404, 'Admin ID not found');
    }

    const reset = await PasswordReset.findOne({
      teacherId: teacher._id,
      usedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!reset) {
      throw httpError(400, 'Invalid or expired verification code');
    }

    const ok = await bcrypt.compare(String(code), reset.codeHash);
    if (!ok) {
      throw httpError(400, 'Invalid or expired verification code');
    }

    teacher.passwordHash = await bcrypt.hash(newPassword, 10);
    await teacher.save();

    reset.usedAt = new Date();
    await reset.save();

    res.json({ success: true });
  } catch (e) {
    next(e);
  }
});
