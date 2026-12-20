#!/usr/bin/env python3
"""
Documented importer & 6,236-ayah alignment auditor for Tarjuman al-Quran.

Source: QuranEnc.com (official CSV downloads + official surah API for Russian v1.0.1).
Terms & Policies (verified verbatim from https://quranenc.com/en/home #terms-dialog):
  1. No modification, addition, or deletion of the content.
  2. Clearly referring to the publisher and the source (QuranEnc.com).
  3. Mentioning the version number when re-publishing the translation.
  4. Notifying the source (QuranEnc.com) of any note on the translation.
  5. Updating the translation according to the latest version issued from the source (QuranEnc.com).
  6. Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.

Outputs standalone packs to public/translations/<code>.json (NEVER bundled into JS).
Preserves the exact translation text verbatim (no deletions, no additions, no edits).
"""

import csv
import hashlib
import io
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "translations"

SURAH_AYAH_COUNTS = [
    7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98,
    135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
    54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11,
    11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25,
    22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6,
    3, 5, 4, 5, 6
]
TOTAL_AYAHS = sum(SURAH_AYAH_COUNTS)
assert TOTAL_AYAHS == 6236, f"Expected 6236, got {TOTAL_AYAHS}"

EXPECTED_KEYS = []
for s_idx, count in enumerate(SURAH_AYAH_COUNTS, start=1):
    for a_idx in range(1, count + 1):
        EXPECTED_KEYS.append((s_idx, a_idx))

CATALOG = [
    {
        "code": "en",
        "key": "english_rwwad",
        "nameAr": "الإنجليزية",
        "nativeName": "English",
        "direction": "ltr",
        "version": "1.0.22",
        "lastUpdate": "09/12/2026",
        "title": "English Translation - Rowwad Translation Center",
        "titleAr": "الترجمة الإنجليزية - مركز رواد الترجمة",
        "translator": "Rowwad Translation Center (in cooperation with Rabwah Dawah Association, Islamic Content Service Association in Languages, and IslamHouse.com)",
        "translatorAr": "فريق مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com",
        "csvUrl": "https://quranenc.com/downloads/csv/english_rwwad_v1.0.22-csv.1.csv",
    },
    {
        "code": "es",
        "key": "spanish_garcia",
        "nameAr": "الإسبانية",
        "nativeName": "Español",
        "direction": "ltr",
        "version": "1.0.2",
        "lastUpdate": "26/02/2026",
        "title": "Spanish Translation - Isa Garcia",
        "titleAr": "الترجمة الإسبانية (أمريكا اللاتينية) - عيسى غارسيا",
        "translator": "Muhammad Isa Garcia",
        "translatorAr": "محمد عيسى غارسيا",
        "csvUrl": "https://quranenc.com/downloads/csv/spanish_garcia_v1.0.2-csv.1.csv",
    },
    {
        "code": "fr",
        "key": "french_rashid",
        "nameAr": "الفرنسية",
        "nativeName": "Français",
        "direction": "ltr",
        "version": "1.0.3",
        "lastUpdate": "21/06/2026",
        "title": "French Translation - Rachid Maach",
        "titleAr": "الترجمة الفرنسية - رشيد معاش",
        "translator": "Rashid Ma'ash (Rachid Maach)",
        "translatorAr": "رشيد معاش",
        "csvUrl": "https://quranenc.com/downloads/csv/french_rashid_v1.0.3-csv.1.csv",
    },
    {
        "code": "ru",
        "key": "russian_rwwad",
        "nameAr": "الروسية",
        "nativeName": "Русский",
        "direction": "ltr",
        "version": "1.0.1",
        "lastUpdate": "29/03/2026",
        "title": "Russian Translation - Rowwad Translation Center",
        "titleAr": "الترجمة الروسية - مركز رواد الترجمة",
        "translator": "Rowwad Translation Center (in cooperation with Rabwah Dawah Association, Islamic Content Service Association in Languages, and IslamHouse.com)",
        "translatorAr": "فريق مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com",
        "csvUrl": None,
        "apiSuras": True,
    },
    {
        "code": "zh",
        "key": "chinese_suliman",
        "nameAr": "الصينية",
        "nativeName": "中文",
        "direction": "ltr",
        "version": "1.0.8",
        "lastUpdate": "09/10/2025",
        "title": "Chinese Translation - Muhammad Suleiman",
        "titleAr": "الترجمة الصينية - محمد سليمان",
        "translator": "Muhammad Makeen (reviewed by Muhammad Sulaiman and other language experts)",
        "translatorAr": "محمد مكين، مراجعة محمد سليمان وآخرين من المختصين",
        "csvUrl": "https://quranenc.com/downloads/csv/chinese_suliman_v1.0.8-csv.1.csv",
    },
    {
        "code": "id",
        "key": "indonesian_affairs",
        "nameAr": "الإندونيسية",
        "nativeName": "Bahasa Indonesia",
        "direction": "ltr",
        "version": "1.0.1",
        "lastUpdate": "23/06/2025",
        "title": "Indonesian Translation - Ministry of Religious Affairs",
        "titleAr": "الترجمة الإندونيسية - وزارة الشؤون الدينية",
        "translator": "Indonesian Ministry of Religious Affairs (supervised by Rowwad Translation Center)",
        "translatorAr": "وزارة الشؤون الدينية الإندونيسية (بإشراف مركز رواد الترجمة)",
        "csvUrl": "https://quranenc.com/downloads/csv/indonesian_affairs_v1.0.1-csv.1.csv",
    },
    {
        "code": "ur",
        "key": "urdu_junagarhi",
        "nameAr": "الأردية",
        "nativeName": "اردو",
        "direction": "rtl",
        "version": "1.1.3",
        "lastUpdate": "13/08/2025",
        "title": "Urdu Translation - Muhammad Junagarhi",
        "titleAr": "الترجمة الأردية - محمد جوناكرهي",
        "translator": "Muhammad Ibrahim Junagarhi (supervised by Rowwad Translation Center)",
        "translatorAr": "محمد إبراهيم جوناكري (بإشراف مركز رواد الترجمة)",
        "csvUrl": "https://quranenc.com/downloads/csv/urdu_junagarhi_v1.1.3-csv.1.csv",
    },
    {
        "code": "tr",
        "key": "turkish_rwwad",
        "nameAr": "التركية",
        "nativeName": "Türkçe",
        "direction": "ltr",
        "version": "1.0.4",
        "lastUpdate": "28/09/2025",
        "title": "Turkish Translation - Rowwad Translation Center",
        "titleAr": "الترجمة التركية - مركز رواد الترجمة",
        "translator": "Rowwad Translation Center (in cooperation with Rabwah Dawah Association, Islamic Content Service Association in Languages, and IslamHouse.com)",
        "translatorAr": "فريق مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com",
        "csvUrl": "https://quranenc.com/downloads/csv/turkish_rwwad_v1.0.4-csv.1.csv",
    },
    {
        "code": "ku",
        "key": "kurdish_bamoki",
        "nameAr": "الكردية السورانية",
        "nativeName": "کوردی (سۆرانی)",
        "direction": "rtl",
        "version": "1.1.1",
        "lastUpdate": "16/02/2023",
        "title": "Kurdish Translation - Muhammad Salih Bamoki",
        "titleAr": "الترجمة الكردية - محمد صالح باموكي",
        "translator": "Muhammad Salih Bamoki (supervised by Rowwad Translation Center)",
        "translatorAr": "محمد صالح باموكي (بإشراف مركز رواد الترجمة)",
        "csvUrl": "https://quranenc.com/downloads/csv/kurdish_bamoki_v1.1.1-csv.1.csv",
    },
    {
        "code": "sv",
        "key": "swedish_rwwad",
        "nameAr": "السويدية",
        "nativeName": "Svenska",
        "direction": "ltr",
        "version": "1.0.2",
        "lastUpdate": "28/06/2026",
        "title": "Swedish Translation - Rowad Translation",
        "titleAr": "الترجمة السويدية - رواد الترجمة",
        "translator": "Rowwad Translation Center (in cooperation with Rabwah Dawah Association, Islamic Content Service Association in Languages, and IslamHouse.com)",
        "translatorAr": "فريق مركز رواد الترجمة بالتعاون مع جمعية الدعوة بالربوة وجمعية خدمة المحتوى الإسلامي باللغات وموقع IslamHouse.com",
        "csvUrl": "https://quranenc.com/downloads/csv/swedish_rwwad_v1.0.2-csv.1.csv",
    },
]


def http_get_text(url: str, retries: int = 3) -> str:
    last_err = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "TarjumanQuranImporter/1.0"})
            with urllib.request.urlopen(req, timeout=40) as resp:
                return resp.read().decode("utf-8-sig", errors="strict")
        except Exception as err:
            last_err = err
            time.sleep(1.0 * (attempt + 1))
    raise RuntimeError(f"Failed to fetch {url}: {last_err}")


def fetch_from_csv(csv_url: str):
    raw = http_get_text(csv_url)
    reader = csv.reader(io.StringIO(raw))
    rows_map = {}
    duplicates = []
    header_seen = False
    for row in reader:
        if not row:
            continue
        if not header_seen:
            if len(row) >= 4 and row[1].strip().lower() == "sura" and row[2].strip().lower() == "aya":
                header_seen = True
            continue
        if len(row) < 4:
            continue
        try:
            sura = int(row[1].strip())
            aya = int(row[2].strip())
        except ValueError:
            continue
        key = (sura, aya)
        if key in rows_map:
            duplicates.append(key)
        # Preserve exact translation text without modification/addition/deletion.
        # Only remove pure surrounding carriage return/newline artifacts if present.
        rows_map[key] = row[3].strip("\r\n")
    if not header_seen:
        raise RuntimeError(f"CSV header (id,sura,aya,translation,...) not found in {csv_url}")
    return rows_map, duplicates, "csv"


def fetch_from_api_suras(translation_key: str):
    rows_map = {}
    duplicates = []
    for sura_num in range(1, 115):
        url = f"https://quranenc.com/api/v1/translation/sura/{translation_key}/{sura_num}"
        data = json.loads(http_get_text(url))
        items = data.get("result") or []
        for item in items:
            sura = int(item["sura"])
            aya = int(item["aya"])
            key = (sura, aya)
            if key in rows_map:
                duplicates.append(key)
            rows_map[key] = str(item.get("translation", "")).strip("\r\n")
        if sura_num % 20 == 0:
            print(f"    fetched suras 1..{sura_num}/114 for {translation_key}", flush=True)
    return rows_map, duplicates, "api-sura"


def audit_and_build_verses(rows_map, duplicates, expected_keys):
    missing = [k for k in expected_keys if k not in rows_map]
    extra = [k for k in rows_map if k not in set(expected_keys)]
    verses = []
    empties = []
    for k in expected_keys:
        txt = rows_map.get(k, "")
        if not txt.strip():
            empties.append(k)
        verses.append(txt)
    return {
        "verses": verses,
        "count": len(verses),
        "missing": missing,
        "extra": extra,
        "duplicates": duplicates,
        "empties": empties,
    }


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    selected = set(sys.argv[1:])
    report = []

    for entry in CATALOG:
        if selected and entry["code"] not in selected:
            continue
        code = entry["code"]
        key = entry["key"]
        print(f"\n==> [{code}] {key} (v{entry['version']}) ...", flush=True)
        if entry.get("csvUrl"):
            rows_map, duplicates, method = fetch_from_csv(entry["csvUrl"])
            origin_url = entry["csvUrl"]
        else:
            rows_map, duplicates, method = fetch_from_api_suras(key)
            origin_url = f"https://quranenc.com/api/v1/translation/sura/{key}/{{1..114}}"

        audit = audit_and_build_verses(rows_map, duplicates, EXPECTED_KEYS)
        print(
            f"    method={method} count={audit['count']} missing={len(audit['missing'])} "
            f"extra={len(audit['extra'])} dup={len(audit['duplicates'])} empty={len(audit['empties'])}",
            flush=True,
        )
        if audit["missing"] or audit["extra"] or audit["duplicates"] or audit["empties"] or audit["count"] != 6236:
            print(f"    ERROR sample missing={audit['missing'][:5]} extra={audit['extra'][:5]} dup={audit['duplicates'][:5]} empty={audit['empties'][:5]}")
            sys.exit(1)

        pack_obj = {
            "code": code,
            "key": key,
            "version": entry["version"],
            "lastUpdate": entry["lastUpdate"],
            "direction": entry["direction"],
            "title": entry["title"],
            "titleAr": entry["titleAr"],
            "translator": entry["translator"],
            "translatorAr": entry["translatorAr"],
            "source": "QuranEnc.com",
            "sourceUrl": f"https://quranenc.com/en/browse/{key}",
            "downloadOriginUrl": origin_url,
            "licenseUrl": "https://quranenc.com/en/home",
            "licenseSummary": (
                "Contents downloaded verbatim from QuranEnc.com and re-published without "
                "modification, addition, or deletion under QuranEnc.com Terms and Policies "
                "(attribution, version number, updates, no inappropriate ads)."
            ),
            "ayahCount": 6236,
            "verses": audit["verses"],
        }

        out_path = OUT_DIR / f"{code}.json"
        payload_bytes = json.dumps(pack_obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        out_path.write_bytes(payload_bytes)
        sha256 = hashlib.sha256(payload_bytes).hexdigest()

        # Verify beginning (1:1 -> idx 0, 1:2 -> idx 1), middle (18:10, 36:1), end (114:6 -> idx 6235)
        def idx_of(s, a):
            return sum(SURAH_AYAH_COUNTS[: s - 1]) + (a - 1)

        samples = {
            "1:1": audit["verses"][idx_of(1, 1)][:100],
            "1:2": audit["verses"][idx_of(1, 2)][:100],
            "18:10": audit["verses"][idx_of(18, 10)][:100],
            "36:1": audit["verses"][idx_of(36, 1)][:100],
            "114:6": audit["verses"][idx_of(114, 6)][:100],
        }
        info = {
            "code": code,
            "key": key,
            "version": entry["version"],
            "lastUpdate": entry["lastUpdate"],
            "method": method,
            "bytes": len(payload_bytes),
            "sha256": sha256,
            "ayahCount": audit["count"],
            "samples": samples,
        }
        report.append(info)
        print(f"    SAVED {out_path.name}: {len(payload_bytes)} bytes ({len(payload_bytes)/(1024*1024):.2f} MB) sha256={sha256[:12]}", flush=True)
        print(f"    1:1   -> {samples['1:1']}", flush=True)
        print(f"    36:1  -> {samples['36:1']}", flush=True)
        print(f"    114:6 -> {samples['114:6']}", flush=True)

    summary_path = ROOT / "scripts" / "quranenc_audit_summary.json"
    summary_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDONE! {len(report)} packs verified & saved to {OUT_DIR}")


if __name__ == "__main__":
    main()
