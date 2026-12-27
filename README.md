<div dir="rtl">

# راست‌چین و تاریخ شمسی برای Clockify

افزونه‌ای رایگان برای کروم که نوشتن فارسی در [Clockify](https://app.clockify.me) را راحت می‌کند.

<img src="store/tracker-fa.png" alt="صفحه Tracker با توضیحات راست‌چین و تاریخ شمسی">

<img src="store/popup-fa.png" width="280" alt="پنجره تنظیمات افزونه">

## امکانات

- **فیلدهای متنی راست‌چین:** همیشه، خودکار بر اساس متن، یا خاموش
- **تاریخ شمسی:** در لیست‌ها و گزارش‌ها؛ با نگه‌داشتن ماوس روی تاریخ، میلادی آن را می‌بینید
- **فونت وزیرمتن** برای متن‌های فارسی و عربی
- فیلدهای ساعت، مدت و عدد به‌هم نمی‌ریزند
- پنجره تنظیمات به فارسی، عربی، عبری و انگلیسی

## نصب

1. از [صفحه آخرین نسخه](../../releases/latest) فایل `rtl-for-clockify.zip` را دانلود کنید.
2. فایل را از حالت فشرده خارج کنید و پوشه `rtl-for-clockify` را جایی بگذارید که پاک نشود. کروم افزونه را از همین پوشه اجرا می‌کند.
3. در کروم آدرس `chrome://extensions` را باز کنید.
4. گزینه **Developer mode** را از بالای صفحه روشن کنید.
5. دکمه **Load unpacked** را بزنید و خود پوشه `rtl-for-clockify` را انتخاب کنید.
6. صفحه Clockify را یک بار refresh کنید.

برای تغییر تنظیمات، روی آیکن افزونه در نوار کروم کلیک کنید. اگر آیکن را نمی‌بینید، اول روی آیکن پازل بزنید.

## به‌روزرسانی

نسخه جدید را دانلود کنید، فایل‌هایش را جای فایل‌های قبلی همان پوشه بگذارید و در `chrome://extensions` دکمه reload افزونه را بزنید.

## چه چیزهایی میلادی می‌ماند

- تقویم انتخاب تاریخ، نمودارها و فایل‌های خروجی
- تاریخ‌هایی مثل `Dec 27` که سال و روز هفته ندارند، چون معادل شمسی‌شان قطعی نیست
- تاریخ‌هایی که نام ماه دارند، اگر زبان Clockify انگلیسی نباشد

اطلاعات ثبت‌شده در Clockify تغییر نمی‌کند؛ فقط نمایش آن عوض می‌شود.

## حریم خصوصی

افزونه فقط روی `app.clockify.me` اجرا می‌شود و هیچ اطلاعاتی را جمع یا ارسال نمی‌کند. [متن کامل](PRIVACY.md)

## مشکل یا پیشنهاد

در بخش [Issues](../../issues) بنویسید یا در [تلگرام](https://t.me/me_mohammad_me) پیام بدهید. اگر تاریخی شمسی نشد، متن همان تاریخ و نام صفحه را هم بفرستید.

## مجوز

کد با مجوز [MIT](LICENSE) منتشر شده است. فونت [وزیرمتن](https://github.com/rastikerdar/vazirmatn) مجوز [OFL](extension/fonts/OFL.txt) دارد.

این افزونه غیررسمی است و وابستگی به Clockify ندارد.

</div>

---

## English

Free, unofficial Chrome extension for [Clockify](https://app.clockify.me): right-to-left text fields, Jalali (Persian) dates and the Vazirmatn font.

**Install:** download `rtl-for-clockify.zip` from the [latest release](../../releases/latest), unzip it, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the `rtl-for-clockify` folder.

**Test** (Node 22 and Chrome): `node --test test/dates.test.mjs && node test/e2e.mjs`
