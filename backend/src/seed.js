import bcrypt from 'bcryptjs';
import { Teacher } from './models/Teacher.js';

export async function seedDefaultTeacher() {
  const adminId = process.env.DEFAULT_TEACHER_ADMIN_ID;
  const email = process.env.DEFAULT_TEACHER_EMAIL;
  const password = process.env.DEFAULT_TEACHER_PASSWORD;
  const name = process.env.DEFAULT_TEACHER_NAME;

  if (!adminId || !email || !password) {
    return;
  }

  const existing = await Teacher.findOne({ adminId });
  if (existing) {
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await Teacher.create({
    adminId,
    email,
    name,
    passwordHash,
  });
}
