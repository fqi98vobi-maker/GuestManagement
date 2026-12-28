import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
Object.assign(process.env, {
  MONGO_URI: process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/guesthouse_test',
  SESSION_SECRET: 'test',
  CLIENT_ORIGIN: 'http://localhost:5173',
  PORT: '4199',
  RETENTION_DAYS: '5',
  SMTP_URL: '',
  MAIL_FROM: '',
});
await mongoose.connect(process.env.MONGO_URI);
await mongoose.connection.dropDatabase();
await import('../src/index.js');
const { Admin, StayLock, Registration, AuditLog } = await import('../src/models.js');
const { purgeExpiredRegistrations, retentionDays } = await import('../src/services/retention.js');
await Promise.all([Admin.init(), StayLock.init(), Registration.init()]);
await Admin.create({ name: 'T', email: 'a@b.co', passwordHash: await bcrypt.hash('password123456', 4) });
await new Promise((r) => setTimeout(r, 500));
const B = 'http://localhost:4199/api',
  O = 'http://localhost:5173';
let cookie = '',
  fails = 0;
const call = async (p, method = 'GET', body) => {
  const r = await fetch(B + p, {
    method,
    headers: { origin: O, cookie, ...(body && { 'content-type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  const c = r.headers.get('set-cookie');
  if (c) cookie = c.split(';')[0];
  const t = r.headers.get('content-type') || '';
  return { s: r.status, d: t.includes('json') ? await r.json() : await r.arrayBuffer() };
};
const ok = (n, v) => {
  if (!v) fails++;
  console.log(v ? 'PASS' : 'FAIL', n);
};
ok('admin blocked', (await call('/admin/stats')).s === 401);
ok(
  'login',
  (await call('/admin/auth/login', 'POST', { email: 'a@b.co', password: 'password123456' })).s === 200,
);
ok('pending count endpoint', (await call('/admin/registrations/pending-count')).d.count === 0);
const g = await call('/admin/guesthouses', 'POST', { name: { en: 'H/1', zh: '가' } });
ok('create house', g.s === 201);
ok(
  'settings',
  (await call('/admin/settings', 'PUT', {
    siteName: { en: 'S' },
    publicLang: 'zh',
    adminLang: 'en',
    mailFrom: 'noreply@example.com',
  })).s === 204 && (await call('/settings')).d.publicLang === 'zh',
);
const adminSettings = await call('/admin/settings'),
  publicSettings = await call('/settings');
ok('admin sender setting', adminSettings.d.mailFrom === 'noreply@example.com');
ok(
  'sender address is not public',
  !('mailFrom' in publicSettings.d) && !('emailVerificationEnabled' in publicSettings.d),
);
const invalidSender = await call('/admin/settings', 'PUT', { mailFrom: 'not-an-email' });
ok('invalid sender address rejected', invalidSender.s === 400 && invalidSender.d.error === 'INVALID_INPUT');
const day = (n) => new Date(Date.now() + n * 864e5 + 9 * 36e5).toISOString().slice(0, 10);
const base = {
  guesthouse: g.d._id,
  checkIn: day(1),
  checkOut: day(3),
  submissionId: 's1',
  consent: true,
  representative: {
    fullName: 'A',
    email: 'x@y.co',
    phone: '010-1234-5678',
    age: 30,
    gender: 'male',
    nationality: 'KR',
  },
  members: [{ fullName: 'B', age: 5, gender: 'female', nationality: 'KR' }],
};
const r = await call('/registrations', 'POST', base);
ok('registration waits for administrator approval', r.s === 201 && r.d.status === 'pending');
ok(
  'pending count includes new registrations',
  (await call('/admin/registrations/pending-count')).d.count === 1,
);
ok('resubmit same', (await call('/registrations', 'POST', base)).d.number === r.d.number);
ok('overlap rejected', (await call('/registrations', 'POST', { ...base, submissionId: 's2' })).s === 409);
const later = await call('/registrations', 'POST', {
  ...base,
  submissionId: 's3',
  checkIn: day(3),
  checkOut: day(4),
});
ok('later stay ok', later.s === 201);
ok(
  'past rejected',
  (await call('/registrations', 'POST', { ...base, submissionId: 's4', checkIn: day(-2) })).s === 400,
);
ok(
  'lookup wrong phone',
  (await call('/registrations/lookup', 'POST', { email: 'x@y.co', phone: '0000000' })).s === 404,
);
const lookup = await call('/registrations/lookup', 'POST', { email: 'X@Y.CO', phone: '010-1234-5678' });
ok(
  'lookup by email and phone',
  lookup.s === 200 && lookup.d.length === 2 && lookup.d.some((registration) => registration.number === r.d.number),
);
const lookupRegistration = lookup.d.find((registration) => registration.number === r.d.number);
const auth = {
  number: lookupRegistration.number,
  email: lookupRegistration.representative.email,
  phone: lookupRegistration.representative.phone,
};
ok('guest edit', (await call('/registrations', 'PUT', { ...base, auth, members: [] })).s === 200);
const changedEmail = {
  ...base,
  auth,
  members: [],
  representative: { ...base.representative, email: 'changed@example.com' },
};
const emailChange = await call('/registrations', 'PUT', changedEmail);
ok(
  'email change returns to administrator approval',
  emailChange.s === 200 &&
    emailChange.d.representative.email === 'changed@example.com' &&
    emailChange.d.status === 'pending',
);
ok(
  'bulk approval rejects duplicate IDs',
  (await call('/admin/registrations/bulk-confirm', 'PATCH', { ids: [r.d._id, r.d._id] })).s === 400,
);
const bulk = await call('/admin/registrations/bulk-confirm', 'PATCH', { ids: [r.d._id, later.d._id] });
ok(
  'administrator approves selected registrations',
  bulk.s === 204 &&
    (await Registration.findById(r.d._id)).status === 'confirmed' &&
    (await Registration.findById(later.d._id)).status === 'confirmed',
);
ok(
  'bulk approval writes per-registration audit history',
  (await AuditLog.countDocuments({ registration: { $in: [r.d._id, later.d._id] }, 'changes.field': 'status' })) === 2,
);
ok(
  'pending count decreases after bulk approval',
  (await call('/admin/registrations/pending-count')).d.count === 0,
);
ok(
  'bulk approval rejects registrations that are no longer pending',
  (await call('/admin/registrations/bulk-confirm', 'PATCH', { ids: [r.d._id, later.d._id] })).s === 409,
);
const lockedEdit = await call('/registrations', 'PUT', {
  ...base,
  auth: { ...auth, email: 'changed@example.com' },
});
ok('confirmed registration cannot be edited by guest', lockedEdit.s === 409 && lockedEdit.d.error === 'LOCKED');
ok(
  'admin edit',
  (await call('/admin/registrations/' + r.d._id, 'PUT', { ...base, members: base.members })).s === 204,
);
const auditEntries = (await call(`/admin/registrations/${r.d._id}/logs`)).d;
ok(
  'audit log includes email change',
  auditEntries.length === 4 &&
    auditEntries.some((entry) => entry.changes.some((change) => change.field === 'representative')),
);
const s = (await call('/admin/stats')).d;
ok('stats', s.groups === 2 && s.guests === 4 && s.upcoming === 4);
ok(
  'guest trend stats use check-in dates',
  s.daily[day(1)] === 2 &&
    s.daily[day(3)] === 2 &&
    Object.values(s.monthly).reduce((sum, guests) => sum + guests, 0) === 4,
);
ok('excel', (await call('/admin/export/registrations?split=1')).s === 200);
ok('stats excel', (await call('/admin/export/stats')).s === 200);
ok('retention settings', (await call('/settings')).d.retentionDays === 5);
ok('retention configuration', retentionDays('5') === 5 && retentionDays('') === 0);
ok('add staff', (await call('/admin/users', 'POST', { name: 'S', email: 's@b.co', password: 'password123456' })).s === 201);
ok('cancel', (await call(`/admin/registrations/${r.d._id}/status`, 'PATCH', { status: 'cancelled' })).s === 204);
ok('cancelled excluded', (await call('/admin/stats')).d.groups === 1);
ok('restore', (await call(`/admin/registrations/${r.d._id}/status`, 'PATCH', { status: 'confirmed' })).s === 204);
await Registration.create({
  number: 'GH-LOOKUP-SECOND',
  submissionId: 'lookup-second',
  guesthouse: g.d._id,
  representative: { ...base.representative, phone: '01012345678' },
  members: [],
  checkIn: day(5),
  checkOut: day(6),
});
const multipleLookup = await call('/registrations/lookup', 'POST', {
  email: 'x@y.co',
  phone: '01012345678',
});
ok(
  'lookup returns all matching registrations',
  multipleLookup.s === 200 &&
    multipleLookup.d.length === 3 &&
    multipleLookup.d.some((registration) => registration.number === r.d.number) &&
    multipleLookup.d.some((registration) => registration.number === 'GH-LOOKUP-SECOND'),
);
ok('calendar', (await call(`/guesthouses/${g.d._id}/availability`)).d.length === 42);
ok('house delete blocked', (await call('/admin/guesthouses/' + g.d._id, 'DELETE')).s === 409);
ok('delete', (await call('/admin/registrations/' + r.d._id, 'DELETE')).s === 204);
ok('rebook after delete', (await call('/registrations', 'POST', { ...base, submissionId: 's5' })).s === 201);
const fd = new FormData();
fd.append('photo', new Blob(['x'], { type: 'image/png' }), 'a.png');
ok(
  'upload',
  (await fetch(B + '/admin/uploads', { method: 'POST', headers: { origin: O, cookie }, body: fd })).status ===
    201,
);
ok(
  'logout',
  (await call('/admin/auth/logout', 'POST')).s === 204 && (await call('/admin/auth/me')).s === 401,
);
const expired = await Registration.create({
  number: 'GH-EXPIRED',
  submissionId: 'expired-retention',
  guesthouse: g.d._id,
  representative: { ...base.representative, photo: 'data:image/jpeg;base64,SGVsbG8=' },
  members: [],
  checkIn: day(-12),
  checkOut: day(-10),
});
await StayLock.create({ key: 'retention:test', registration: expired._id });
await AuditLog.create({
  registration: expired._id,
  changes: [{ field: 'status', before: 'pending', after: 'confirmed' }],
});
const recent = await Registration.create({
  ...base,
  number: 'GH-RECENT',
  submissionId: 'recent-retention',
  members: [],
  checkIn: day(-4),
  checkOut: day(-2),
});
const removed = await purgeExpiredRegistrations(5, new Date());
ok(
  'five-day retention removes expired registrations only',
  removed === 1 &&
    !(await Registration.exists({ _id: expired._id })) &&
    (await Registration.exists({ _id: recent._id })),
);
ok(
  'retention removes stay locks and audit history',
  !(await StayLock.exists({ registration: expired._id })) &&
    !(await AuditLog.exists({ registration: expired._id })),
);
console.log('fails', fails);
await mongoose.connection.dropDatabase();
process.exit(fails ? 1 : 0);
