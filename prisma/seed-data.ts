import type { Prisma } from '@prisma/client';

export interface SeedProduct {
  name: string;
  description?: string;
  sizes: { name: string; price: number }[];
  addOns: string[];
}

export const TABLE_COUNT = 10;

export const staff: Omit<Prisma.UserCreateInput, 'passwordHash'>[] = [
  { name: 'المدير', username: 'admin', role: 'ADMIN' },
  { name: 'الكاشير', username: 'cashier', role: 'CASHIER' },
  { name: 'المطبخ', username: 'kitchen', role: 'KITCHEN' },
];

export const addOns = [
  { name: 'جبن إضافي', price: 1000 },
  { name: 'بطاطا', price: 1500 },
  { name: 'صوص ثوم', price: 500 },
];

const single = (price: number) => [{ name: 'عادي', price }];

export const categories: { name: string; products: SeedProduct[] }[] = [
  {
    name: 'المشويات',
    products: [
      {
        name: 'كباب عراقي',
        description: 'كباب لحم غنم مع خبز وطماطة مشوية',
        sizes: [
          { name: 'نفر', price: 9000 },
          { name: 'نص نفر', price: 5000 },
        ],
        addOns: ['صوص ثوم'],
      },
      {
        name: 'تكة دجاج',
        description: 'تكة دجاج متبلة على الفحم',
        sizes: [
          { name: 'نفر', price: 8000 },
          { name: 'نص نفر', price: 4500 },
        ],
        addOns: ['صوص ثوم', 'بطاطا'],
      },
    ],
  },
  {
    name: 'البركر والبيتزا',
    products: [
      {
        name: 'بركر لحم',
        description: 'لحم عراقي مع خس وطماطة وصوص خاص',
        sizes: single(6000),
        addOns: ['جبن إضافي', 'بطاطا'],
      },
      {
        name: 'بيتزا خضار',
        description: 'فلفل وزيتون وفطر مع جبن موزاريلا',
        sizes: [
          { name: 'صغير', price: 6000 },
          { name: 'وسط', price: 9000 },
          { name: 'كبير', price: 12000 },
        ],
        addOns: ['جبن إضافي'],
      },
    ],
  },
  {
    name: 'المشروبات',
    products: [
      { name: 'چاي عراقي', sizes: single(500), addOns: [] },
      { name: 'لبن', sizes: single(1000), addOns: [] },
      {
        name: 'عصير برتقال',
        description: 'برتقال طبيعي معصور طازج',
        sizes: [
          { name: 'صغير', price: 2500 },
          { name: 'كبير', price: 4000 },
        ],
        addOns: [],
      },
    ],
  },
];
