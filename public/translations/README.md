# حزم ترجمات معاني القرآن الكريم (`public/translations`)

يضم هذا المجلد **10 حزم ترجمة كاملة ومستقلة** (6,236 آية لكل لغة، غير مدمجة في حزمة JavaScript الأساسية)، تُنزَّل على جهاز المستخدم عند اختياره فقط وتُخزَّن محلياً في `IndexedDB` مع إظهار حجمها الحقيقي قبل التنزيل وزر حذفها.

## المصدر والترخيص الموثّق

- **المصدر**: موسوعة القرآن الكريم العالمية — [QuranEnc.com](https://quranenc.com/en/home)
- **صفحة الشروط والسياسات**: [https://quranenc.com/en/home](https://quranenc.com/en/home) (نافذة `Terms and Policies` / `#terms-dialog`)
- **النص الحرفي للشروط كما تم التحقق منه**:
  > *Contents of the translations can be downloaded and re-published, with the following terms and conditions:*
  > 1. *No modification, addition, or deletion of the content.*
  > 2. *Clearly referring to the publisher and the source (QuranEnc.com).*
  > 3. *Mentioning the version number when re-publishing the translation.*
  > 4. *Notifying the source (QuranEnc.com) of any note on the translation.*
  > 5. *Updating the translation according to the latest version issued from the source (QuranEnc.com).*
  > 6. *Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.*

> ملاحظة: هذه الترجمات **ليست** منسوبة إلى مجمع الملك فهد لطباعة المصحف الشريف، وإنما تُنسب بدقة إلى مترجميها وناشريها والمصدر QuranEnc.com مع أرقام إصداراتها، وقد نُقل نص كل آية حرفياً دون تعديل أو إضافة أو حذف.

## قائمة الحزم العشر المدقّقة (6,236 آية لكل حزمة)

| الملف | اللغة | مفتاح الترجمة | المترجم / الناشر | الإصدار | تاريخ التحديث | طريقة الاستيراد | الحجم (بايت / MB) | عدد الآيات | SHA-256 (أول 12) |
|---|---|---|---|---|---|---|---|---|---|
| `en.json` | الإنجليزية | `english_rwwad` | مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com | `v1.0.22` | `09/12/2026` | CSV الرسمي | `851,730` (`0.81 MB`) | `6236` | `cfc2d8caaac4` |
| `es.json` | الإسبانية (أمريكا اللاتينية) | `spanish_garcia` | محمد عيسى غارسيا (Muhammad Isa Garcia) | `v1.0.2` | `26/02/2026` | CSV الرسمي | `940,811` (`0.90 MB`) | `6236` | `0a92944b0859` |
| `fr.json` | الفرنسية | `french_rashid` | رشيد معاش (Rachid Maach) | `v1.0.3` | `21/06/2026` | CSV الرسمي | `1,021,291` (`0.97 MB`) | `6236` | `e4c850b06d5f` |
| `ru.json` | الروسية | `russian_rwwad` | مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com | `v1.0.1` | `29/03/2026` | API الرسمي (1..114) | `1,432,203` (`1.37 MB`) | `6236` | `4e164a668df3` |
| `zh.json` | الصينية | `chinese_suliman` | محمد مكين، مراجعة محمد سليمان وآخرين | `v1.0.8` | `09/10/2025` | CSV الرسمي | `763,128` (`0.73 MB`) | `6236` | `14dddd65eb68` |
| `id.json` | الإندونيسية | `indonesian_affairs` | وزارة الشؤون الدينية الإندونيسية (بإشراف مركز رواد الترجمة) | `v1.0.1` | `23/06/2025` | CSV الرسمي | `1,104,291` (`1.05 MB`) | `6236` | `8b912b59f648` |
| `ur.json` | الأردية | `urdu_junagarhi` | محمد إبراهيم جوناكري (بإشراف مركز رواد الترجمة) | `v1.1.3` | `13/08/2025` | CSV الرسمي | `1,459,199` (`1.39 MB`) | `6236` | `b2ebfabbc516` |
| `tr.json` | التركية | `turkish_rwwad` | مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com | `v1.0.4` | `28/09/2025` | CSV الرسمي | `894,946` (`0.85 MB`) | `6236` | `750829347f51` |
| `ku.json` | الكردية السورانية | `kurdish_bamoki` | محمد صالح باموكي (بإشراف مركز رواد الترجمة) | `v1.1.1` | `16/02/2023` | CSV الرسمي | `1,660,192` (`1.58 MB`) | `6236` | `08ed12d659e8` |
| `sv.json` | السويدية | `swedish_rwwad` | مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com | `v1.0.2` | `28/06/2026` | CSV الرسمي | `866,473` (`0.83 MB`) | `6236` | `5276afb40220` |

## إعادة التوليد والتدقيق

استُوردت الحزم ودُقِّقت محاذاتها (6,236 آية بالضبط، 0 نقص، 0 تكرار، 0 زيادة، 0 فراغ، وفحص عينات 1:1 و18:10 و36:1 و114:6) عبر السكريبت الموثق:

```bash
python3 scripts/import_quranenc_translations.py
```

ونتائج التدقيق الكاملة محفوظة في `scripts/quranenc_audit_summary.json`.
