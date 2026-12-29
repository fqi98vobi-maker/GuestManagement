// Sample guesthouses and images for development. Replace with real information and photos before going public.
import mongoose from 'mongoose';
import { copyFileSync, mkdirSync } from 'node:fs';
import { Guesthouse, Registration } from './models.js';
await mongoose.connect(process.env.MONGO_URI);
mkdirSync('uploads', { recursive: true });
const photo = (n) => {
  copyFileSync(`seed-images/${n}.jpg`, `uploads/sample-${n}.jpg`);
  return `/uploads/sample-${n}.jpg`;
};
const refreshDemoListings = process.argv.includes('--refresh-demo-listings');
for (const k of ['hanok', 'sea', 'mountain'])
  for (const r of ['', '-room', '-kitchen', '-lounge']) photo(k + r);
const houses = [
  [
    'hanok',
    'Persimmon Hanok',
    'Portfolio demo: a hanok-inspired stay in Jeonju; not a real property.',
    'Jeonju Hanok Village, Jeonju, South Korea',
    35.8151,
    127.153,
  ],
  [
    'sea',
    'Blue Harbor House',
    'Portfolio demo: a coastal stay in Busan; not a real property.',
    'Haeundae, Busan, South Korea',
    35.1587,
    129.1604,
  ],
  [
    'mountain',
    'Pine Ridge Lodge',
    'Portfolio demo: a mountain stay in Sokcho; not a real property.',
    'Sokcho, Gangwon-do, South Korea',
    38.1701,
    128.489,
  ],
];
const facility = (k, r, name, description) => ({ name, description, photos: [photo(`${k}-${r}`)] });
for (const [k, name, summary, address, lat, lng] of houses) {
  const existing = await Guesthouse.findOne({ name });
  if (existing && !refreshDemoListings) continue;
  const listing = {
    name,
    summary,
    price: 50000,
    capacity: 8,
    closed: false,
    address,
    lat,
    lng,
    coverPhoto: photo(k),
    description: 'Fictional portfolio demo listing; details, amenities, photos, and rates are illustrative.',
    guide: 'Check-in from 3 pm, check-out by 11 am.',
    facilities: [
      facility(k, 'room', 'Bedroom', 'Bedding and storage'),
      facility(k, 'kitchen', 'Kitchen', 'Shared cooking space'),
      facility(k, 'lounge', 'Lounge', 'A place to rest and talk'),
    ],
    amenities: ['Wi-Fi', 'Parking', 'Washer'],
  };
  if (existing) {
    await Guesthouse.updateOne(
      { _id: existing._id },
      { $set: listing, $unset: { openFrom: 1, openTo: 1, weekendPrice: 1 } },
    );
  } else {
    await Guesthouse.create(listing);
  }
}
const old = await Guesthouse.findOne({ name: 'Sample House' });
if (old && !(await Registration.exists({ guesthouse: old._id }))) await old.deleteOne();
await mongoose.disconnect();
