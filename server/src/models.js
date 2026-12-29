import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };
const text = Object.fromEntries(['en', 'ru', 'zh', 'es', 'fr', 'ja', 'de', 'it', 'pt', 'th', 'vi', 'ar', 'hi'].map((locale) => [
  locale,
  { type: String, default: '' },
]));
const req = { type: String, required: true, trim: true };
const day = { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }; // KST calendar date

export const Admin = model(
  'Admin',
  new Schema(
    {
      key: { type: String, default: 'super', unique: true, immutable: true }, // ensure a single account
      name: req,
      email: { ...req, lowercase: true },
      passwordHash: req,
      photo: String,
      passwordVersion: { type: Number, default: 0 },
    },
    opts,
  ),
);

export const Guesthouse = model(
  'Guesthouse',
  new Schema(
    {
      name: text,
      summary: text,
      description: text,
      guide: text,
      address: String,
      lat: Number,
      lng: Number,
      coverPhoto: String,
      facilities: [{ name: text, description: text, photos: [String] }],
      amenities: [text],
      price: { type: Number, min: 0 }, // per guest, per night
      weekendPrice: { type: Number, min: 0 }, // Fri/Sat stays; empty = weekday price
      capacity: { type: Number, min: 0 }, // max guests per night, 0 = no limit
      openFrom: String,
      openTo: String,
      closed: Boolean,
    },
    opts,
  ),
);

const person = {
  fullName: req,
  age: { type: Number, required: true, min: 0, max: 120 },
  gender: req,
  nationality: req,
};
export const Registration = model(
  'Registration',
  new Schema(
    {
      number: { ...req, unique: true },
      submissionId: { ...req, unique: true }, // prevent duplicate submissions
      guesthouse: { type: Schema.Types.ObjectId, ref: 'Guesthouse', required: true, index: true },
      representative: { ...person, email: { ...req, lowercase: true }, phone: req, photo: String },
      members: [person],
      status: { type: String, enum: ['pending', 'confirmed', 'checkedIn', 'cancelled'], default: 'pending' },
      consentAt: Date,
      amount: Number, // price at registration time
      checkIn: day,
      checkOut: day,
    },
    opts,
  ),
);

// Lock to prevent the same email/phone from being stored twice for the same night (used in step 2)
export const StayLock = model(
  'StayLock',
  new Schema({
    key: { ...req, unique: true },
    registration: { type: Schema.Types.ObjectId, ref: 'Registration', required: true, index: true },
  }),
);

export const AuditLog = model(
  'AuditLog',
  new Schema(
    {
      registration: { type: Schema.Types.ObjectId, ref: 'Registration', required: true, index: true },
      admin: { type: Schema.Types.ObjectId, ref: 'Admin' }, // Empty means the guest edited it themselves.
      changes: [{ field: String, before: Schema.Types.Mixed, after: Schema.Types.Mixed }],
    },
    opts,
  ),
);

const lang = { type: String, enum: ['en', 'ru', 'zh', 'es', 'fr', 'ja', 'de', 'it', 'pt', 'th', 'vi', 'ar', 'hi'], default: 'en' };
export const Setting = model(
  'Setting',
  new Schema({
    key: { type: String, default: 'site', unique: true },
    siteName: text,
    intro: text,
    publicLang: lang,
    adminLang: lang,
    mailFrom: String,
  }),
);
