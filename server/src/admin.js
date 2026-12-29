// Create the admin account and reset its password
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Admin } from './models.js';
const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD: pw } = process.env;
if (!ADMIN_EMAIL || !pw || pw.length < 10 || Buffer.byteLength(pw) > 72)
  throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) are required');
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
console.log('Admin account saved');
await mongoose.disconnect();
