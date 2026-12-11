# KALIT (RuMorph)

O'zbek tilida so'zlashuvchilar uchun rus tilini o'rganish platformasi. Windows va Android'da ishlaydi.

- **Ilova nomi:** KALIT (ilgari Zabon, undan oldin Tilsim). Ichki nomlar (`uz.tilsim.app`, `tilsim_core`) o'zgarmagan, ma'lumotlar va yangilanishlar shu nomlarga bog'liq
- **Ichki loyiha nomi:** RuMorph / RussianMorph
- **Repozitoriy:** `git@github.com:Coder-Dostonbe/RuMorph.git`
- **Foydalanish:** shaxsiy sinov uchun. Ommaga chiqarilmaydi.

## Yuklab olish

| Platforma | Fayl |
| --------- | ---- |
| Android | [**KALIT-android.apk**](https://github.com/Coder-Dostonbe/RuMorph/releases/download/dev/KALIT-android.apk) |
| Windows | [**KALIT-windows-setup.exe**](https://github.com/Coder-Dostonbe/RuMorph/releases/download/dev/KALIT-windows-setup.exe) |

Havolalar har doim `main` branch'ning testlardan o'tgan oxirgi build'iga olib boradi.
Bu sinov versiyalari: Windows o'rnatuvchisi imzolanmagan (SmartScreen chiqsa: **More info → Run anyway**),
Android'da "noma'lum manbadan o'rnatish"ga ruxsat berish kerak.

## Holat

| Bosqich | Holat |
| ------- | ----- |
| 0 — ArabMorph tahlili, arxitektura, roadmap | Tasdiqlangan |
| 1 — Architecture & Foundation | **Tayyor.** Telefonda Python ~1.7 s da ishga tushadi; Cloudflare CPU o'lchovi deploy'dan keyin ([hisobot](docs/PHASE-1.md)) |
| 2 — Rus grammar engine | Tayyor |
| 3 — O'quv modullari | Tayyor (hisob, sinxronlash, urg'u bilan) |
| 4 — Nutq | Qisman: talaffuz va ovoz paketlari bor, STT yo'q |
| 5–6 | Boshlanmagan (AI, kontent paketlari) |
| 7 — Gamifikatsiya | Qisman: ketma-ket kunlar, kunlik maqsad, 12 oylik faollik; XP va daraja yo'q |
| 8 — Windows & Android | Tayyor; dizayn qayta qurildi ([hisobot](docs/REDESIGN-REPORT.md)), haqiqiy qurilmada sinash qoldi |

Batafsil holat: [`docs/LOYIHA.md`](docs/LOYIHA.md), 13-bo'lim.

## Tuzilma

```
apps/client/   Vue 3 + TS ilova, Tauri 2 (Windows + Android), Pyodide Web Worker
apps/api/      Cloudflare Python Worker: auth, sync, tarjimalar, audio (PostgreSQL / Hyperdrive)
core/          tilsim_core — Python domen logikasi (faqat stdlib), ilovada Pyodide orqali
db/            PostgreSQL va SQLite migratsiyalari
brand/         logo va ikonkalar manbasi
tools/         ma'lumot tayyorlash vositalari (lug'at, urg'u, talaffuz, tarjimalar, ikonkalar)
docs/          topshiriq, qarorlar, arxitektura, o'rnatish, bosqich hisobotlari
```

O'rnatish va ishga tushirish: [`docs/SETUP.md`](docs/SETUP.md).

## Hujjatlar

| Fayl | Mazmuni |
| ---- | ------- |
| [`docs/LOYIHA.md`](docs/LOYIHA.md) | **Loyiha haqida to'liq ma'lumot**: arxitektura, bo'limlar, ma'lumotlar, holat, cheklovlar, testlar |
| [`docs/REDESIGN-PROMPT.md`](docs/REDESIGN-PROMPT.md) | Windows + Android dizaynini qayta qurish topshirig'i (bajarildi) |
| [`docs/REDESIGN-REPORT.md`](docs/REDESIGN-REPORT.md) | Dizayn qayta qurilishi yakuniy hisoboti |
| [`docs/REDESIGN-1-AUDIT.md`](docs/REDESIGN-1-AUDIT.md) | Dizayn qayta qurilishi, 1-bosqich: audit va hisobot |
| [`docs/MASTER_PROMPT.md`](docs/MASTER_PROMPT.md) | Loyihaning asosiy texnik topshirig'i (o'zgartirilmagan asl matn) |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Qabul qilingan qarorlar jurnali (topshiriqqa qo'shimchalar) |
| [`docs/SETUP.md`](docs/SETUP.md) | O'rnatish: Neon, Cloudflare, Windows va Android build |
| [`docs/PHASE-1.md`](docs/PHASE-1.md) | 1-bosqich hisoboti |
| [`docs/01-ARABMORPH-TAHLIL-VA-ARXITEKTURA.md`](docs/01-ARABMORPH-TAHLIL-VA-ARXITEKTURA.md) | ArabMorph tahlili, arxitektura, bazalar, AI Gateway, platformalar, roadmap, xavflar |
| [`brand/`](brand/) | Ilova logosi va ikonkalar manbasi |
| [`CLAUDE.md`](CLAUDE.md) | Loyiha ustida ishlaydigan AI uchun ish qoidalari |

## Git qoidasi

**Har bir yangilanish shu repozitoriyga push qilinadi:**

```
git@github.com:Coder-Dostonbe/RuMorph.git
```

- Asosiy branch: `main`.
- Har bir tugallangan qadam alohida commit bo'ladi (`feat: …`, `fix: …`, `docs: …`, `chore: …`).
- Push qilishdan oldin testlar o'tishi kerak (kod paydo bo'lgandan keyin).
- Secrets (API kalitlar, `.env`, signing kalitlari, keystore) hech qachon commit qilinmaydi.

Kompyuterdagi nusxa: `Desktop/RuMorph`.
