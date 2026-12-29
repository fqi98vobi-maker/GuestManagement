import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Admin } from '../../models.js';
import { requireOwner } from '../../auth.js';
import { str } from '../../validation.js';
import { fail } from '../../http.js';

export const router = Router();

router.get('/users', requireOwner, async (req, res) =>
  res.json(await Admin.find().sort('createdAt').select('name email photo key').lean()),
);
router.post('/users', requireOwner, async (req, res) => {
  const { name, email, password } = req.body ?? {};
  const mail = str(email) && email.trim().toLowerCase();
  if (!str(name) || !mail || !/^\S+@\S+\.\S+$/.test(mail) || typeof password !== 'string' || password.length < 10 || Buffer.byteLength(password) > 72)
    return fail(res, 400, 'INVALID_INPUT');
  if (await Admin.exists({ email: mail })) return fail(res, 409, 'DUPLICATE');
  await Admin.create({ key: `staff:${randomUUID()}`, name, email: mail, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).end();
});
router.delete('/users/:id', requireOwner, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, 'INVALID_INPUT');
  await Admin.deleteOne({ _id: req.params.id, key: { $ne: 'super' } }); // Delete the admin (key 'super') cannot be deleted
  res.status(204).end();
});
