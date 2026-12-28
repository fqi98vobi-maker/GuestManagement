import { Registration, StayLock, AuditLog } from '../models.js';

const DAY = 86_400_000;
const MIN_RETENTION_DAYS = 5;

export function retentionDays(value = process.env.RETENTION_DAYS) {
  const configured = value == null ? '' : String(value).trim();
  if (!configured) return 0;
  const days = Number(configured);
  if (!Number.isSafeInteger(days) || (days !== 0 && days < MIN_RETENTION_DAYS))
    throw new Error('RETENTION_DAYS must be 0 or an integer of 5 or more');
  return days;
}

export async function purgeExpiredRegistrations(days, now = new Date()) {
  if (days === 0) return 0;
  if (!Number.isSafeInteger(days) || days < MIN_RETENTION_DAYS)
    throw new RangeError('Retention must be 0 or an integer of 5 or more days');
  const cut = new Date(now.getTime() + 9 * 3_600_000 - days * DAY).toISOString().slice(0, 10);
  const ids = (await Registration.find({ checkOut: { $lt: cut } }).select('_id').lean()).map((r) => r._id);
  if (!ids.length) return 0;
  await StayLock.deleteMany({ registration: { $in: ids } });
  await AuditLog.deleteMany({ registration: { $in: ids } });
  await Registration.deleteMany({ _id: { $in: ids } });
  return ids.length;
}

export function startRetention(days = retentionDays()) {
  if (days === 0) return;
  if (!Number.isSafeInteger(days) || days < MIN_RETENTION_DAYS)
    throw new RangeError('Retention must be 0 or an integer of 5 or more days');
  const safe = async () => {
    try {
      const removed = await purgeExpiredRegistrations(days);
      if (removed) console.log(`Retention removed ${removed} expired registration(s).`);
    } catch (error) {
      console.error('Registration retention failed:', error);
    }
  };
  safe();
  setInterval(safe, 86_400_000).unref();
}
