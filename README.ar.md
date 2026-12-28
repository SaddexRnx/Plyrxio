<p align="center"><a href="README.md">English</a> · <b>العربية</b> · <a href="README.fr.md">Français</a></p>

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img src="docs/logo.svg" width="112" height="112" alt="Plyrxio logo">
</picture>

# Plyrxio

<p dir="rtl"><b>مشغّل فيديو لأي موقع، يجد الترجمة ويترجمها ويشرحها.</b></p>

<p><a href="https://plyrxio.sdxrnx.xyz">افتحه</a> &nbsp;|&nbsp; <a href="https://t.me/Saddex_x">تيليغرام</a> &nbsp;|&nbsp; <a href="https://sdxrnx.xyz">مشاريعي الأخرى</a></p>

</div>

<p align="center">
  <img src="docs/player.webp" width="100%" alt="مشغّل Plyrxio">
</p>

<div dir="rtl">

## لماذا صنعته؟

أردت ترجمة على موقعي دون أن أدفع لتفريغ فيديوهات فيها ترجمة أصلًا. أغلب الأدوات تبدأ بتحويل الصوت إلى نص مباشرة. يبحث Plyrxio عن الحل المجاني أولًا.

## ماذا يفعل؟

- **يجد الترجمة الموجودة** داخل ملفات MP4 وMKV وMOV وWebM، في المتصفح.
- **يقبل ملفاتك**: SRT وVTT وASS وTTML.
- **يترجم** إلى أكثر من 30 لغة، ويعرض العربية بشكل صحيح.
- **يجيب عن الأسئلة** حول الفيديو، ويلخّصه مع الفصول.
- **يصدّر** ملف ترجمة بلغة واحدة أو بلغتين.
- **يعمل على مواقعك فقط** إذا حدّدت النطاقات المسموحة.

## إضافته إلى صفحة

أنشئ مشغّلًا من لوحة التحكم، ثم ألصق الكود:

```html
<iframe
  src="https://YOUR-PLYRXIO-SITE/embed?id=pub_your_embed_id"
  width="100%" height="480"
  allow="autoplay; fullscreen; picture-in-picture"
  allowfullscreen style="border:0"
></iframe>
```

## تشغيله على جهازك

تحتاج إلى [Bun](https://bun.sh) ومشروع [Supabase](https://supabase.com) مجاني.

```sh
git clone https://github.com/SaddexRnx/Plyrxio.git
cd Plyrxio
bun install
cp .env.example .env
bunx supabase link
bunx supabase db push
bun run dev
```

الإعدادات وطريقة البحث عن الترجمة خطوة بخطوة في [النسخة الإنجليزية](README.md).

## الأمان

مفاتيح الذكاء الاصطناعي تُحفظ مشفّرة، ولا يراها زوّار موقعك.

## الرخصة

MIT.

## تواصل معي

وجدت مشكلة أو عندك فكرة؟ راسلني على **[تيليغرام: ‎@Saddex_x](https://t.me/Saddex_x)**.

من تطوير [Saddek Renane](https://github.com/SaddexRnx)، مطوّر جزائري يعيش في الدوحة.

</div>
