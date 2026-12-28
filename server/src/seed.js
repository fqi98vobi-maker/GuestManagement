// 개발용 예시 민박과 그림. 공개 전 실제 정보와 사진으로 교체해야 합니다.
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
// seed-images의 파일을 바꾼 뒤 npm run seed를 실행하면 새 예시 이미지가 적용됩니다.
for (const k of ['hanok', 'sea', 'mountain'])
  for (const r of ['', '-room', '-kitchen', '-lounge']) photo(k + r);
const houses = [
  [
    'hanok',
    t('Persimmon Hanok', '柿子树韩屋'),
    t('A quiet courtyard stay in Jeonju\'s hanok district', '全州韩屋村内的静谧庭院住宿'),
    'Jeonju Hanok Village, Jeonju, South Korea',
    35.8151,
    127.153,
  ],
  [
    'sea',
    t('Blue Harbor House', '蓝色港湾民宿'),
    t('A relaxed coastal stay near Busan\'s shoreline', '釜山海岸附近的轻松住宿'),
    'Haeundae, Busan, South Korea',
    35.1587,
    129.1604,
  ],
  [
    'mountain',
    t('Pine Ridge Lodge', '松岭山庄'),
    t('A quiet mountain retreat near Sokcho', '束草附近的静谧山间住宿'),
    'Sokcho, Gangwon-do, South Korea',
    38.1701,
    128.489,
  ],
];
const facility = (k, r, name, description) => ({ name, description, photos: [photo(`${k}-${r}`)] });
for (const [k, name, summary, address, lat, lng] of houses) {
  if (await Guesthouse.exists({ 'name.en': name.en })) continue;
  await Guesthouse.create({
    name,
    summary,
    price: 50000,
    capacity: 8,
    address,
    lat,
    lng,
    coverPhoto: photo(k),
    description: t(
      `${summary.en}. Demonstration listing; replace with verified property details before publishing.`,
      `${summary.zh}。此为演示房源，发布前请替换为经核实的住宿信息。`,
    ),
    guide: t('Check-in from 3 pm, check-out by 11 am.', '下午3点后入住，上午11点前退房。'),
    facilities: [
      facility(k, 'room', t('Bedroom', '客房'), t('Bedding and storage', '寝具与储物柜')),
      facility(k, 'kitchen', t('Kitchen', '厨房'), t('Shared cooking space', '公用烹饪空间')),
      facility(k, 'lounge', t('Lounge', '休息室'), t('A place to rest and talk', '休息交谈的空间')),
    ],
    amenities: [t('Wi-Fi', '无线网络'), t('Parking', '停车场'), t('Washer', '洗衣机')],
  });
}
const old = await Guesthouse.findOne({ 'name.en': 'Sample House' });
if (old && !(await Registration.exists({ guesthouse: old._id }))) await old.deleteOne();
await mongoose.disconnect();
