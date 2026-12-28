import { Router } from 'express';
import { fail } from '../../http.js';
import mongoose from 'mongoose';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { Guesthouse, Registration } from '../../models.js';

export const router = Router();

mkdirSync('uploads', { recursive: true });
const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads',
    filename: (req, f, cb) => cb(null, `${randomUUID()}.${ext[f.mimetype]}`),
  }),
  fileFilter: (req, f, cb) => cb(null, Object.hasOwn(ext, f.mimetype)),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});
const clean = (b) =>
  Object.fromEntries(
    [
      'name',
      'summary',
      'description',
      'guide',
      'address',
      'lat',
      'lng',
      'coverPhoto',
      'facilities',
      'amenities',
      'price',
      'weekendPrice',
      'capacity',
      'openFrom',
      'openTo',
      'closed',
    ]
      .filter((k) => b?.[k] !== undefined)
      .map((k) => [k, b[k]]),
  );
const valid = (d) => typeof d.name?.en === 'string' && d.name.en.trim();

router.post('/uploads', upload.single('photo'), (req, res) =>
  req.file ? res.status(201).json({ path: `/uploads/${req.file.filename}` }) : fail(res, 400, 'INVALID_FILE'),
);
router.post('/guesthouses', async (req, res) => {
  const d = clean(req.body);
  if (!valid(d)) return fail(res, 400, 'INVALID_INPUT');
  res.status(201).json(await Guesthouse.create(d));
});
router.put('/guesthouses/:id', async (req, res) => {
  const d = clean(req.body);
  if (!mongoose.isValidObjectId(req.params.id) || !valid(d)) return fail(res, 400, 'INVALID_INPUT');
  const g = await Guesthouse.findByIdAndUpdate(req.params.id, d, { returnDocument: 'after', runValidators: true });
  g ? res.json(g) : fail(res, 404, 'NOT_FOUND');
});
router.delete('/guesthouses/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, 'INVALID_INPUT');
  if (await Registration.exists({ guesthouse: req.params.id })) return fail(res, 409, 'HAS_REGISTRATIONS');
  await Guesthouse.findByIdAndDelete(req.params.id);
  res.status(204).end();
});
