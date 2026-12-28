// 관리자 생성 및 비밀번호 재설정
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Admin } from './models.js';
const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD: pw } = process.env;
if (!ADMIN_EMAIL || !pw || pw.length < 10 || Buffer.byteLength(pw) > 72)
  throw new Error('ADMIN_EMAIL, ADMIN_PASSWORD(10자 이상) 필요');
await mongoose.connect(MONGO_URI);
await Admin.findOneAndUpdate(
  { key: 'super' },
  {
    $set: {
      name: ADMIN_NAME || 'Admin',
      email: ADMIN_EMAIL.toLowerCase(),
      passwordHash: await bcrypt.hash(pw, 12),
    },
    $inc: { passwordVersion: 1 },
  },
  { upsert: true },
);
console.log('관리자 계정 저장 완료');
await mongoose.disconnect();
