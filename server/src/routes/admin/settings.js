import { Router } from 'express';
import { requireOwner } from '../../auth.js';
import { Setting } from '../../models.js';
import { fail } from '../../http.js';

export const router = Router();
const languages = new Set(['en', 'ru', 'zh', 'es', 'fr', 'ja', 'de', 'it', 'pt', 'th', 'vi', 'ar', 'hi']);

router.get('/settings', requireOwner, async (req, res) => {
  const settings = (await Setting.findOne({ key: 'site' }).lean()) ?? {};
  const mailFrom = settings.mailFrom || process.env.MAIL_FROM || '';
  res.json({ ...settings, mailFrom });
});

router.put('/settings', requireOwner, async (req, res) => {
  const { intro, siteName, publicLang, adminLang, mailFrom } = req.body ?? {};
  if (
    (publicLang !== undefined && !languages.has(publicLang)) ||
    (adminLang !== undefined && !languages.has(adminLang))
  )
    return fail(res, 400, 'INVALID_INPUT');
  if (
    mailFrom !== undefined &&
    (typeof mailFrom !== 'string' ||
      mailFrom.length > 254 ||
      (mailFrom.trim() && !/^\S+@\S+\.\S+$/.test(mailFrom.trim())))
  )
    return fail(res, 400, 'INVALID_INPUT');
  const updates = { intro, siteName, publicLang, adminLang };
  if (mailFrom !== undefined) updates.mailFrom = mailFrom.trim().toLowerCase();
  await Setting.findOneAndUpdate(
    { key: 'site' },
    Object.fromEntries(Object.entries(updates).filter(([, v]) => v !== undefined)),
    { upsert: true, runValidators: true },
  );
  res.status(204).end();
});
