import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { Admin } from './models.js';
import { str, photoOk } from './validation.js';

export async function requireAdmin(req, res, next) {
  const admin = req.session.adminId && (await Admin.findById(req.session.adminId));
  if (!admin || admin.passwordVersion !== req.session.pv)
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  req.admin = admin;
  next();
}
const view = (a) => ({ name: a.name, email: a.email, photo: a.photo, owner: a.key === 'super' });
export const requireOwner = (req, res, next) =>
  req.admin.key === 'super' ? next() : res.status(403).json({ error: 'FORBIDDEN' });
const start = (req, admin) =>
  new Promise((ok, fail) =>
    req.session.regenerate((err) => {
      if (err) return fail(err);
      req.session.adminId = admin.id;
      req.session.pv = admin.passwordVersion;
      ok();
    }),
  );

export const auth = Router();
auth.post(
  '/login',
  rateLimit({ windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true }),
  async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string')
      return res.status(400).json({ error: 'INVALID_INPUT' });
    const admin = await Admin.findOne({ email: email.trim().toLowerCase() });
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash)))
      return res.status(401).json({ error: 'BAD_CREDENTIALS' });
    await start(req, admin);
    res.json(view(admin));
  },
);
auth.get('/me', requireAdmin, (req, res) => res.json(view(req.admin)));
auth.post('/logout', (req, res, next) =>
  req.session.destroy((err) => (err ? next(err) : res.clearCookie('sid').status(204).end())),
);
auth.put('/profile', requireAdmin, async (req, res) => {
  const { name, photo } = req.body ?? {};
  if (!str(name) || !photoOk(photo)) return res.status(400).json({ error: 'INVALID_INPUT' });
  req.admin.name = name.trim();
  req.admin.photo = photo || '';
  await req.admin.save();
  res.json(view(req.admin));
});
auth.put('/password', requireAdmin, async (req, res) => {
  const { current, next: pw } = req.body ?? {};
  if (typeof current !== 'string' || typeof pw !== 'string' || pw.length < 10 || Buffer.byteLength(pw) > 72)
    return res.status(400).json({ error: 'INVALID_INPUT' });
  if (!(await bcrypt.compare(current, req.admin.passwordHash)))
    return res.status(400).json({ error: 'BAD_CURRENT_PASSWORD' });
  req.admin.passwordHash = await bcrypt.hash(pw, 12);
  req.admin.passwordVersion += 1; // invalidate other sessions
  await req.admin.save();
  await start(req, req.admin);
  res.status(204).end();
});
