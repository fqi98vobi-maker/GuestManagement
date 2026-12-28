import { Router } from 'express';
import { fail } from '../../http.js';
import mongoose from 'mongoose';
import { Registration, StayLock, AuditLog } from '../../models.js';
import { parse } from '../../validation.js';
import { notify } from '../../services/mail.js';
import { unavailable, queue } from '../../services/availability.js';
import { update, locks } from '../../services/registration.js';

export const router = Router();
const MAX_BULK_CONFIRM = 500;

router.get('/registrations', async (req, res) =>
  res.json(
    await Registration.find()
      .sort('-createdAt')
      .select('-submissionId')
      .populate('guesthouse', 'name')
      .lean(),
  ),
);
router.get('/registrations/pending-count', async (_req, res) =>
  res.json({ count: await Registration.countDocuments({ status: 'pending' }) }),
);
router.patch(
  '/registrations/bulk-confirm',
  queue(async (req, res) => {
    const { ids } = req.body || {};
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > MAX_BULK_CONFIRM ||
      ids.some((id) => typeof id !== 'string' || !mongoose.isValidObjectId(id)) ||
      new Set(ids).size !== ids.length
    )
      return fail(res, 400, 'INVALID_INPUT');
    const docs = await Registration.find({ _id: { $in: ids } });
    if (docs.length !== ids.length) return fail(res, 404, 'NOT_FOUND');
    if (docs.some((doc) => doc.status !== 'pending')) return fail(res, 409, 'LOCKED');
    const byId = new Map(docs.map((doc) => [String(doc._id), doc]));
    const ordered = ids.map((id) => byId.get(id));
    const result = await Registration.updateMany(
      { _id: { $in: ids }, status: 'pending' },
      { $set: { status: 'confirmed' } },
    );
    if (result.modifiedCount !== ids.length) {
      await Registration.updateMany({ _id: { $in: ids }, status: 'confirmed' }, { $set: { status: 'pending' } });
      return fail(res, 409, 'LOCKED');
    }
    await AuditLog.insertMany(
      ordered.map((doc) => ({
        registration: doc._id,
        admin: req.admin._id,
        changes: [{ field: 'status', before: 'pending', after: 'confirmed' }],
      })),
    );
    res.status(204).end();
    ordered.forEach((doc) => notify(doc, 'confirmed'));
  }),
);
router.get('/registrations/:id/logs', async (req, res) =>
  mongoose.isValidObjectId(req.params.id)
    ? res.json(
        await AuditLog.find({ registration: req.params.id })
          .sort('-createdAt')
          .populate('admin', 'name')
          .lean(),
      )
    : fail(res, 400, 'INVALID_INPUT'),
);
router.put('/registrations/:id', async (req, res) => {
  const doc = mongoose.isValidObjectId(req.params.id) && (await Registration.findById(req.params.id));
  if (!doc) return fail(res, 404, 'NOT_FOUND');
  if (doc.status === 'cancelled') return fail(res, 409, 'CANCELLED');
  const d = await parse(req.body, true);
  if (!d) return fail(res, 400, 'INVALID_INPUT');
  if (!(await update(doc, d, req.admin._id))) return fail(res, 409, 'DUPLICATE');
  res.status(204).end();
});
router.patch(
  '/registrations/:id/status',
  queue(async (req, res) => {
    const doc = mongoose.isValidObjectId(req.params.id) && (await Registration.findById(req.params.id));
    if (!doc) return fail(res, 404, 'NOT_FOUND');
    const next = req.body?.status;
    if (!Registration.schema.path('status').enumValues.includes(next)) return fail(res, 400, 'INVALID_INPUT');
    const before = doc.status;
    if (next === before) return res.status(204).end();
    if (next === 'cancelled') await StayLock.deleteMany({ registration: doc._id });
    else if (before === 'cancelled') {
      const no = await unavailable(doc, doc._id);
      if (no) return fail(res, 409, no);
      try {
        await StayLock.insertMany(locks(doc, doc._id));
      } catch (e) {
        await StayLock.deleteMany({ registration: doc._id });
        if (e.code === 11000) return fail(res, 409, 'DUPLICATE');
        throw e;
      }
    }
    await Registration.updateOne({ _id: doc._id }, { status: next });
    await AuditLog.create({ registration: doc._id, admin: req.admin._id, changes: [{ field: 'status', before, after: next }] });
    res.status(204).end();
    notify(doc, next);
  }),
);
router.delete('/registrations/:id', async (req, res) => {
  const id = req.params.id;
  if (!mongoose.isValidObjectId(id)) return fail(res, 400, 'INVALID_INPUT');
  await Promise.all([
    Registration.deleteOne({ _id: id }),
    StayLock.deleteMany({ registration: id }),
    AuditLog.deleteMany({ registration: id }),
  ]);
  res.status(204).end();
});
