import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };
const text = { en: { type: String, default: '' }, zh: { type: String, default: '' } };
const req = { type: String, required: true, trim: true };
const day = { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }; // KST 달력 날짜

export const Admin = model(
  'Admin',
  new Schema(
    {
      key: { type: String, default: 'super', unique: true, immutable: true }, // 계정 1개 보장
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
      price: { type: Number, min: 0 }, // 1인 1박
      weekendPrice: { type: Number, min: 0 }, // 금·토 숙박, 비우면 평일 요금
      capacity: { type: Number, min: 0 }, // 1박 최대 인원, 0 = 제한 없음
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
      submissionId: { ...req, unique: true }, // 중복 제출 방지
      guesthouse: { type: Schema.Types.ObjectId, ref: 'Guesthouse', required: true, index: true },
      representative: { ...person, email: { ...req, lowercase: true }, phone: req, photo: String },
      members: [person],
      status: { type: String, enum: ['pending', 'confirmed', 'checkedIn', 'cancelled'], default: 'pending' },
      consentAt: Date,
      amount: Number, // 신청 시점의 요금
      checkIn: day,
      checkOut: day,
    },
    opts,
  ),
);

// 같은 이메일/전화번호가 같은 밤에 두 번 저장되지 않도록 하는 잠금 (2단계에서 사용)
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
      admin: { type: Schema.Types.ObjectId, ref: 'Admin' }, // 비어 있으면 투숙객 본인 수정
      changes: [{ field: String, before: Schema.Types.Mixed, after: Schema.Types.Mixed }],
    },
    opts,
  ),
);

const lang = { type: String, enum: ['en', 'zh'], default: 'en' };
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
