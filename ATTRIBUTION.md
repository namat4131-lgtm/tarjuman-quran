# الإسناد والمراجع العلمية وحقوق الاستخدام (Attribution & Sources)

يوثّق هذا الملف المصادر العلمية، والخطوط، وواجهات البرمجة الخارجية، والبرمجيات مفتوحة المصدر المعتمدة في مشروع **ترجمان القرآن**.

## 1. القرآن الكريم والتلاوات والتفاسير
- **نص القرآن العثماني الحتمي (`data/quran-tanzil-uthmani-1.1.txt`):** Tanzil Quran Text (Uthmani, Version 1.1)، مشروع Tanzil — https://tanzil.net — Copyright (C) 2007-2026 Tanzil Project، برخصة Creative Commons Attribution 3.0 (CC BY 3.0). هو المصدر الحتمي والوحيد المعتمد لنص القرآن في التطبيق كاملاً، ويُقدّم حرفياً verbatim دون أي تعديل أو تطبيع نصوص، مع إبقاء إشعار حقوق النشر وذكر المصدر. التفاصيل الكاملة في `data/quran-tanzil-ATTRIBUTION.md`.
- **خط المصحف العثماني (`public/fonts/UthmanicHafs1Ver18.woff2`):** خط حفص العثماني (الإصدار 18) الصادر عن مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة.
- **صور صفحات مصحف المدينة:**
  - `https://files.quran.app`
- **مراجع التفاسير اللغوية وأسباب النزول (نصوص التفاسير فقط):**
  - `https://api.quran.com`
  - `https://api.alquran.cloud`
- **بث التلاوات الصوتية (مصادر خارجية):**
  - `https://cdn.mp3quran.net`
  - `https://everyayah.com`
  - `https://download.quranicaudio.com`

## 2. قواعد بيانات الحديث الشريف والأسانيد والعلوم الشرعية (`data/`)
- **موسوعة الحديث الشريف والأسانيد (`data/hadith-isnad/`):** تضم الكتب الستة والمسانيد والموطآت والمتون المعتمدة (صحيح البخاري، صحيح مسلم، سنن أبي داود، جامع الترمذي، سنن النسائي، سنن ابن ماجه، سنن الدارمي، موطأ مالك، مسند أحمد، الأدب المفرد، رياض الصالحين، بلوغ المرام، الأربعين النووية، الأربعين القدسية، الشمائل المحمدية) إضافة إلى فهرس الرواة (`narrator-index.json`) وتقارير التدقيق (`summary.json`, `supplement-audit-report.json`, `supplement-baseline-snapshot.json`).
- **موسوعة الصحابة والصحابيات (`data/sahabaEncyclopedia.json`):** تراجم وسير الصحابة والصحابيات ومروياتهم وفق كتب التراجم المعتمدة (الإصابة، أسد الغابة، الاستيعاب، سير أعلام النبلاء).
- **موسوعة الملائكة عليهم السلام (`data/angelsEncyclopedia.json`):** نصوص وأدلة من القرآن الكريم والسنة النبوية الصحيحة.
- **المكتبة الإسلامية الشاملة (`data/islamicLibrary.json`):** فهرس المؤلفات والمؤلفين وروابط الكتب الخارجية.

## 3. الخطوط والوحدات مفتوحة المصدر
- **Google Fonts:** `Cairo`, `Amiri`, `Amiri Quran`, `Scheherazade New`, `Noto Sans` (SIL Open Font License 1.1).
- **وحدة تحديد القبلة (`public/qibla-finder/`):** مرخصة برخصة MIT (Copyright © 2026 S3eidat).
- **الحزم البرمجية:** React 19، Vite 8، Tailwind CSS 4، Express 4، PDF.js، Lucide Icons، Motion، و`@google/genai`.
