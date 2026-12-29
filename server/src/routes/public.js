import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { Guesthouse, Registration, StayLock, Setting } from '../models.js';
import { parse, str, phoneOf } from '../validation.js';
import { quote } from '../services/quote.js';
import { notify } from '../services/mail.js';
import { calendar, withStatus, unavailable, queue } from '../services/availability.js';
import { locks, update } from '../services/registration.js';
import { retentionDays } from '../services/retention.js';

export const pub = Router();

const bad = (res, code = 'INVALID_INPUT', status = 400) => res.status(status).json({ error: code });
const view = async (id) =>
  Registration.findById(id).populate('guesthouse', 'name').select('-submissionId').lean();

pub.get('/guesthouses', async (req, res) => res.json(await Promise.all((await Guesthouse.find().sort('createdAt').lean()).map(withStatus))));
pub.get('/guesthouses/:id', async (req, res) => {
  const g = mongoose.isValidObjectId(req.params.id) && (await Guesthouse.findById(req.params.id).lean());
  g ? res.json(await withStatus(g)) : bad(res, 'NOT_FOUND', 404);
});

pub.get('/guesthouses/:id/availability', async (req, res) => {
  const g = mongoose.isValidObjectId(req.params.id) && (await Guesthouse.findById(req.params.id).lean());
  g ? res.json(await calendar(g)) : bad(res, 'NOT_FOUND', 404);
});

const limit = rateLimit({ windowMs: 15 * 60_000, limit: 30 });

pub.post('/registrations', limit, queue(async (req, res) => {
  const d = await parse(req.body),
    submissionId = req.body?.submissionId;
  if (!d || !str(submissionId)) return bad(res);
  const same = await Registration.findOne({ submissionId, 'representative.email': d.representative.email });
  if (same) return res.json(await view(same.id));
  if (req.body.consent !== true) return bad(res, 'CONSENT');
  const no = await unavailable(d);
  if (no) return bad(res, no, 409);
  const _id = new mongoose.Types.ObjectId();
  try {
    await StayLock.insertMany(locks(d, _id));
    await Registration.create({
      _id,
      ...d,
      submissionId,
      consentAt: new Date(),
      amount: await quote(d),
      number: 'GH-' + randomBytes(5).toString('hex').toUpperCase(),
    });
  } catch (e) {
    await StayLock.deleteMany({ registration: _id });
    if (e.code === 11000) return bad(res, 'DUPLICATE', 409);
    throw e;
  }
  const made = await view(_id);
  res.status(201).json(made);
  notify(made, 'pending');
}));

// When updating, the registration number, email, and phone number must all match
const own = (b) =>
  str(b?.number) &&
  str(b.email) &&
  str(b.phone) &&
  Registration.findOne({
    number: b.number.trim().toUpperCase(),
    'representative.email': b.email.trim().toLowerCase(),
    'representative.phone': phoneOf(b.phone),
  });
pub.post('/registrations/lookup', limit, async (req, res) => {
  const { email, phone } = req.body || {};
  if (!str(email) || !/^\S+@\S+\.\S+$/.test(email.trim()) || !str(phone) || phoneOf(phone).length < 7)
    return bad(res);
  const found = await Registration.find({
    'representative.email': email.trim().toLowerCase(),
    'representative.phone': phoneOf(phone),
  })
    .populate('guesthouse', 'name')
    .select('-submissionId')
    .sort({ createdAt: -1 })
    .lean();
  found.length ? res.json(found) : bad(res, 'NOT_FOUND', 404);
});
pub.put('/registrations', limit, queue(async (req, res) => {
  const doc = await own(req.body?.auth);
  if (!doc) return bad(res, 'NOT_FOUND', 404);
  if (doc.status !== 'pending') return bad(res, doc.status === 'cancelled' ? 'CANCELLED' : 'LOCKED', 409);
  const d = await parse(req.body);
  if (!d) return bad(res);
  const no = await unavailable(d, doc._id);
  if (no) return bad(res, no, 409);
  if (!(await update(doc, d))) return bad(res, 'DUPLICATE', 409);
  await Registration.updateOne({ _id: doc._id }, { status: 'pending' });
  const saved = await view(doc.id);
  res.json(saved);
  notify(saved, 'pending');
}));

pub.get('/settings', async (req, res) => {
  const settings = (await Setting.findOne().lean()) ?? {};
  const { mailFrom, ...publicSettings } = settings;
  res.json({ ...publicSettings, retentionDays: retentionDays() });
});
