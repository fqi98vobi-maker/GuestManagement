import { quote } from './quote.js';
import { StayLock, AuditLog } from '../models.js';
import { DAY } from '../validation.js';

export const locks = (d, id) => {
  const out = [];
  for (let t = Date.parse(d.checkIn); t < Date.parse(d.checkOut); t += DAY) {
    const date = new Date(t).toISOString().slice(0, 10);
    for (const k of [`e:${d.representative.email}`, `p:${d.representative.phone}`])
      out.push({ key: `${k}|${date}`, registration: id });
  }
  return out;
};
// 구성원 _id는 저장할 때마다 새로 생기므로 비교에서 제외
const plain = (v) => JSON.stringify(v, (k, x) => (k === '_id' || (k === 'photo' && !x) ? undefined : x));
// 잠금 교체 + 저장 + 변경 이력. 중복이면 false
export async function update(doc, d, admin) {
  d.amount = await quote(d);
  const before = doc.toObject();
  const old = await StayLock.find({ registration: doc._id }).lean();
  await StayLock.deleteMany({ registration: doc._id });
  try {
    await StayLock.insertMany(locks(d, doc._id));
    doc.set(d);
    await doc.save();
  } catch (e) {
    await StayLock.deleteMany({ registration: doc._id });
    await StayLock.insertMany(old);
    if (e.code === 11000) return false;
    throw e;
  }
  const after = doc.toObject();
  const changes = Object.keys(d)
    .map((field) => ({ field, before: before[field], after: after[field] }))
    .filter((c) => plain(c.before) !== plain(c.after));
  // 이력에는 사진 데이터를 남기지 않음
  for (const c of changes)
    for (const k of ['before', 'after']) if (c[k]?.photo) c[k] = { ...c[k], photo: '(photo)' };
  if (changes.length) await AuditLog.create({ registration: doc._id, admin, changes });
  return true;
}
