# XL-005 Hair Remover — Landing Page

صفحة هبوط كاملة وسريعة ومتجاوبة لمنتج **XL-005 Hair Remover**، مبنية بـ HTML5 / CSS3 / Vanilla JavaScript فقط.
الطلبات كتحفظ فـ Google Sheets عبر Google Apps Script Web App.

> رابط الـ Web App مضبوط فـ `script.js`. الـ Spreadsheet ID غيره، وخاصك تضيفو فـ `google-apps-script.gs` (أو كـ Script Property) قبل ما الطلبات تتسجل.

---

## 1) بنية المشروع

```
landin page/
  index.html
  style.css
  script.js
  google-apps-script.gs
  README.md
  assets/
    product-real.jpg
    product-promo.jpg
```

---

## 2) الإعداد فـ script.js

```js
const PRODUCT_PRICE = 120;
const OLD_PRICE = 0;
const DELIVERY_PRICE = 0;
const WHATSAPP_NUMBER = "212600000000";
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzyVkh2hVvMCPb59hRh_S0QIpSHX1-c8vZcsbS9UkgnxtNFUFahn77WJ7jmU6vfGUKUog/exec";
```

- 1 منتج = **120 DH**، 2 منتجات = **200 DH**. الكمية الافتراضية = **1**.
- `OLD_PRICE = 0` و `DELIVERY_PRICE = 0` معناهما ما كيبانش ثمن قديم والتوصيل مجاني.
- بدّل `WHATSAPP_NUMBER` برقمك الحقيقي بلا `+`.
- التصميم، الصور، الخطوط، والأقسام ما تبدّلو.

---

## 3) إعداد Google Sheet

1. أفتح [Google Sheets](https://sheets.google.com) وافتح الجدول اللي كيستقبل الطلبات.
2. تأكد أن اسم الورقة (tab) بالضبط: `tondouze`.
3. انسخ الـ **Spreadsheet ID** من الرابط: الجزء بين `/d/` و `/edit`.

```
https://docs.google.com/spreadsheets/d/هنا_السبريدشيت_أي دي/edit#gid=0
```

> الـ Spreadsheet ID **ما هوش** رابط الـ Apps Script. رابط الـ Apps Script كينتهي بـ `/exec`.

4. فـ `google-apps-script.gs`، بدّل السطر:

```js
const SPREADSHEET_ID = "";
```

بالـ ID اللي نسختيه:

```js
const SPREADSHEET_ID = "الـ ID ديالك";
```

أو (أفضل باش ما تبدّلش الكود): Apps Script → **Project Settings** → **Script properties** → **Add script property**:

- Property: `SPREADSHEET_ID`
- Value: الـ ID ديالك

الـ Script Property كيتقدم على القيمة اللي فالكود.

---

## 4) الأعمدة فـ tondouze

السيرفر كيكتب بالترتيب هادشي بالضبط (وكيصلّح العناوين القديمة تلقائياً إلا عرفها):

| Column | المعنى |
|---|---|
| Date | التاريخ والوقت |
| Order ID | رقم الطلب الفريد |
| Customer Name | الاسم الكامل |
| Phone | رقم الهاتف (مُطبّع `06XXXXXXXX`) |
| City | المدينة |
| Address | العنوان بالتفصيل |
| Product Color | `وردي` أو `بنفسجي` |
| Quantity | 1 أو 2 |
| Total Price | 120 أو 200 درهم |
| Notes | ملاحظات اختيارية |
| Status | `New` افتراضياً |

الواجهة كتبعت اللون كـ `pink` / `purple`، والسيرفر كيحفظو بالعربية فالجدول.

---

## 5) نشر نسخة جديدة من Apps Script

بعد أي تعديل فـ `google-apps-script.gs`:

1. فـ محرر Apps Script، احفظ (`Ctrl+S`).
2. اختار الدالة `setupSheet` ثم **Run** باش تتحقق من الـ ID وتجهّز العناوين فـ `tondouze`. أول مرة غادي يطلبو صلاحيات — وافق عليها.
3. **Deploy** ← **Manage deployments** ← اضغط القلم ✏️ على النشر الحالي.
4. فـ **Version** اختار **New version**، وخلّي:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
5. اضغط **Deploy**.
6. الرابط غادي يبقى هو نفسه غالباً. إلا تبدّل، حدّث `GOOGLE_SCRIPT_URL` فـ `script.js`.

> فحص سريع: افتح رابط `/exec` فـ المتصفح. إلا ظهر JSON فيه `"success": true`، الـ `doGet` مشغّل. أول مرة اختبرنا الرابط ديالك كان كيرجّع `doGet not found`، يعني النشر القديم ما كيحتويش على الكود الحالي — لازم تعمل الخطوات فوق.

---

## 6) التجربة والتأكيد

1. شغّل سيرفر محلي من مجلد المشروع:

```bash
python -m http.server 5500
```

ثم افتح `http://localhost:5500`.

2. كمّل الفورم بمعلومات تجريبية، الكمية `1` أو `2`، واضغط **تأكيد الطلب ديالي**.
3. إلا نجح، غادي تظهر رسالة فيها **رقم الطلب**، وغادي تلقى صف جديد فـ `tondouze`.
4. إلاوقع خطأ، الرسالة اللي كتبان فالفورم هي نفس اللي رجعها السيرفر (مثلاً مشكل الـ Spreadsheet ID). ما كاينشي نجاح وهمي.
5. قبل الإطلاق: امسح صف التجربة من الجدول.

---

## 7) ملاحظات

- الفورم كيمنع إرسال نفس الطلب مرتين فنفس الجلسة، والسيرفر كيمنع التكرار خلال 60 ثانية.
- الردود JSON: `{ success: true, orderId: "..." }` أو `{ success: false, error: "..." }`.
- الصفحة كتعرض النجاح غير إلا رجع السيرفر `success: true` و `orderId`.
- بعد أي تعديل فـ `.gs` خاصك تعمل **New version** فـ Deploy.
