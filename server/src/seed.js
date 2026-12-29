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
const t = (en, zh) => ({ en, zh });
const refreshDemoListings = process.argv.includes('--refresh-demo-listings');
// seed-images의 파일을 바꾼 뒤 npm run seed를 실행하면 새 예시 이미지가 적용됩니다.
for (const k of ['hanok', 'sea', 'mountain'])
  for (const r of ['', '-room', '-kitchen', '-lounge']) photo(k + r);
const houses = [
  [
    'hanok',
    t('Persimmon Hanok', '柿子树韩屋'),
    t('Portfolio demo: a hanok-inspired stay in Jeonju; not a real property.', '作品集演示房源：全州韩屋风格住宿，非真实房源。'),
    'Jeonju Hanok Village, Jeonju, South Korea',
    35.8151,
    127.153,
  ],
  [
    'sea',
    t('Blue Harbor House', '蓝色港湾民宿'),
    t('Portfolio demo: a coastal stay in Busan; not a real property.', '作品集演示房源：釜山海岸风格住宿，非真实房源。'),
    'Haeundae, Busan, South Korea',
    35.1587,
    129.1604,
  ],
  [
    'mountain',
    t('Pine Ridge Lodge', '松岭山庄'),
    t('Portfolio demo: a mountain stay in Sokcho; not a real property.', '作品集演示房源：束草山间住宿，非真实房源。'),
    'Sokcho, Gangwon-do, South Korea',
    38.1701,
    128.489,
  ],
];
const facility = (k, r, name, description) => ({ name, description, photos: [photo(`${k}-${r}`)] });
for (const [k, name, summary, address, lat, lng] of houses) {
  const existing = await Guesthouse.findOne({ 'name.en': name.en });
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
    description: t(
      'Fictional portfolio demo listing; details, amenities, photos, and rates are illustrative.',
      '作品集演示房源；住宿信息、设施、照片和价格均为虚构示例。',
    ),
    guide: t('Check-in from 3 pm, check-out by 11 am.', '下午3点后入住，上午11点前退房。'),
    facilities: [
      facility(k, 'room', t('Bedroom', '客房'), t('Bedding and storage', '寝具与储物柜')),
      facility(k, 'kitchen', t('Kitchen', '厨房'), t('Shared cooking space', '公用烹饪空间')),
      facility(k, 'lounge', t('Lounge', '休息室'), t('A place to rest and talk', '休息交谈的空间')),
    ],
    amenities: [t('Wi-Fi', '无线网络'), t('Parking', '停车场'), t('Washer', '洗衣机')],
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
const old = await Guesthouse.findOne({ 'name.en': 'Sample House' });
if (old && !(await Registration.exists({ guesthouse: old._id }))) await old.deleteOne();
await mongoose.disconnect();
