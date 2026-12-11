# KALIT (RuMorph) — loyiha haqida to'liq ma'lumot

*Holat: 2026-12-02, Windows + Android dizayni qayta qurilgandan keyin.*

Bu hujjat loyihaga yangi kelgan har qanday ishlab chiquvchi yoki AI agent uchun yozilgan. Unda loyiha nima ekani, qanday tuzilgani, nima tayyor, nima qolgani va qanday qoidalar bilan ishlanishi yozilgan. Ishni boshlashdan oldin to'liq o'qing.

Boshqa hujjatlar bilan bog'liqligi:

| Fayl | Nima uchun |
| ---- | ---------- |
| [`CLAUDE.md`](../CLAUDE.md) | AI uchun qat'iy ish qoidalari (qisqa). Shu hujjatdan ustun turadi. |
| [`docs/MASTER_PROMPT.md`](MASTER_PROMPT.md) | Asl texnik topshiriq (o'zgartirilmaydi). |
| [`docs/DECISIONS.md`](DECISIONS.md) | Qabul qilingan barcha qarorlar jurnali. Topshiriqdan farq qilsa, qaror yutadi. |
| [`docs/01-ARABMORPH-TAHLIL-VA-ARXITEKTURA.md`](01-ARABMORPH-TAHLIL-VA-ARXITEKTURA.md) | Dastlabki arxitektura, roadmap, xavflar. |
| [`docs/SETUP.md`](SETUP.md) | O'rnatish: Neon, Cloudflare, Windows va Android build, kalitlar. |
| [`docs/PHASE-1.md`](PHASE-1.md) | 1-bosqich hisoboti va o'lchovlar. |
| [`docs/REDESIGN-PROMPT.md`](REDESIGN-PROMPT.md) | Windows + Android dizaynini qayta qurish topshirig'i (bajarildi). |
| [`docs/REDESIGN-REPORT.md`](REDESIGN-REPORT.md) | Dizayn qayta qurilishi yakuniy hisoboti: nima qilindi, Liquid Glass, ko'rsatkichlar manbasi, cheklovlar. Liquid Glass 2026-12-11 da olib tashlangan. |

---

## 1. Loyiha nima

**KALIT** — o'zbek tilida so'zlashuvchilar uchun rus tilini o'rganish ilovasi. Windows va Android'da ishlaydi.

| | |
| - | - |
| Ko'rinadigan nom | **KALIT** (ilgari Zabon, undan oldin Tilsim). Shior: "O'rgan. So'zla. Rivojlan." |
| Ichki nomlar | RuMorph / RussianMorph (loyiha), `tilsim_core` (Python paketi), `uz.tilsim.app` (ilova identifikatori). **Ichki nomlar o'zgartirilmaydi**: ma'lumotlar, yangilanishlar va Android imzosi ularga bog'liq. |
| Egasi | Doston (GitHub: `Coder-Dostonbe`) |
| Repozitoriy | `git@github.com:Coder-Dostonbe/RuMorph.git`, branch `main` |
| Kompyuterdagi nusxa | `Desktop/RuMorph` |
| Foydalanish | Shaxsiy sinov. Ommaga chiqarilmaydi. APK Play Store'siz o'rnatiladi, Windows o'rnatuvchisi imzolanmagan. |
| Asos | Doston'ning ArabMorph loyihasi (`Desktop/arabmorph-ai`) arxitekturasidan ilhomlangan. **ArabMorph faqat o'qiladi, unga hech narsa yozilmaydi.** |

Asosiy g'oya: rus tili grammatikasini (so'z shakllari, kelishiklar, tuslanish) **lug'atga asoslangan, ishonchli engine** tushuntiradi, ilova esa lug'at, kartochkalar, mashqlar, o'qish va talaffuz orqali o'rgatadi. Engine bilmagan narsani taxmin qilmaydi.

---

## 2. Qat'iy qoidalar

Bular `CLAUDE.md` dan. Har qanday ishda amal qiladi.

1. **ArabMorph** (`Desktop/arabmorph-ai`) faqat o'qiladi.
2. **Claude API kaliti** faqat serverda (Cloudflare Worker secrets). Ilova, frontend yoki desktop ichida hech qachon.
3. **AI faqat backend'dagi AI Gateway orqali.** Ilova Claude API bilan to'g'ridan-to'g'ri bog'lanmaydi.
4. **Grammar engine noto'g'ri natijani `ok` deb qaytarmaydi.** Ishonch yetmasa: `ambiguous` yoki `error`, sababi bilan.
5. **Soxta narsa yo'q:** ishlamaydigan funksiya, soxta statistika, demo ma'lumot, hech qayerga olib bormaydigan tugma.
6. **Offline ishlamaydigan funksiya** "internet kerak" deb aniq aytadi.
7. **Tashqi lug'at yoki ma'lumot bazasi** importidan oldin litsenziyani Doston tasdiqlaydi.
8. **Katta yangi kutubxona** qo'shishdan oldin so'raladi.
9. **Har bir UI matni uch tilda:** `uz`, `ru`, `en`. O'zbekcha (lotin) asosiy.
10. **Emoji ishlatilmaydi** (ilovada ham, commit'larda ham).

Ish uslubi:

- Doston bilan **o'zbek tilida, qisqa va aniq** gaplashiladi. Texnik terminlar inglizcha bo'lishi mumkin.
- Ish bosqichma-bosqich boradi. Har bosqich oxirida hisobot: nima qilindi, qaysi fayllar, testlar natijasi, nima qoldi. **Keyingi bosqich faqat Doston tasdiqlagandan keyin.**
- Muhim qarorlar `docs/DECISIONS.md` ga sana, qaror va "kim" bilan yoziladi.

---

## 3. Git va relizlar

- Har bir tugallangan qadam alohida commit: `feat: …`, `fix: …`, `docs: …`, `chore: …`, `test: …`.
- Commit muallifi: `Coder-Dostonbe <yusupovdostonbek21@gmail.com>`. AI yozgan commit'larda xabar oxirida `Co-Authored-By` qatori.
- **Push'dan oldin barcha testlar o'tishi shart.**
- Faqat oddiy push. Force push va tarixni qayta yozish yo'q.
- **Secrets hech qachon commit qilinmaydi:** `.env`, `.dev.vars`, API kalitlar, Tauri updater private key, Android keystore, sertifikatlar.
- Har bir yangilanish push qilinadi va `Desktop/RuMorph` ham yangilanadi.

### CI/CD (`.github/workflows/`)

`ci.yml` har bir `main` push'ida ishlaydi:

| Job | Nima qiladi |
| --- | ----------- |
| `core` | `tilsim_core` pytest; tarjimalar, talaffuz, urg'u vositalari testlari; lug'at OpenCorpora eksportiga mosligi |
| `api` | API pytest haqiqiy PostgreSQL bilan; Pyodide ichida Web Crypto PBKDF2 |
| `api-worker` | API haqiqiy Workers runtime'da (`pywrangler dev`): register, login, refresh, me |
| `client` | `vue-tsc`, `vite build`, vitest (tilsim_core haqiqiy Pyodide'da) |
| `windows` | `cargo test` va NSIS o'rnatuvchi |
| `android` | Release APK (arm64 + armv7), imzolash |
| `deploy-api` | Testlardan keyin: Neon migratsiyalari, `pywrangler deploy`, `/health` tekshiruvi |
| `publish` | GitHub Release **"dev"** ni shu commit build'lari bilan almashtiradi |

Versiya: `0.1.<run raqami>`.

"dev" release fayllari:
- `KALIT-windows-setup.exe`
- `KALIT-android.apk`
- `latest.json` (Windows updater)
- `android.json` (Android yangilanishi)

Qo'lda ishga tushadigan workflow'lar:
- `stress.yml` — urg'u ma'lumotini Wiktionary'dan tuzadi (`stress-data` pre-release).
- `pronunciations.yml` — Commons talaffuz ro'yxatini tuzadi (`pronunciations-data`).
- `voice-packs.yml` — Vosk ovoz paketlarini tuzadi (`voice-packs`).

Bu uchala workflow'ning natijasi ko'rib chiqilgandan keyin commit qilinadi.

---

## 4. Arxitektura

```
┌──────────────────────────── Qurilma (Windows / Android) ────────────────────────────┐
│  Tauri 2 shell (Rust)                                                               │
│   ├─ WebView: Vue 3 + TypeScript + Pinia + vue-router  (apps/client/src)            │
│   │    ├─ Web Worker: Pyodide → tilsim_core (Python, stdlib)  ← grammar, SRS, stats │
│   │    └─ SQLite (tauri-plugin-sql): foydalanuvchi ma'lumoti, outbox                │
│   ├─ Secret xotira: Windows Credential Manager / Android yopiq papka                │
│   ├─ Updater: Windows tauri-plugin-updater; Android o'z plagini (tilsim-update)     │
│   └─ TTS: Windows speechSynthesis; Android o'z plagini (tilsim-tts)                 │
└──────────────────────────────────────┬──────────────────────────────────────────────┘
                                       │ HTTPS (JWT)
┌──────────────────────────────────────▼──────────────────────────────────────────────┐
│  Cloudflare Python Worker  "zabon-api"  (apps/api, framework'siz)                   │
│   auth · account · sync · translations · audio proxy · voice packs                  │
│   Hyperdrive "zabon-db" → Neon PostgreSQL                                            │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

Asosiy qarorlar ("B variant", 2026-11-19):

- Domen logikasi (grammar engine, SRS, statistika, mashqlar, imlo, o'qish tahlili) **Python'da**, faqat standart kutubxona. Qurilmada Pyodide, serverda Python Workers'da ishlaydi.
  - Arxitektura testi stdlib'dan tashqari importni taqiqlaydi.
- Interfeys va ma'lumot qatlami (SQLite, sync, API klienti) **Vue 3 + TypeScript**.
- **Bitta klient ikkala platforma uchun.** Platforma `src/app/platform.ts` da aniqlanadi:
  - `platform`: `windows` | `android` | `browser`.
  - `compact`: Android yoki 760 px dan tor oyna.
- Barcha og'ir hisob qurilmada. Server faqat auth, sync, tarjimalar va proksi. Sabab: Workers bepul tarifida 10 ms CPU.
- Ilova offline ishlaydi. Server faqat hisob, sinxronlash, umumiy tarjimalar va audio yuklash uchun kerak.

### Pyodide ishga tushishi

- Telefonda noldan 8–10 soniya edi. Shuning uchun xotira snapshot'i IndexedDB'da saqlanadi.
- Keyingi ochilishlar taxminan **1.7 soniya**.
- Birinchi ochilish, ya'ni snapshot yaratish, taxminan 14 soniya. Bu faqat o'rnatilganda yoki core yangilanganda bo'ladi.
- Snapshot 30 MiB dan katta bo'lsa, Pyodide 314.0.8 uni tiklay olmaydi. Shu sababli `runtime.ts` tiklashdan oldin `Module.growMemory` chaqiradi.

---

## 5. Papkalar tuzilishi

```
RuMorph/
├─ CLAUDE.md                AI uchun qoidalar
├─ README.md                qisqa tavsif, yuklab olish havolalari
├─ docs/                    hujjatlar (yuqoridagi jadval)
├─ brand/                   FLOW ikonkasi: kalit-icon.png, kalit-android-{bg,fg}.png, kalit-android.json
├─ core/                    tilsim_core (Python)
│  ├─ src/tilsim_core/
│  │  ├─ bridge.py          JSON ko'prik: ilova shu orqali chaqiradi (OPS jadvali)
│  │  ├─ engine/            grammar engine
│  │  ├─ srs.py             SM-2 kartochka jadvali
│  │  ├─ stats.py           dashboard va taqvim statistikasi
│  │  ├─ exercises.py       mashq generatsiyasi
│  │  ├─ reading.py         o'qish matni tahlili
│  │  ├─ spell.py           imlo tekshiruvi
│  │  └─ data/              ru_core.json (lug'at), ru_stress.json (urg'u)
│  └─ tests/                pytest + corpus (qo'lda tekshirilgan misollar)
├─ apps/
│  ├─ client/               Vue ilova + Tauri
│  │  ├─ src/
│  │  │  ├─ App.vue         shell: SidebarNav (desktop) / BottomNav (compact)
│  │  │  ├─ main.ts, style.css (dizayn tokenlari)
│  │  │  ├─ app/            nav.ts (menyu, mobil tablar, bo'lim guruhlari), router.ts, platform.ts, device.ts,
│  │  │  │                  refresh.ts (kontentni yangilash), reloadKeys.ts (F5 / Ctrl+R / Ctrl+Shift+R), toast.ts
│  │  │  ├─ views/          har bir bo'lim sahifasi
│  │  │  ├─ ui/             umumiy komponentlar (AppIcon, WordDialog, grammar/…), motion.ts, countUp.ts
│  │  │  │  ├─ base/        StatTile, ProgressRing/Bar, EmptyState, SkeletonBlock, BottomSheet, CoreLoading, AppToast
│  │  │  │  ├─ nav/         SidebarNav, BottomNav, magnify.ts (alifbo ustuni)
│  │  │  │  ├─ brand/       SplashIntro (ochilish animatsiyasi)
│  │  │  │  ├─ home/        Bosh sahifa bo'limlari
│  │  │  │  └─ activity/    haftalik grafik, 12 oylik heatmap
│  │  │  ├─ stores/         Pinia store'lar
│  │  │  ├─ core/           Pyodide runtime, worker, protocol, grammar.ts (tiplar)
│  │  │  ├─ data/           SQLite (db.ts), records, secrets, translations.json, …
│  │  │  ├─ sync/           sinxronizatsiya engine, tarjimalar sync
│  │  │  ├─ api/            HTTP klient va tiplar
│  │  │  ├─ pronunciation/  audio pleer, kesh, qurilma ovozi, kreditlar
│  │  │  ├─ dictionary/     alifbo tartibi, so'zlar ro'yxati, yo'nalish, saqlash, qismlab chizish, scroll spy
│  │  │  ├─ admin/          vaqtinchalik admin panel qismlari
│  │  │  └─ i18n/           uz.ts, ru.ts, en.ts, index.ts
│  │  ├─ public/            brand/kalit.png, py/ (core paketi), pyodide/
│  │  ├─ scripts/           copy-pyodide.mjs, pack-core.mjs
│  │  ├─ tests/             vitest
│  │  └─ src-tauri/
│  │     ├─ src/            lib.rs, secret.rs, update.rs, tts.rs, export.rs, window.rs
│  │     ├─ plugins/        tilsim-update, tilsim-tts (o'z Kotlin kodimiz)
│  │     ├─ windows/        hooks.nsh (NSIS: eski Zabon'ni o'chirish, ikonka keshini yangilash)
│  │     ├─ icons/          `tauri icon` bilan yaratilgan, commit qilingan (brand/README.md)
│  │     └─ tauri.conf.json productName "KALIT", identifier "uz.tilsim.app"
│  └─ api/                  Cloudflare Python Worker
│     ├─ src/tilsim_api/    app.py (ROUTES), auth, tokens, passwords, sync,
│     │                     translations, audio, validation, webcrypto, …
│     ├─ scripts/migrate.py
│     └─ tests/             pytest (haqiqiy PostgreSQL), js/ (node --test)
├─ db/
│  ├─ postgres/migrations/  0001_init … 0004_translation_examples
│  └─ sqlite/migrations/    0001_init … 0005_translation_examples
└─ tools/                   ma'lumot tayyorlash vositalari (ilovaga kirmaydi)
   ├─ lexicon/              OpenCorpora eksporti, seed_lemmas.txt, errata.txt
   ├─ stress/               Wiktionary urg'u builder
   ├─ pronunciation/        Commons ro'yxati, Vosk paketlari
   ├─ translations/         merge.py, drafts.py
   └─ brand/                build_flow_icons.py (Pillow, NumPy)
```

Hajmi: Python core taxminan 4 500 qator, klient (Vue + TS) taxminan 11 700 qator.

---

## 6. Grammar engine (`core/src/tilsim_core/engine/`)

**Lug'atga asoslangan.** Ma'lumot `data/ru_core.json` da, versiya 0.3.0:

- OpenCorpora paradigmalari (CC BY-SA 3.0). Ular `pymorphy3-dicts-ru` nusxasidan `tools/lexicon/export_opencorpora.py` bilan eksport qilinadi. pymorphy3 faqat eksport vositasi, ilova ichida yo'q.
- Seed ro'yxati (taxminan 320 ta A1–A2 lemma) va wordfreq (CC BY-SA 4.0) bo'yicha eng ko'p ishlatiladigan 3000 lemma. Jami **3023 lemma**, taxminan B1 daraja.
- Har bir so'zning chastotasi saqlanadi. Omonimlar chastota bo'yicha tartiblanadi, lekin birortasi tashlab yuborilmaydi.
- Leksema ID'si lemma va grammemalardan tuziladi (`книга|NOUN,inan,femn`), fayldagi o'rnidan emas. Shuning uchun lug'at kengayganda foydalanuvchi ma'lumoti to'g'ri so'zga bog'liq qoladi.
- OpenCorpora'da topilgan xatolar `tools/lexicon/errata.txt` da hujjatlashtirilib tuzatiladi.

| Modul | Vazifasi |
| ----- | -------- |
| `normalize.py` | Matnni tozalash: ё/е, urg'u belgilari (U+0301, U+0300) olib tashlanadi |
| `lexicon.py` | Lug'at, shakl indeksi, urg'u (`stress`, `accented`, `accent()`) |
| `analyze.py` | So'z tahlili → `Reading` ro'yxati; noto'g'ri urg'u qo'yilsa `stress_differs` izohi |
| `tables.py` | Paradigma jadvallari. Qo'shma kelasi zamon (буду читать) быть shakllaridan quriladi va "yasalgan" deb belgilanadi |
| `classify.py` | Turlar: fe'l tuslanishi (shaxs qo'shimchalaridan), olmosh turlari (yopiq ro'yxat), istisnolar |
| `rules.py`, `catalog.py` | Grammatik qoidalar katalogi (uz/ru/en) |
| `invariable.py` | O'zgarmaydigan so'zlar: ravish, predlog, bog'lovchi, yuklama, undov, holat so'zi (43 qoida) |
| `prepositions.py` | Predlog → kelishik, har bir ma'no uch tilda (20 predlog) |
| `context.py` | Iboralar va kontekst |
| `search.py` | Lug'at qidiruvi |
| `tag.py`, `grammemes.py` | OpenCorpora teglari va ularning nomlari |
| `messages.py` | Engine xabarlari uch tilda |

Tamoyillar:

- Lug'atda yo'q shakl haqida engine hech narsa demaydi va o'zi yasab ham bermaydi.
- Ikki yo'nalishli tekshiruv: har bir shakl tahlilda topiladi va teg bo'yicha qayta yasaladi. Bu testda tekshiriladi.
- Ishonch yetmasa, natija `ambiguous` yoki `error`, sababi bilan.

### Urg'u (`data/ru_stress.json`)

- **Manba:** Wiktionary (CC BY-SA 4.0), wiktextract / kaikki.org nusxasi, 2026-10-30.
- **Qanday tuziladi:** `tools/stress/build.py` har bir OpenCorpora shaklini yozilishi va grammemalari bo'yicha Wiktionary shakliga moslaydi.
  - Omograflar tus, o'timlilik, rod va jonlilik bo'yicha ajratiladi.
  - Manbalar kelishmasa yoki omograf hal bo'lmasa, urg'u qo'yilmaydi.
- **Natija:** 2963 / 3023 lemma. Ikki va undan ko'p bo'g'inli shakllarning 89% i (78 221 / 88 201).
- **Ko'rsatish qoidasi:** urg'u bir bo'g'inli so'zlarga va urg'usi ё da bo'lgan so'zlarga qo'yilmaydi.
- **Kodlash:** har bir leksema uchun bitta satr, har bir shakl uchun bitta belgi.
  - `0`: noma'lum.
  - `1`, `2`, …: urg'u nechanchi unlida ekani.
  - `*`: bir nechta urg'u, ular `variants` da.

### Ko'prik (`bridge.py`)

Ilova engine'ni faqat `bridge.py` orqali chaqiradi: JSON so'rov va JSON javob. Xatolar kod bilan qaytadi, traceback tashqariga chiqmaydi.

Operatsiyalar (`OPS`):

- **Xizmat:** `version`, `echo`, `warmup`, `lexicon_info`
- **Grammatika:** `analyze`, `lexeme`, `phrase`, `inflect`, `rules`, `grammemes`, `grammar`, `rule_examples`, `prepositions`
- **Lug'at:** `search`, `words`
- **Statistika:** `stats`, `calendar`
- **O'qish va imlo:** `reading`, `spellcheck`
- **Mashqlar:** `exercises`
- **Kartochkalar:** `srs_review`, `srs_preview`, `srs_queue`

TypeScript tiplari `apps/client/src/core/grammar.ts` da.

---

## 7. Ilova bo'limlari

Menyu `src/app/nav.ts` da, yo'nalishlar `src/app/router.ts` da (hash history). Faqat tayyor bo'limlar menyuda bor, bo'sh sahifa yo'q.

| Yo'nalish | Nomi (uz) | Fayl | Nima qiladi |
| --------- | --------- | ---- | ----------- |
| `/` | Bosh sahifa | `HomeView.vue` | Salomlashish, kunlik maqsad va tezkor amallar, ketma-ket kunlar, natijalar, haftalik grafik va 12 oylik heatmap, oxirgi so'zlar |
| `/dictionary` | Lug'at | `DictionaryView.vue` | Ikki yo'nalish (dumaloq RU ↔ UZ tugmasi), qidiruv, turkum filtri, so'z kartalari (ovoz, yulduzcha), moslashuvchan grid, alifbo ustuni, so'z oynasi (`WordDialog.vue`). Batafsil: [DICTIONARY-REDESIGN.md](DICTIONARY-REDESIGN.md) |
| `/cards` | Kartochkalar | `FlashcardsView.vue` | SM-2 takrorlash (4 tugma: qaytadan, qiyin, yaxshi, oson) |
| `/reading` | O'qish | `ReadingView.vue` | Foydalanuvchi qo'shgan matnlar, so'zlarni tahlil qilish, o'qish vaqti |
| `/tests` | Mashqlar | `TestsView.vue` | Mashqlar va "tez javob" o'yini (`QuestionCard.vue`) |
| `/grammar` | Grammatika | `GrammarView.vue` | Qoidalar katalogi, misollar, predloglar |
| `/spell` | Imlo | `SpellView.vue` | Imlo tekshiruvi. Lug'atda yo'q so'zni xato demaydi |
| `/calendar` | Taqvim | `CalendarView.vue` | Oylik taqvim: har kuni nima qilingani va qancha kartochka kutayotgani |
| `/analyze` | Tahlil | `AnalyzeView.vue` | So'z yoki matnning morfologik tahlili (statistika emas) |
| `/more` | Barcha bo'limlar | `MoreView.vue` | Telefonda barcha bo'limlar, 5 guruhda, tavsifi bilan |
| `/account` | Hisob | `AccountView.vue` | Ro'yxatdan o'tish, kirish, sinxronlash, qurilmalar |
| `/settings` | Sozlamalar | `SettingsView.vue` | Til, mavzu, kunlik maqsad, ovoz paketi |
| `/about` | Ilova haqida | `AboutView.vue` | Versiya, manbalar va litsenziyalar, talaffuz mualliflari |
| `/admin` | Admin | `AdminView.vue` | Vaqtinchalik, yashirin (7-bo'limga qarang) |

Navigatsiya:

- **Desktop:** chap sidebar (`ui/nav/SidebarNav.vue`), `NAV` tartibida.
  - Bo'limlar guruhlangan (sarlavhalar bilan). Joriy sahifani surilib boruvchi "pill" va chapdagi FLOW gradient chiziq belgilaydi.
  - Sidebar'ni faqat ikonkalar holatiga yig'ish mumkin (`sidebar_collapsed` sozlamasi).
- **Compact rejim** (Android yoki 760 px dan tor oyna): pastki menyu (`ui/nav/BottomNav.vue`, `MOBILE_TABS`).
  - Tablar: Bosh sahifa, Lug'at, O'rganish (`/cards`), Mashqlar, Bo'limlar (`/more`). Tahlil "Bo'limlar"da.
  - Joriy tabni ostidagi FLOW chiziq (surilib boradi) va ikonka ortidagi pill belgilaydi.
  - "Barcha bo'limlar"da tabi bor sahifalar takrorlanmaydi (`moreRoutes`).
  - Tortib yangilash (`ui/PullToRefresh.vue`): sahifa eng tepada bo'lsa, pastga tortilganda kontent haqiqatan yangilanadi (3-bo'lim pastida).
  - O'z tabi bo'lmagan sahifa (`tabIndex()`) "Bo'limlar"ga tegishli.
  - Menyu `--nav-inset` ustida turadi. Telefonda matn maydoni fokuslanganda yashirinadi.
  - "Barcha bo'limlar" `SECTION_GROUPS` bo'yicha guruhlangan. Har bir bo'lim faqat bitta guruhda bo'ladi; buni test tekshiradi.
- Liquid Glass 2026-12-11 da olib tashlandi (DECISIONS.md).
- **Fon** (`ui/AmbientBackground.vue`) — harakatsiz SVG: FLOW ikonkasidagi uch lenta (ko'k, binafsha, iliq) xira va yumshatilgan holda.
- **Ochilish animatsiyasi** (`ui/brand/SplashIntro.vue`) — FLOW belgisi, ikki lenta chiziladi, tovush to'lqini bir marta "gapiradi", ~1.5 s. Har sessiyada bir marta; reduced motion'da qisqa va harakatsiz.
- **Yangilash:**
  - Telefonda tortib yangilash, Windows'da F5 / Ctrl+R: sahifa qayta yuklanmaydi. Qurilmadagi ma'lumot (so'zlarim, kartochkalar, ochiq sahifalar) qayta o'qiladi; internet bo'lsa hisob (kirilgan bo'lsa) va tarjimalar sinxronlanadi. Bir vaqtda faqat bitta yangilash ishlaydi. Natija xabarda: "Yangilandi", "Internet kerak…", yoki server xatosi.
  - Takrorlash yoki test davomida yangilash bloklanadi (navbat o'zgarmasligi uchun).
  - Ctrl+Shift+R, Ctrl+F5, Shift+F5: ilova to'liq qayta yuklanadi. Yozilgan matn yoki tugallanmagan mashq bo'lsa, avval so'raladi. Sahifa (hash) va hisob qurilmadan tiklanadi.

### Muhim komponentlar (`src/ui/`)

- `base/`: dizayn tizimining umumiy qismlari:
  - `StatTile` (noma'lum qiymat "—", raqam sanab chiqadi);
  - `ProgressRing`, `ProgressBar`;
  - `EmptyState`, `SkeletonBlock`;
  - `BottomSheet` (telefonda pastdan, kompyuterda dialog);
  - `CoreLoading` (Pyodide ishga tushayotganda).
- `home/`, `activity/`: Bosh sahifa bo'limlari, haftalik grafik va heatmap (strelka tugmalari, tooltip, sheet).
- `AppIcon.vue`: ilovaning ikonkalar to'plami.
- `WordDialog.vue`: so'z oynasi. Unda tarjima, misollar, paradigma jadvali, talaffuz tugmasi, urg'u.
- `grammar/ParadigmTable.vue`, `FormCell.vue`, `LexemeDetail.vue`: shakllar jadvali.
- `PronounceButton.vue`: tinglash tugmasi.
  - Birinchi bosish oddiy tezlikda o'qiydi.
  - 5 soniya ichida yana bosilsa 0.75×, keyin 0.5×, so'ng yana oddiy tezlik.
- `TranslationLine.vue`, `TranslationExamples.vue`, `UncheckedMark.vue`: tarjimalar. Tekshirilmagan tarjima "tekshirilmagan" belgisi bilan chiqadi.
- `VoicePacks.vue`, `UpdateBanner.vue`, `StatusBadge.vue`, `VocabEditor.vue`.

### Store'lar (`src/stores/`)

`settings`, `core` (Pyodide holati), `grammar`, `vocabulary`, `cards`, `session`, `server`, `sync`, `translations`, `voicePack`, `updates`, `admin`.

### Mavzu va tillar

- **Mavzu:** yorug', qorong'i yoki tizim bo'yicha (`stores/settings.ts`, `data-theme` atributi).
  - Ranglar, tipografiya, oraliqlar, soyalar, animatsiya va heatmap tokenlari `style.css` da.
  - Matn ranglari ikkala mavzuda WCAG AA bo'yicha tekshirilgan.
- **Animatsiya:** CSS vaqtlari `--dur-*` va `--ease*` tokenlarida; prujina va `reducedMotion` `ui/motion.ts` da. Reduced motion'da tsikllar bir marta o'ynaydi, prujina va raqam sanash o'chadi.
- **Shrift:** Noto Sans Variable.
- **Tillar:** `src/i18n/uz.ts`, `ru.ts`, `en.ts`. Uchala tilning to'liqligini `vue-tsc` tekshiradi.
- **Sanalar:** `longDate`, `shortDate`, `monthYear` (`i18n/index.ts`) oy va kun nomlarini katalogdan oladi. WebView'da o'zbekcha ICU ma'lumoti yo'q, shuning uchun `toLocaleDateString` ishlatilmaydi.

### Android xususiyatlari

- **Ekran chetigacha chizish:** ilova ekranning chetigacha chiziladi.
  - `main.ts` `<html>` ga `android` klassini qo'yadi.
  - `style.css` da `:root.android` uchun `--status-h` (holat paneli) va `--nav-inset` (pastki tizim paneli) bor. Yangi elementlar shu o'zgaruvchilarni hisobga olishi shart.
- **Zoom o'chirilgan:** viewport `user-scalable=no` va `touch-action: pan-x pan-y`.
- **`prefers-reduced-motion`** qo'llab-quvvatlanadi (`style.css`).

---

## 8. Foydalanuvchi ma'lumoti va sinxronizatsiya

### SQLite (qurilmada, `db/sqlite/migrations/`)

| Jadval | Mazmuni |
| ------ | ------- |
| `settings` | Sozlamalar (kalit–qiymat) |
| `user_vocabulary` | Foydalanuvchi so'zlari (holati: o'rganilmoqda yoki bilaman, `created_at`) |
| `flashcards` | Kartochkalar (SM-2: `interval_days`, `ease`, `due_at`, `last_review_at`) |
| `review_history` | Har bir takrorlash (`reviewed_at`, `grade`) |
| `reading_texts` | Foydalanuvchi qo'shgan matnlar |
| `reading_history` | O'qishlar (`read_at`, daqiqalar) |
| `test_results` | Testlar (`taken_at`, `total`, `correct`) |
| `admin_translations` | Tarjimalar (server va admin'dan) |
| `sync_outbox` | Serverga yuborilishi kutilayotgan o'zgarishlar |

### Statistika (`core/src/tilsim_core/stats.py`)

Statistika faqat foydalanuvchining o'z yozuvlaridan hisoblanadi, hech narsa taxmin qilinmaydi.

- **Har kuni uchun:**
  - `reviews`, `reviews_right`
  - `readings`, `reading_minutes`
  - `tests`, `test_answers`, `test_right`
  - `words_added`
  - `due`
- **`summary()`:**
  - so'zlar: `total`, `known`, `learning`
  - kartochkalar: `total`, `new`, `learning`, `mature`, `due_now`
  - `today_done`
  - `week` (oxirgi 7 kun): takrorlashlar, aniqlik, test aniqligi va soni, o'qish daqiqalari, faol kunlar
  - `month_active_days` (oxirgi 30 kun)
  - `last_14_days`
  - `streak`: `current` (bugun bilan, bugun hali faol bo'lmasa kecha bilan tugaydigan), `longest`, `today_active`
  - `last_7_days`: har kun `goal` (takrorlashlar hozirgi maqsadga yetgan), `active` yoki `empty`
  - `goal` (`daily_goal` berilganda): `target`, `done` (bugungi takrorlashlar), `remaining`, `reached`. Maqsad 5–200, standart 20, `settings` jadvalida, har qurilmada alohida
- **`activity()`** (`activity` op, 1–400 kun): oxirgi N kun, har birida `actions` (takrorlash + test javobi + o'qish + yangi so'z) va heatmap darajasi `level` (`HEAT_LEVELS`: 0; 1–9; 10–24; 25–49; 50+).
- **`month()`:** bitta oy, Taqvim uchun.
- **Faol kun:** takrorlash, o'qish, test yoki yangi so'z bo'lgan kun.
- **Hisoblanmaydi:** umumiy o'qish vaqti (faqat matn o'qish daqiqalari bor), maqsad tarixi.

### Server (PostgreSQL, Neon)

| Jadval | Mazmuni |
| ------ | ------- |
| `users`, `devices`, `refresh_tokens`, `user_settings`, `auth_attempts`, `audit_log` | Auth va hisob (0001) |
| `sync_records` | Barcha sinxronlanadigan qatorlar bitta jadvalda: jadval nomi, `jsonb` qator, `version`, `server_seq` (0002) |
| `translations` | Umumiy tarjimalar va misollar (0003, 0004) |

### API (`apps/api/src/tilsim_api/app.py`, `ROUTES`)

| Metod | Yo'nalish | Vazifasi |
| ----- | --------- | -------- |
| GET | `/health` | Holat |
| POST | `/v1/auth/register`, `login`, `refresh`, `logout` | Auth |
| GET | `/v1/me`, `/v1/account` | Hisob ma'lumoti, qurilmalar, serverdagi natijalar soni |
| POST | `/v1/devices/revoke` | Qurilmani hisobdan chiqarish |
| POST / GET | `/v1/sync/push`, `/v1/sync/pull` | Sinxronizatsiya |
| GET / POST | `/v1/translations` | Umumiy tarjimalar. O'qish hamma uchun, yozish faqat admin uchun |

Bundan tashqari, `audio.py` ikki proksini beradi:
- `/v1/audio/…`: Commons talaffuz fayllari.
- `/v1/voice-packs/…`: GitHub release'dan ovoz paketlari.

### Xavfsizlik

- **Access token:** JWT HS256, 15 daqiqa.
- **Refresh token:** 30 kun.
  - Serverda faqat SHA-256 xeshi saqlanadi.
  - Har refresh'da yangisi beriladi. Eski token qayta ishlatilsa, butun sessiya bekor qilinadi.
- **Parol:** PBKDF2-SHA256, 100 000 iteratsiya, Web Crypto orqali.
  - Pyodide'da `hashlib.pbkdf2_hmac` yo'q.
  - Cloudflare 100 000 dan ortiq iteratsiyani qabul qilmaydi.
- **Kirish urinishlari:** 15 daqiqada 5 ta xato urinishdan keyin blok.
- **Ro'yxatdan o'tish:** bitta IP'dan soatiga 5 tadan ko'p hisob ochilmaydi.
- **Birinchi hisob** admin bo'ladi. Audit log'ga parol va token yozilmaydi.
- **Refresh token qurilmada:**
  - Windows'da Credential Manager'da.
  - Android'da ilovaning yopiq papkasida.
- **CORS** faqat ilova manbalari uchun ochiq.

### Sinxronizatsiya qoidalari

- **Nima sinxronlanadi:** so'zlar, kartochkalar, takrorlashlar, matnlar, o'qishlar va testlar, ular hisobga kirilganda Windows va Android o'rtasida sinxronlanadi.
- **Nima sinxronlanmaydi:** sozlamalar va admin tarjimalari.
- **Konflikt:** yuqoriroq `(version, updated_at)` yutadi.
- **Bir so'z ikki qurilmada qo'shilgan bo'lsa:** kichikroq ID'li qator qoladi, ikkinchisi o'chirilgan deb belgilanadi.
- **Qurilmada boshqa hisobning ma'lumoti bo'lsa:** foydalanuvchi tasdiqlamaguncha hech narsa aralashtirilmaydi.

---

## 9. Kontent va litsenziyalar

| Kontent | Manba | Litsenziya | Qayerda |
| ------- | ----- | ---------- | ------- |
| Morfologiya | OpenCorpora 0.92 | CC BY-SA 3.0 | `core/.../ru_core.json` |
| Chastota | wordfreq 3.1.1 | CC BY-SA 4.0 | `ru_core.json` |
| Urg'u | Wiktionary (wiktextract) | CC BY-SA 4.0 | `core/.../ru_stress.json` |
| Talaffuz yozuvlari | Wikimedia Commons (Lingua Libre, Shtooka va boshqalar) | CC BY-SA, CC BY, CC0, PD | `apps/client/src/data/pronunciations.json`. Audio ilovaga qo'shilmaydi: API orqali yuklanadi, eshitilgach qurilmada keshlanadi |
| Ovoz paketlari | Vosk TTS `vosk-model-tts-ru-0.9-multi` (0, 2, 3, 4-ovozlar) | Apache 2.0 | "voice-packs" release, yuklab olinadi (Opus 32 kbit/s, SHA-256 tekshiriladi) |
| Tarjima va misollar | Claude yozgan qoralama, 3023 so'z, har biriga 2 misol | — | `apps/client/src/data/translations.json` (versiya 2), `verified: false` |
| Qurilma ovozi | Windows `speechSynthesis`, Android TTS | — | "sun'iy ovoz, urg'u xato bo'lishi mumkin" deb belgilanadi |

- Barcha manbalar va mualliflar "Ilova haqida" sahifasida ko'rsatiladi.
- Tinglash tartibi: o'rnatilgan ovoz paketi, keyin Commons yozuvi, keyin qurilma ovozi.
- Urg'usi bo'yicha farq qiladigan omograflar (замок, орган, пропасть) tugmasiz qoladi.
- **Tarjimalar:** tarjima va misollarni Claude yozgan, ularning hammasi qoralama.
  - Admin "Tasdiqlash" bosadi yoki tuzatadi, shunda belgi olinadi.
  - Kelajakda tekshiruvni AI agent bajaradi.
  - Admin kiritgan tarjima har doim qoralamadan ustun.

---

## 10. Vaqtinchalik admin rejimi

Sinov davri uchun. Keyinchalik Windows va Android'dan olib tashlanadi.

- **Kirish:** "Ilova haqida"dagi versiya yozuviga 7 marta bosiladi.
- **Parol:** har qurilmada admin o'zi qo'yadi. Faqat PBKDF2 xeshi (210 000 iteratsiya) secret xotirada saqlanadi, build'ga hech narsa kirmaydi.
- **Noto'g'ri urinishlar:** 5 tadan keyin 30 soniya kutiladi.
- **Panelda:** texnik ma'lumot, engine, server va hisob holati, server manzili, tarjimalar muharriri.
- Bu xavfsizlik chegarasi emas, faqat texnik sahifalarni oddiy foydalanuvchidan yashiradi.
- Foydalanuvchiga texnik xato matni ko'rsatilmaydi.

---

## 11. Avtomatik yangilanish

- **Windows:** `tauri-plugin-updater`.
  - O'rnatuvchi updater kaliti bilan imzolanadi.
  - Tekshirish va o'rnatishni ilovaning o'z Rust buyruqlari bajaradi (`update.rs`). Plagin buyruqlari JS'ga ochilmaydi.
- **Android:** o'z plaginimiz `plugins/tilsim-update`.
  - APK'ni yuklaydi, SHA-256 ni tekshiradi va tizimning o'rnatish oynasini ochadi.
  - `REQUEST_INSTALL_PACKAGES` ruxsati kerak.
- **Manba:** "dev" release'dagi `latest.json` va `android.json`.
- **Kalitlar:** GitHub Secrets'da. Ular bo'lmagan build'da yangilanish o'chiq.
- **Windows ikonkasi:** o'rnatuvchi oxirida `SHChangeNotify` chaqiriladi (`windows/hooks.nsh`). Aks holda Windows eski ikonkani keshdan ko'rsatib turadi.
- **Zabon → KALIT:** NSIS o'chirish yozuvi `productName` bo'yicha nomlanadi, shuning uchun o'rnatuvchi avval eski "Zabon" o'rnatmasini jim o'chiradi (`NSIS_HOOK_PREINSTALL`). Ma'lumotlar `uz.tilsim.app` papkasida, ularga tegilmaydi.
- **Yangilanish kartasi** (`ui/UpdateBanner.vue`): FLOW belgisi, hozirgi va yangi versiya, "Yangilash" / "Keyinroq". "Keyinroq" shu versiyani keyingisi chiqquncha yashiradi. Takrorlash yoki test davomida chiqmaydi.
  - Jarayon: `update_progress` buyrug'i haqiqiy baytlarni beradi (Windows: updater'ning chunk callback'i; Android: plagindagi `progress`). Server hajmni aytmasa, foiz emas, faqat bosqich ko'rsatiladi.

---

## 12. Brend

- **Nom:** KALIT. Identifikator `uz.tilsim.app` o'zgarmaydi.
- **Ikonka: FLOW.** Doston bergan asl rasm `design/brand/flow-reference.webp` (ko'k, binafsha va iliq lentalar, ikki yuz profili, markazda tovush to'lqini). U qayta chizilmaydi va boshqa rasm bilan almashtirilmaydi. Ikonkada "KALIT" yozuvi yo'q.
- `tools/brand/build_flow_icons.py` asl rasmdan yasaydi:
  - `brand/kalit-icon.png` (1024): plitka, burchaklari shaffof. Windows ikonkalari, favicon, menyu va "Ilova haqida".
  - `brand/kalit-android-bg.png` / `-fg.png`: Android adaptive icon qatlamlari (belgi xavfsiz zonada, ~56%).
  - `apps/client/public/brand/kalit.png` (256).
- Ikonkalar commit qilingan; CI ularni qayta yaratmaydi. Buyruqlar `brand/README.md` da.
- Ilova shiori: "O'rgan. So'zla. Rivojlan."
- **Dizayn tokenlari** (`style.css`): qatlamli tun ko'ki (qora emas) qorong'i mavzu — `--bg #060b1f`, `--surface #0f1834`, `--surface-3 #16214a`; ochiq mavzu `--bg #f5f6fc`. FLOW gradienti `--flow` (ko'k → binafsha → pushti → amber), lenta ranglari `--ribbon-*`. Matn va tugma kontrastlari WCAG AA bo'yicha tekshirilgan.

---

## 13. Bosqichlar holati

Asl roadmap 9 bosqichdan iborat (`docs/01-…` 9-bo'lim).

| # | Bosqich | Holat |
| - | ------- | ----- |
| 1 | Architecture & Foundation | **Tayyor.** Monorepo, Tauri, Pyodide va snapshot, auth, CI, Windows va Android build |
| 2 | Rus grammar engine | **Tayyor.** Otlar, sifatlar, fe'llar, olmoshlar, sonlar, predloglar, o'zgarmaydigan so'zlar, teskari tahlil |
| 3 | Learning Modules | **Tayyor.** Lug'at, Kartochkalar (SM-2), Grammatika, Mashqlar, Imlo, O'qish, Taqvim, Dashboard. Qo'shimcha: hisob va sinxronlash, umumiy tarjimalar, urg'u |
| 4 | Speech System | **Qisman.** Tayyor: TTS (paketlar, Commons, qurilma ovozi), sekin tinglash. Ovoz yozish olib tashlangan. STT va talaffuzni solishtirish yo'q |
| 5 | AI Integration | **Boshlanmagan.** AI Gateway, tarjimalarni tekshirish, grammatika tushuntirish, Knowledge Base |
| 6 | Offline System | **Qisman.** Ilova offline ishlaydi, sync tayyor. Kontent paketlari (manifest, delta, rollback) yo'q: kontent ilova build'i bilan keladi |
| 7 | Gamification | **Qisman.** Tayyor: ketma-ket kunlar (joriy va eng uzun), kunlik maqsad, haftalik va 12 oylik faollik. Yutuqlar yo'q. XP va daraja dizayn vazifasida taqiqlangan |
| 8 | Windows & Android | **Tayyor.** Ikonkalar, updater, o'rnatuvchilar; dizayn qayta qurildi ([`REDESIGN-REPORT.md`](REDESIGN-REPORT.md)). Haqiqiy qurilmalarda sinash qoldi |
| 9 | Future | n8n agent, boshqa AI provayderlar, local AI, chuqur talaffuz tahlili |

### Navbatdagi ish

Dizayn qayta qurilishi tugadi. Undan qolgan ishlar ([`REDESIGN-REPORT.md`](REDESIGN-REPORT.md), 8-bo'lim):
- APK va Windows o'rnatuvchisini haqiqiy qurilmada sinash;
- Android "orqaga" tugmasi ochiq oynani yopishi;
- Liquid Glass'ni SVG morphing bilan yanada aniqroq qilish (ixtiyoriy).

Keyingi katta bosqichni (masalan, 5 — AI Integration) Doston tanlaydi.

---

## 14. Ma'lum cheklovlar

- **Urg'u:**
  - Omograflarda qo'yilmaydi: правило, молодец, замок, орган, термин, планировать, описать.
  - Qisqa sifatdoshlarda (PRTS) olinmaydi.
  - Ikki va undan ko'p bo'g'inli shakllarning taxminan 11% ida urg'u yo'q.
- **Lug'at:** 3023 lemma, taxminan B1. Lug'atda yo'q so'z tahlil qilinmaydi.
- **Tarjimalar:** hammasi qoralama, `verified: false`. Ochiq, litsenziyasi aniq RU–UZ lug'at topilmagan.
- **Omonimlar:** hammasi ko'rsatiladi. Kontekstdan tanlash cheklangan.
- **Statistika:** umumiy o'qish vaqti hisoblanmaydi, faqat o'qish daqiqalari bor.
- **Wikimedia:** ko'p so'rovni rad etadi (429). Shuning uchun Commons yozuvlari faqat zaxira.
- **Vosk 0-ovozi:** Irina diktori ma'lumotida o'qitilgan bo'lishi mumkin, uning litsenziyasi noma'lum. Doston buni bilib turib tanlagan.
- **Bepul tariflar:**
  - Worker: 10 ms CPU, kuniga 100 ming so'rov.
  - Neon: 1 GB.
- **Windows o'rnatuvchisi imzolanmagan.** SmartScreen chiqsa: "More info", keyin "Run anyway".
- **Android "orqaga":** Tauri'ning standart xatti-harakati — sahifalar tarixi bo'yicha orqaga, so'ng ilovadan chiqish. So'z oynasi yoki sheet ochiq bo'lsa, avval sahifa yopiladi.
- **Kunlik maqsad** har qurilmada alohida (sozlamalar sinxronlanmaydi). Oxirgi 7 kundagi "maqsad bajarilgan" belgisi hozirgi maqsadni o'tgan kunlarga ham qo'llaydi.

---

## 15. Ishlab chiqish va testlar

O'rnatish: [`docs/SETUP.md`](SETUP.md). Qisqasi:

```powershell
cd $HOME\Desktop\RuMorph
npm install

# Ilova
cd apps\client
npx tauri dev                # Windows'da ishlab chiqish
npm run typecheck            # vue-tsc
npm run build                # prepare-assets + vue-tsc + vite build
npm test                     # vitest (tilsim_core haqiqiy Pyodide'da)

# Python core
cd core
uv run --no-project --with pytest python -m pytest -q

# Vositalar (har biri alohida: bir xil nomli build.py modullari to'qnashadi)
uv run --no-project --with pytest python -m pytest -q tools/stress
uv run --no-project --with pytest python -m pytest -q tools/pronunciation
uv run --no-project --with pytest python -m pytest -q tools/translations
python tools/stress/build.py --check      # ilovadagi urg'u fayli to'g'riligi

# API (lokal PostgreSQL kerak)
cd apps\api
$env:TEST_DATABASE_URL="postgres://..."; uv run --no-project --with asyncpg --with pytest python -m pytest -q

# Tauri shell
cd apps\client\src-tauri; cargo test
```

`prepare-assets` ikki ishni bajaradi:
- `copy-pyodide.mjs`: Pyodide'ni `public/pyodide` ga ko'chiradi.
- `pack-core.mjs`: `tilsim_core` ni `public/py` ga paketlaydi.

**Core o'zgarsa, ilova build qilinishidan oldin shu bosqich qayta ishlashi kerak.**

### Hozirgi testlar

| To'plam | Soni |
| ------- | ---- |
| `core` pytest (parametrlangan) | 464 |
| `apps/api` pytest | 86 funksiya |
| `apps/client` vitest | 103 |
| `tools/stress`, `pronunciation`, `translations` | 10 + 12 + 10 |
| `cargo test`, Workers smoke test, Windows va Android build | CI'da |

### Yangi kod uchun qoidalar

- **Domen logikasi** (hisob-kitob, qoida, statistika) `core/` da, Python standart kutubxonasi bilan yoziladi va pytest bilan testlanadi. Vue komponentida hisob-kitob qilinmaydi.
- **Yangi `bridge` operatsiyasi:**
  - `OPS` ga qo'shiladi.
  - Tipi `grammar.ts` ga yoziladi.
  - Testi `core/tests/test_bridge.py` ga qo'shiladi.
- **Yangi UI matni:** `i18n/uz.ts`, `ru.ts`, `en.ts`, uchalasiga. Komponentda qattiq yozilgan matn bo'lmaydi.
- **Yangi SQLite yoki PostgreSQL ustuni:** yangi migratsiya fayli bilan qo'shiladi. Eski migratsiyalar o'zgartirilmaydi, chunki `migrate.py` o'zgargan faylni rad etadi.
- **Android:** yangi to'liq ekranli element `--status-h` va `--nav-inset` ni hisobga oladi.
- **Dizayn:**
  - Ranglar, oraliqlar va vaqtlar faqat `style.css` tokenlari orqali beriladi.
  - Umumiy qismlar uchun `ui/base/` komponentlari ishlatiladi.
  - Yangi sahifa 360dp telefonda, 130% tizim shriftida ham toshib chiqmasligi kerak.
- **Animatsiya:**
  - faqat `transform` va `opacity` animatsiya qilinadi;
  - doimiy sikl bo'lmaydi;
  - `prefers-reduced-motion` hurmat qilinadi (script'da `ui/motion.ts` dagi `reducedMotion`).
- **Sanalar** `longDate` / `shortDate` / `monthYear` bilan yoziladi, `toLocaleDateString` bilan emas.
- **Interfeysda AI haqida hech narsa yozilmaydi:** AI hali yo'q.
