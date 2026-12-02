# Dizayn qayta qurilishi — yakuniy hisobot

*2026-12-02. Topshiriq: [`REDESIGN-PROMPT.md`](REDESIGN-PROMPT.md). 1-bosqich auditi: [`REDESIGN-1-AUDIT.md`](REDESIGN-1-AUDIT.md).*

Windows va Android uchun bitta Zabon dizayni qurildi. Ikkala platformada ma'lumot bir xil, lekin navigatsiya va joylashuv har bir platformaga mos: kompyuterda Liquid Glass sidebar, telefonda pastki menyu. Ilovaning mavjud funksiyalari, ma'lumotlar bazasi sxemasi va API o'zgarmadi.

---

## 1. Bosqichlar va commit'lar

| Bosqich | Ish | Commit |
| ------- | --- | ------ |
| 1 | Audit va hisobot | `30abe2c` |
| 2 | Dizayn tokenlari va umumiy komponentlar | `d287f0b` |
| 3 | Streak, faollik diapazoni, kunlik maqsad | `94abb49`, `ac1b819` |
| 4 | Windows Liquid Glass sidebar | `7fd4067` |
| 5 | Yangi Bosh sahifa | `effc322`, `7adef0f` |
| 6 | Haftalik grafik va 12 oylik heatmap | `41ed98c`, `10d794d` |
| 7 | Android pastki menyu va "Barcha bo'limlar" | `936e035`, `dd7c9b6` |
| 8 | Yuklanish holati va animatsiya | `e97b60b`, `9780960` |
| 9 | Umumiy test, tuzatishlar, hisobot | `c2be4a2` va shu hujjat |

---

## 2. Nima qayta qurildi

- **Dizayn tizimi** (`style.css`):
  - Zabon palitrasi: Deep Navy, Electric Blue, Cyan, Amber, Gold. Ochiq va to'q mavzu uchun alohida qadamlar.
  - To'q mavzu endi sof qora emas.
  - Barcha matn ranglari WCAG AA bo'yicha tekshirildi.
  - Tipografiya, oraliq, burchak, soya, animatsiya va heatmap tokenlari.
  - Bosiladigan joy: kompyuterda 44px, Androidda 48dp.
- **Kompyuter sidebar'i:**
  - Liquid Glass ko'rsatkich: hover va klaviatura fokusi ko'rsatkichni suradi, faqat bosish sahifani almashtiradi.
  - Joriy sahifa cyan chiziq va qalin yozuv bilan belgilangan.
  - Sidebar'ni faqat ikonkalar holatiga yig'ish mumkin; bu tanlov saqlanadi.
- **Telefon navigatsiyasi:**
  - Pastki menyu: Bosh sahifa, O'rganish, Mashqlar, Tahlil, Bo'limlar.
  - Liquid Glass ko'rsatkichning sensorli varianti.
  - Menyu tizim paneli ustida turadi (`--nav-inset`) va klaviatura ochilganda yashirinadi.
  - "Barcha bo'limlar" ekrani 5 guruhga bo'lingan, har bir bo'lim tavsifli kartochka.
- **Bosh sahifa:**
  - Salomlashish va sana.
  - Kunlik maqsad halqasi va tezkor amallar.
  - Ketma-ket kunlar (streak) va oxirgi 7 kun.
  - 6 ta natija plitkasi.
  - Haftalik grafik va 12 oylik heatmap.
  - Oxirgi qo'shilgan so'zlar.
  - Yangi foydalanuvchi uchun bo'sh holat.
- **Taqvim:** oy va kun nomlari endi to'g'ri ("Dekabr 2026"; avval "2026 M12" edi).
- **Yuklanish:** grammatika moduli ishga tushayotganda 9 ta sahifada va Bosh sahifada Zabon logotipli yuklanish kartochkasi chiqadi.
- **Animatsiya:**
  - sahifa almashinuvi (fade va 10px ko'tarilish);
  - raqamlarni sanash (count-up);
  - halqa va chiziqlarning to'lib borishi;
  - grafik ustunlarining o'sishi;
  - bosilganda kichrayish.

---

## 3. Yaratilgan komponentlar

| Fayl | Vazifasi |
| ---- | -------- |
| `ui/base/StatTile.vue` | Raqam, nom, izoh, ikonka; havola bo'lishi mumkin; noma'lum qiymat "—" |
| `ui/base/ProgressRing.vue`, `ProgressBar.vue` | Progress, `role="progressbar"` bilan |
| `ui/base/EmptyState.vue` | Ma'lumot yo'qdagi holat va harakat tugmasi |
| `ui/base/SkeletonBlock.vue` | Yuklanish joy egalari |
| `ui/base/BottomSheet.vue` | Telefonda pastdan chiqadigan oyna, kompyuterda dialog; Escape, fokus qaytishi |
| `ui/base/CoreLoading.vue` | Zabon yuklanish holati |
| `ui/nav/SidebarNav.vue` | Kompyuter sidebar'i |
| `ui/nav/BottomNav.vue` | Telefon pastki menyusi |
| `ui/nav/liquid.ts`, `spring.ts` | Liquid Glass harakati (ikkala menyu uchun bitta) |
| `ui/home/WelcomeHeader.vue`, `DailyGoal.vue`, `StreakCard.vue`, `RecentWords.vue` | Bosh sahifa bo'limlari |
| `ui/activity/ActivityCard.vue`, `WeekChart.vue`, `ActivityHeatmap.vue`, `DaySummary.vue` | Faollik grafigi va heatmap |
| `ui/motion.ts`, `ui/countUp.ts` | Prujina parametrlari, reduced motion, raqam sanash |

O'zgartirilgan mavjud fayllar:
- `App.vue`, `app/nav.ts`
- `stores/settings.ts` (kunlik maqsad, sidebar holati, heatmap holati)
- `core/grammar.ts`, `i18n/*` (sana yordamchilari va yangi matnlar)
- `AppIcon.vue`, `PronounceButton.vue` (`compact`), `WordDialog.vue` (tokenlar)
- `HomeView.vue`, `MoreView.vue`, `SettingsView.vue`, `CalendarView.vue`, `TestsView.vue` (130% shriftda toshib chiqish)
- grammatika moduli ishlatiladigan sahifalar (yuklanish holati)
- `core/src/tilsim_core/stats.py`, `bridge.py`

---

## 4. Liquid Glass qanday qurilgan

- **Usul:** asosiy "tomchi" CSS bilan squash-and-stretch qilinadi, orqasidan qisqarib so'nadigan "bo'yin" ergashadi. SVG path ishlatilmadi.
- **Harakat:** prujina (`stiffness 420`, `damping 34`) `requestAnimationFrame` bilan hisoblanadi.
  - Kadr kichik qadamlarga bo'linadi. 10 fps gacha real vaqtda ishlaydi, uzoqroq tanaffusdan keyin esa sakramaydi.
  - Sikl faqat harakat paytida ishlaydi va prujina o'rnashganda to'xtaydi.
- **Shakl:**
  - Tezlik oshgan sari tomchi harakat yo'nalishida 1.4 baravargacha cho'ziladi va ko'ndalangiga torayadi.
  - Cho'zilish oldingi chetdan boshlanadi, shuning uchun orqa chet ortda qolgandek ko'rinadi.
- **"Bo'yin":** eski joyda 260 ms yashaydi. Shu vaqt ichida torayadi, tomchi tomon biroz ergashadi va so'nadi.
- **Yorug'lik aksi:** har bir siljishda tomchi ustidan bir marta o'tadi (Web Animations, faqat `transform`). Unda oq va biroz oltin rang bor.
- **Faqat `transform` va `opacity`** animatsiya qilinadi.
  - `backdrop-filter` (6px) faqat kompyuter sidebar'idagi kichik tomchida ishlatiladi.
  - Telefon menyusida blur yo'q: yarim shaffof to'ldirish, ichki yorug'lik va 1px chegara.
- **Tez-tez bosish:** prujina joriy holatidan yangi nishonga buriladi, animatsiyalar navbatga turmaydi.
- **O'lcham o'zgarishi:** ekran burilsa, oyna o'lchami o'zgarsa yoki sidebar yig'ilsa, ko'rsatkich animatsiyasiz joyiga qo'yiladi.
- **Birinchi sahifa:** deep link yoki ilova qayta ochilgandagi sahifada ko'rsatkich animatsiyasiz turadi.
- **Reduced motion:** ko'rsatkich sakrab o'tadi va qisqa fade bilan paydo bo'ladi; yorug'lik aksi va raqam sanash bo'lmaydi.
- **Kirish imkoniyati:**
  - Hover faqat `(hover: hover) and (pointer: fine)` bo'lganda ishlaydi; sensorli ekranda tegish darhol sahifani ochadi.
  - Klaviatura fokusi ham ko'rsatkichni suradi.
  - Kursor menyudan chiqsa, ko'rsatkich joriy sahifaga qaytadi.

---

## 5. Ko'rsatkichlar qayerdan keladi

Hamma raqamlar foydalanuvchining qurilmadagi yozuvlaridan `tilsim_core/stats.py` orqali hisoblanadi (`loadRecords()` → `bridge` → `stats.py`). Hech narsa taxmin qilinmaydi.

| Ko'rsatkich | Manba |
| ----------- | ----- |
| So'zlar (jami, o'rganilmoqda, bilaman) | `summary.words` ← `user_vocabulary` |
| Kartochkalar (yangi, o'rganilmoqda, mustahkam, hozir kutayotgan) | `summary.cards` ← `flashcards` |
| Bugun qilingan | `summary.today_done` |
| 7 kunda takrorlash va aniqlik, test aniqligi va soni, o'qish daqiqalari | `summary.week` (oxirgi 7 kun) |
| Faol kunlar | `week.active_days`, `month_active_days` (oxirgi 30 kun) |
| Kunlik maqsad | `summary.goal` = bugungi takrorlashlar / sozlamadagi maqsad (5–200, standart 20) |
| Streak | `summary.streak`: joriy (bugun yoki kechagacha) va eng uzun |
| Oxirgi 7 kun belgilari | `summary.last_7_days`: maqsad bajarilgan / faol / bo'sh |
| Haftalik grafik va heatmap | `activity` op: har kun uchun `actions` = takrorlash + test javobi + o'qish + yangi so'z |
| Heatmap darajalari | `HEAT_LEVELS`: 0; 1–9; 10–24; 25–49; 50+ amal |
| Oxirgi so'zlar | `user_vocabulary` (`created_at`), urg'u `words` op'idan, tarjima `translations` store'dan |

Faol kun — takrorlash, o'qish, test yoki yangi so'z bo'lgan kun.

---

## 6. Yangi bog'liqliklar

Yo'q. Hammasi oddiy CSS, SVG va Vue bilan qilingan. Testlarda Vue'ning o'zidagi `vue/server-renderer` ishlatildi.

---

## 7. Testlar

| To'plam | Natija |
| ------- | ------ |
| `core` pytest | 464 o'tdi (oldin 435; streak, goal, activity, heat level, last_7_days, op tekshiruvlari) |
| `apps/client` vitest | 103 o'tdi (oldin 69; komponentlar, sana, prujina, navigatsiya, heatmap, kunlik maqsad, Pyodide'da bir yillik tarix) |
| `vue-tsc`, `vite build` | Xatosiz |
| CI | Oxirgi commit (`bb5944b`): barcha job'lar o'tdi — core, API, Workers, Client, Windows o'rnatuvchisi, Android APK, API deploy va "dev" release. Bitta bir martalik yiqilish bor edi (8-bo'lim, 11-band) |

Brauzerdagi tekshiruvlar (dev server, Chromium):
- **O'lchamlar bo'yicha avtomatik tekshiruv.** 13 ta sahifa quyidagi kombinatsiyalarda gorizontal toshib chiqish va kesilgan yozuvlarga tekshirildi:
  - 1920x1080 ru (ochiq mavzu);
  - 1600x900 en (to'q);
  - 1366x768 uz (to'q);
  - 412x915 uz (ochiq);
  - 360x760 ru va en (to'q);
  - 360x760 da 130% shrift, uz va ru.

  Faqat 130% shriftda 2 ta muammo topildi va tuzatildi (`c2be4a2`).
- **Navigatsiya.**
  - Har bir sidebar bandi, pastki menyu sloti va "Barcha bo'limlar" kartochkasi to'g'ri sahifani ochadi (bu vitest bilan ham tekshirilgan).
  - Faol belgi bosishdan, "orqaga"dan va deep link'dan keyin to'g'ri joyda turadi.
  - Deep link xatosi topildi va tuzatildi.
- **Sidebar:** hover, kursor chiqib ketishi, Tab, yig'ish va yig'ish holatining saqlanishi.
- **Pastki menyu:** tez-tez bosish, klaviatura ochilganda yashirinish, Android inseti.
- **Bosh sahifa ilovaning haqiqiy oqimi bilan sinaldi:** so'z qo'shish va kartochka takrorlash orqali maqsad, streak, aniqlik va oxirgi so'zlar o'zgarishi ko'rildi.
- **Heatmap** bir yillik takrorlash tarixi bilan sinaldi (tarix vaqtincha dev brauzer xotirasiga yozildi, keyin o'chirildi):
  - tooltip, strelka tugmalari, Enter va pastdan chiqadigan oyna ishlaydi;
  - telefonda heatmap o'z qutisi ichida aylanadi.
- **Animatsiyalar:** sahifa bo'sh turganda birorta ham animatsiya ishlamaydi.
- **Konsol:** xato yo'q.

---

## 8. Ma'lum cheklovlar va qolgan ish

1. **Haqiqiy qurilmada sinalmagan.**
   - Android telefonda silliqlik, sensorli ko'rsatkich va klaviatura ochilganda menyuning yashirinishi tekshirilmagan.
   - Windows WebView2'da shisha blur effekti ham tekshirilmagan.

   CI build'idan keyin APK va o'rnatuvchini qurilmada sinash kerak.
2. **Android "orqaga" tugmasi** Tauri'ning standart xatti-harakatida qoldi: sahifalar tarixi bo'yicha qaytadi, tarix tugasa ilovani yopadi. So'z oynasi yoki bottom sheet ochiq bo'lsa, "orqaga" avval oynani emas, sahifani yopadi. Buni tuzatish uchun `onBackButtonPress` bilan ishlash kerak, lekin bu qurilmada sinashni talab qiladi.
3. **Reduced motion** brauzerda yoqib ko'rilmadi. CSS qoidasi va kod yo'llari tekshirilgan.
4. **Kunlik maqsad har qurilmada alohida**, chunki sozlamalar sinxronlanmaydi (2026-11-24 qarori).
5. **Oxirgi 7 kundagi "maqsad bajarilgan" belgisi** hozirgi maqsadni o'tgan kunlarga ham qo'llaydi, chunki maqsad tarixi saqlanmaydi.
6. **Umumiy o'qish vaqti** kuzatilmaydi. Faqat matn o'qish daqiqalari ko'rsatiladi.
7. **"So'nggi faollik" bo'limi** qo'yilmadi, chunki alohida voqealar jurnali yo'q.
8. **Liquid Glass shakli** squash-and-stretch va so'nib boradigan "bo'yin" bilan qilingan. Asl topshiriqdagi "eski joyda botiq yarim doira izi" SVG path morphing orqali yanada aniqroq qilinishi mumkin.
9. **Ikonka foni** `#050C26` dan Deep Navy `#07142F` ga o'zgartirilmadi, chunki buning uchun tasdiq yo'q.
10. **Interfeys tili.** Asl topshiriq faqat o'zbekcha interfeysni so'ragan. Mavjud uch tilli tanlov (uz/ru/en) loyiha qoidasiga ko'ra saqlandi, o'zbekcha standart til.
11. **CI'dagi bir martalik yiqilish.** 8-bosqich commit'ida (`9780960`) Android job'i "Build APK" qadamida 64 soniyada yiqildi; odatda bu qadam taxminan 190 soniya davom etadi.
    - Shu commit'dagi Client job (vite build) va Windows build o'tgan.
    - Keyingi commit'lar (`c2be4a2`, `bb5944b`) shu kodni o'zgartirmasdan, faqat CSS tuzatishlari bilan to'liq o'tdi.
    - Loglarni ochiq API orqali o'qib bo'lmadi (avtorizatsiya kerak), shuning uchun aniq sabab noma'lum. Ehtimol tarmoq yoki Gradle bilan bog'liq vaqtinchalik nosozlik.
