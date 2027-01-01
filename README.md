# Smart Menu: الباك إند

الباك إند لنظام منيو بالـQR لمطعم واحد: الزبون يطلب من رمز الطاولة، الطلب يوصل للمطبخ مباشرة، والدفع عند الكاشير.

الواجهة بمستودع منفصل: [react-smart-menu](https://github.com/n1j10/react-smart-menu)

**التقنيات:** NestJS، وPrisma، وPostgreSQL (Neon)، وSocket.IO، وVitest.

## المزايا

- دخول الموظفين بـJWT، بثلاث صلاحيات: أدمن وكاشير ومطبخ.
- كل طاولة إلها رابط QR برمز عشوائي يتجدد من شاشة الأدمن.
- الأسعار تنقرأ من القاعدة دائماً، مو من طلب الزبون.
- الطلبات وحالاتها توصل مباشرة للمطبخ والكاشير والزبون.
- حد لمحاولات الدخول ولعدد الطلبات من كل طاولة.

## الهيكل

| المجلد | المحتوى |
| --- | --- |
| `src/config` | إعدادات البيئة والتحقق منها |
| `src/common` | أدوات مشتركة: decorators وguards وpipes وfilters |
| `src/database` | الاتصال بالقاعدة عن طريق Prisma |
| `src/modules` | أقسام النظام: الدخول والموظفين والمنيو والطاولات والجلسات والطلبات |
| `prisma` | شكل القاعدة والـmigrations وبيانات البداية |
| `test` | اختبارات e2e |

## التشغيل

يحتاج Node.js 24 وقاعدة PostgreSQL.

انسخ `.env.example` إلى `.env` وعبّي القيم، وبعدها:

```sh
npm install
npm run db:deploy
npm run db:seed
npm run dev
```

السيرفر يشتغل على http://localhost:4000، وكل المسارات تبدي بـ`/api`.

بيانات البداية تضيف الحسابات `admin` و`cashier` و`kitchen`، وكلمة سرهم هي `SEED_PASSWORD` من ملف `.env`. غيّرها لكل حساب قبل الاستخدام الفعلي.

## الاختبارات

تشتغل على قاعدة مؤقتة بالذاكرة، وما تلمس قاعدتك:

```sh
npm test
npm run test:e2e
```

## المسارات

| منو يستخدمها | المسارات |
| --- | --- |
| الكل | `GET /health`، `GET /menu`، `POST /auth/login` |
| الزبون | `GET /customer/tables/:qrToken`، `POST /customer/tables/:qrToken/orders` |
| كل الموظفين | `GET /auth/me`، `GET /orders`، `PATCH /orders/:id/status` |
| الكاشير والأدمن | `GET /tables`، `GET /sessions`، `GET /sessions/:id`، `POST /sessions`، `POST /sessions/:id/close` |
| الأدمن | `/admin/users`، `/admin/tables`، `/admin/categories`، `/admin/products`، `/admin/add-ons` |
