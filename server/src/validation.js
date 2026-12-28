import mongoose from 'mongoose';
import { Guesthouse } from './models.js';

export const str = (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 100;
const person = (p) =>
  p &&
  str(p.fullName) &&
  str(p.nationality) &&
  ['male', 'female', 'other'].includes(p.gender) &&
  Number.isInteger(p.age) &&
  p.age >= 0 &&
  p.age <= 120;
const pick = (p) => ({
  fullName: p.fullName.trim(),
  age: p.age,
  gender: p.gender,
  nationality: p.nationality.trim(),
});
export const photoOk = (v) =>
  !v || (typeof v === 'string' && v.length <= 80_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v));
export const phoneOf = (v) => String(v).replace(/\D/g, '');
export const DAY = 86_400_000;
const time = (d) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  !Number.isNaN(Date.parse(d)) &&
  new Date(Date.parse(d)).toISOString().startsWith(d)
    ? Date.parse(d)
    : NaN;

export async function parse(b, past = false) {
  const r = b?.representative,
    members = b?.members;
  if (
    !person(r) ||
    !photoOk(r.photo) ||
    !str(r.email) ||
    !/^\S+@\S+\.\S+$/.test(r.email.trim()) ||
    !str(r.phone) ||
    phoneOf(r.phone).length < 7
  )
    return;
  if (!Array.isArray(members) || members.length > 30 || !members.every(person)) return;
  const a = time(b.checkIn),
    z = time(b.checkOut);
  const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  if (!((past || a >= Date.parse(today)) && z > a && z - a <= 60 * DAY)) return;
  if (!mongoose.isValidObjectId(b.guesthouse) || !(await Guesthouse.exists({ _id: b.guesthouse }))) return;
  return {
    guesthouse: b.guesthouse,
    checkIn: b.checkIn,
    checkOut: b.checkOut,
    members: members.map(pick),
    representative: { ...pick(r), email: r.email.trim().toLowerCase(), phone: phoneOf(r.phone), photo: r.photo || '' },
  };
}
