# Dizayn qayta qurilishi — 1-bosqich: audit va hisobot

*2026-12-01, commit `6bd3feb` holati bo'yicha. Topshiriq: [`REDESIGN-PROMPT.md`](REDESIGN-PROMPT.md), 2-bo'lim.*

Bu bosqichda kod o'zgartirilmadi. Tekshiruv: `core` pytest 435 passed, `vue-tsc` xatosiz.

---

## 1. Tasdiqlangan va farq qilgan narsalar

### Tasdiqlandi

- **Stack:** Tauri 2, bitta Vue 3 + TS + Pinia + vue-router klienti (`apps/client`), Pyodide'dagi `tilsim_core`, Cloudflare Python Worker (`apps/api`).
- **Platforma:** `src/app/platform.ts` `platform` (`windows` | `android` | `browser`) va `compact` ni eksport qiladi. `compact` Android'da yoki `max-width: 760px` da `true`.
- **Layout:** `App.vue` `compact` bo'lmaganda sidebar, `compact` da pastki menyu ko'rsatadi.
- **`main.ts`** `<html>` ga `android` klassini qo'yadi.
- **Menyu:** `src/app/nav.ts` dagi tartib: Bosh sahifa, Lug'at, Kartochkalar, O'qish, Mashqlar, Grammatika, Imlo, Taqvim, Tahlil, Hisob, Sozlamalar, Ilova haqida, Admin (`admin: true`, faqat ochilganda).
- **Yo'nalishlar:** topshiriqdagi ro'yxat bilan bir xil, qo'shimcha `/more` va noma'lum yo'l uchun `/` ga redirect. Hash history.
- **Mavzular:** yorug', qorong'i, tizim (`stores/settings.ts`, `data-theme` atributi).
- **Kutubxonalar:** chart yoki animatsiya kutubxonasi yo'q. Bog'liqliklar: `vue`, `vue-router`, `pinia`, `pyodide`, `@tauri-apps/*`, `@fontsource-variable/noto-sans`.
- **Reduced motion:** `style.css` da `prefers-reduced-motion: reduce` bloki bor (barcha animatsiya va transition'larni ~0 ga tushiradi).
- **Umumiy komponentlar:** `src/ui/` (`AppIcon.vue`, `WordDialog.vue`, `PronounceButton.vue`, `grammar/…` va boshqalar).

### Farqlar va topilmalar

1. **`--status-h` ikki joyda.** `style.css` da `:root.android` uchun va `App.vue` da `.shell.android` uchun (bir xil qiymat). `--nav-inset` faqat `style.css` da.
2. **Pastki menyu `--nav-inset` ni ishlatmaydi.** `.bottom-nav` `env(safe-area-inset-bottom)` ni oladi. `env()` 0 qaytaradigan WebView'larda menyu gesture paneli ostida qolishi mumkin. `WordDialog.vue` esa `--nav-inset` ni to'g'ri ishlatadi.
3. **Hozirgi pastki menyu slotlari** (`primary`): Bosh sahifa, Lug'at, Kartochkalar, Tahlil va "Boshqa" (`/more`). Topshiriqdagi slotlar boshqacha: Bosh sahifa, O'rganish (`/cards`), Mashqlar, Tahlil, Bo'limlar.
4. **"Boshqa" faolligi:** joriy yo'l `primary` larda bo'lmasa "Boshqa" faol ko'rinadi. Bu topshiriq talabiga (faol slot haqiqiy yo'lga ergashadi) mos, yangi menyuda saqlanadi.
5. **`MoreView.vue`** guruhlarsiz oddiy ro'yxat, tavsifsiz. Sahifa sarlavhasi allaqachon "Barcha bo'limlar".
6. **Admin himoyasi:** `router.beforeEach` `to.meta.admin` ni tekshiradi, lekin birorta yo'lda `meta.admin` yo'q, shuning uchun bu qoida hech narsa qilmaydi. Amalda himoya `AdminView.vue` ning o'zida (parol so'raydi). Menyudagi Admin bandi faqat ochilganda ko'rinadi. Bu xatti-harakat o'zgartirilmaydi.
7. **Qorong'i mavzu sof qora** (`--bg: #000000`, `--brand: #000000`). Topshiriq sof qora fonni taqiqlaydi: 2-bosqichda Deep Navy'ga o'tadi.
8. **Hozirgi palitra** eski Tilsim brendi: indigo `#1A1F4E`, firuza `#22A6A1`, oltin `#E0B04F`, krem `#F5F1E6`. Yangi Zabon tokenlari hali joriy qilinmagan.
9. **Skeleton** cheksiz `shimmer` animatsiyasi bilan. Reduced motion'da u deyarli to'xtaydi. Yangi skeleton komponenti shuni saqlaydi.
10. **Holat paneli fonining rangi** (`.status-scrim`) ilova mavzusiga emas, telefon mavzusiga ergashadi (ikonkalar kontrasti uchun). Bu ataylab qilingan, saqlanadi.
11. **`AppIcon.vue`** da `info` uchun alohida shakl yo'q: u `v-else` dagi zaxira (doira ichida "i"). Yangi bo'limlar ekrani va pastki menyu uchun ikonka to'plami biroz kengayadi (masalan "Bo'limlar" uchun grid ikonka).
12. **Bosh sahifa grafigi** hozir 14 kunlik, faqat takrorlash + test javoblari. Topshiriq 7 kunlik va barcha faollik turlarini so'raydi.

---

## 2. Bosh sahifa ko'rsatkichlari qayerdan keladi

Zanjir: SQLite jadvallari → `data/records.ts` (`loadRecords()`) → `grammar.stats()` → Pyodide → `bridge.py` (`stats` op) → `stats.py` (`summary()`).

`loadRecords()` beradigan yozuvlar:

| Yozuv | Jadval | Maydonlar |
| ----- | ------ | --------- |
| `reviews` | `review_history` | `reviewed_at`, `grade` |
| `readings` | `reading_history` | `read_at`, `duration_ms` |
| `tests` | `test_results` (`total > 0`) | `taken_at`, `total`, `correct` |
| `words` | `user_vocabulary` | `created_at`, `status` |
| `cards` | `flashcards` | `due_at`, `interval_days`, `last_review_at` |

| Ko'rsatkich | Manba |
| ----------- | ----- |
| So'zlar: jami, o'rganilmoqda, bilaman | `summary.words` ← `user_vocabulary.status` |
| Kartochkalar: jami, yangi, o'rganilmoqda, pishgan (≥ 21 kun), hozir kutayotgan | `summary.cards` ← `flashcards` |
| Bugun qilingan | `summary.today_done` ← kunlik `days()` (takrorlash, o'qish, test, qo'shilgan so'z) |
| Takrorlash va aniqlik | `summary.week.reviews`, `review_accuracy` (baho ≥ 2 to'g'ri) |
| Test aniqligi | `summary.week.test_accuracy` (`correct / total`) |
| O'qish daqiqalari | `summary.week.reading_minutes` ← `duration_ms` |
| Faol kunlar | `summary.week.active_days`, `summary.month_active_days` |
| Grafik | `summary.last_14_days` |
| "Hozir takrorlash kerak" soni | `stats` emas, `cards.queue()` (SRS navbati) |
| "Bugungi matn" | `reading_texts` + `reading_history` (eng uzoq o'qilmagan matn) |

Muhim aniqliklar:

- **`week` — oxirgi 7 kun** (bugun bilan), kalendar haftasi emas. Yorliqlar allaqachon "7 kunda".
- **`month_active_days` — oxirgi 30 kun**, kalendar oyi emas. Yorliq: "30 kunda". Topshiriqdagi "shu oy" uchun ham 30 kunlik qiymat ko'rsatiladi va shunday yoziladi; kalendar oyi kerak bo'lsa, 3-bosqichdagi diapazon funksiyasidan hisoblanadi.
- **Faol kun:** takrorlash, o'qish, test yoki qo'shilgan so'z bor kun (`_active()`).
- **Kunlar** foydalanuvchining mahalliy sanasi bo'yicha (`utcOffsetMinutes()`).
- Aniqlik ma'lumot bo'lmasa `null`; hozir "—" yoki "aniqlik yo'q" ko'rsatiladi, 0% emas.

Yangi bo'limlar uchun mavjud manbalar:

- **Ism bilan salomlashish:** `session.user.display_name` (ixtiyoriy, `null` bo'lishi mumkin). Hisobga kirilmagan yoki ism yo'q bo'lsa — neytral salom.
- **Oxirgi qo'shilgan so'zlar:** `useVocabulary().rows` (`lemma`, `lexeme_id`, `created_at`); urg'uli shakl `words` op'idan (`lemma_accented`); tarjima `useTranslations()` dan; tinglash `PronounceButton.vue`.
- **So'nggi faollik (H):** alohida voqealar jurnali yo'q. Yozuvlardan yig'ish mumkin, lekin bu Bosh sahifadagi boshqa ma'lumotni takrorlaydi. Taklif: H bo'limi qo'yilmaydi (topshiriq shunga ruxsat beradi).

---

## 3. Yetishmaydigan ko'rsatkichlar

| Ko'rsatkich | Holat | Reja (3-bosqich) |
| ----------- | ----- | ---------------- |
| Streak (joriy va eng uzun) | Hisoblanmaydi | `stats.py` ga sof funksiya: `days()` dan, yangi kuzatuvsiz. Joriy: bugun bilan tugaydigan ketma-ket faol kunlar; bugun hali faol bo'lmasa, kecha bilan tugagani. Testlar `core/tests/test_stats.py` da. |
| 12 oylik faollik | Faqat `month()` | `stats.py` ga diapazon funksiyasi (oxirgi N kun), `bridge.py` da yangi op, tipi `grammar.ts` da, testlari `test_stats.py` va `test_bridge.py` da. |
| Kunlik maqsad | Yo'q | Yangi sozlama `daily_goal` (`settings` jadvali, `keyValue`). Sozlamalar sinxronlanmaydi (2026-11-24 qarori), shuning uchun maqsad har qurilmada alohida. "Bajarildi" — `today_done.reviews`. |
| Umumiy o'qish vaqti (barcha faoliyat) | Kuzatilmaydi | Ko'rsatilmaydi. Faqat o'qish daqiqalari, "o'qish vaqti" deb. Yakuniy hisobotda cheklov sifatida yoziladi. |

Ma'lumotlar bazasi sxemasi va API o'zgarmaydi.

---

## 4. Yaratiladigan va o'zgartiriladigan fayllar

Yo'llar `apps/client/src/` ga nisbatan, boshqacha yozilmagan bo'lsa.

| Bosqich | O'zgaradi | Yangi |
| ------- | --------- | ----- |
| 2 — Dizayn tizimi | `style.css` (ranglar, tipografiya, oraliqlar, radiuslar, soyalar, motion tokenlari; qorong'i va yorug' mavzu) | `ui/base/`: `StatTile.vue`, `ProgressRing.vue`, `ProgressBar.vue`, `EmptyState.vue`, `Skeleton.vue`, `BottomSheet.vue` |
| 3 — Ma'lumot | `core/src/tilsim_core/stats.py`, `bridge.py`, `core/tests/test_stats.py`, `test_bridge.py`, `core/grammar.ts`, `stores/settings.ts`, `views/SettingsView.vue`, `i18n/uz.ts`, `ru.ts`, `en.ts` | — |
| 4 — Windows sidebar | `App.vue`, `stores/settings.ts` (yig'ilgan holat), `ui/AppIcon.vue`, i18n | `ui/nav/SidebarNav.vue`, `ui/nav/spring.ts` (prujina qadami, faqat harakatda ishlaydi) |
| 5 — Bosh sahifa | `views/HomeView.vue`, i18n | `ui/home/WelcomeHeader.vue`, `DailyGoal.vue`, `StatsGrid.vue`, `StreakCard.vue`, `RecentWords.vue` |
| 6 — Heatmap va hafta | `views/CalendarView.vue` (yangi komponentlarni qayta ishlatishi mumkin), i18n | `ui/activity/WeekChart.vue`, `ActivityWeek.vue`, `ActivityHeatmap.vue` |
| 7 — Android | `App.vue`, `app/nav.ts` (mobil slotlar va guruhlar), `views/MoreView.vue`, `ui/AppIcon.vue`, i18n | `ui/nav/BottomNav.vue` |
| 8 — Animatsiya | `App.vue` (sahifa o'tishi), `style.css` | Pyodide ishga tushishi uchun brendli yuklanish holati (`ui/LoadingState.vue`) |
| 9 — Test va hisobot | `docs/LOYIHA.md`, `docs/DECISIONS.md` | `docs/REDESIGN-REPORT.md`, kerakli vitest testlari (`tests/`) |

Yangi bog'liqlik: kutilmaydi.

---

## 5. Doston qaror qilishi kerak bo'lgan savollar

1. **Kunlik maqsad birligi:** kuniga kartochka takrorlash soni. Taklif: standart 20, oraliq 5–200. Boshqa birlik (masalan, faol daqiqa) kuzatilmaydi.
2. **Ikonka foni:** `#050C26` → Deep Navy `#07142F` ga almashtirilsinmi? (Topshiriq: faqat tasdiq bilan.)
3. **"Shu oy" faol kunlari:** oxirgi 30 kun (hozirgidek) yoki kalendar oyi?
4. **So'nggi faollik (H) bo'limi:** qo'yilmasin (taklif) yoki yozuvlardan yig'ilsinmi?
