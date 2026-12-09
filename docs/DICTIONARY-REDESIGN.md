# Lug'at bo'limi: qayta dizayn hisoboti

Bo'lim: `/dictionary`. Ish 8 bosqichda bajarildi (2026-12-09). Backend, baza, API va sinxronlash o'zgarmadi:
lug'at to'liq qurilmada ishlaydi (Pyodide yadrosi va `translations.json`), server faqat sinxronlaydi.

## 1. Bosqichlar va commit'lar

| # | Bosqich | Commit |
| --- | --- | --- |
| 1 | Audit | — |
| 2 | Dumaloq RU ↔ UZ tugmasi | `63353e8` |
| 3 | Qidiruv maydoni va filtrlar | `c10e5d4` |
| 4 | So'z kartalari (ovoz, yulduzcha), qismlab chizish | `a9e4501` |
| 5 | Moslashuvchan grid | `94c2f0e` |
| 6 | Alifbo ustuni | `30ebdfe` |
| 7 | So'z oynasi, bo'sh va yuklanish holatlari | `fcbc0da` |
| 8 | Yakuniy sinov | shu hujjat |

## 2. Nima qilindi

- **RU ↔ UZ tugmasi** (`ui/dictionary/DirectionSwitch.vue`). Dumaloq shisha tugma: faol til ortida shisha tomchi, yorqin strelka
  qidiriladigan tildan tarjimaga qaraydi. U mavjud `dir` holatini almashtiradi: qidiruv tili, bosh so'z, alifbo va placeholder.
  Interfeys tili o'zgarmaydi. Yo'nalish qurilmada (`dictionary.direction`) va URL'da (`?dir=uz_ru`) saqlanadi.
  "Mening so'zlarim" ham yo'nalishga qarab tartiblanadi.
- **Qidiruv** (`ui/dictionary/SearchField.vue`): belgi, tozalash tugmasi, Escape, fokusda cyan yorqinlik.
  "Barcha so'zlar / Mening so'zlarim" — siljiydigan shisha thumb; turkum ro'yxati — o'z o'qi bilan, tanlanganda belgilanadi.
- **Kartalar** (`ui/dictionary/WordCard.vue`): so'z, tarjima, turkum nishonchasi va grammatika, "tekshirilmagan" belgisi.
  - Hover: 2px ko'tarilish, soya, cyan → amber chegara, amber chiziq. Faqat sichqonchada.
  - **Ovoz:** so'z oynasidagi bilan bir xil manbalar (`pronunciation/pronounce.ts`). Omonimlarda tugma yo'q.
  - **Yulduzcha:** `dictionary/saveWord.ts` orqali so'zni "Mening so'zlarim"ga va ikkala yo'nalish kartochkasiga qo'shadi.
    Saqlangan so'zda yulduzcha so'z oynasini ochadi: olib tashlash takrorlash tarixini ham o'chirgani uchun ataylab o'sha yerda.
- **Qismlab chizish** (`dictionary/progressive.ts`): avval 240 ta karta, qolgani bo'sh vaqtda bo'lak-bo'lak.
  Harfga sakrashda shu bo'limgacha darhol chiziladi.
- **Grid:** kartaning eng kichik kengligi 17rem, ustunlar ko'pi bilan 4 ta. Sahifa kengligi 1480px gacha.
  Ustunlar soni ResizeObserver bilan o'qiladi va ekrandan tashqari bo'limlar balandligini hisoblashda ishlatiladi.
- **Alifbo ustuni** (`ui/dictionary/AlphabetIndex.vue`, `dictionary/scrollSpy.ts`):
  - faol harf aylantirishni kuzatadi va orqasida shisha tomchi turadi;
  - harf bosilganda silliq o'tadi, sichqoncha yaqinidagi harflar kattalashadi;
  - kamroq harakat sozlamasida va barmoq bilan surilganda o'tish darhol bo'ladi.
- **So'z oynasi:** ochilish animatsiyasi, to'liq fon, yangi sarlavha (`LexemeDetail.vue`, "Tahlil" va "O'qish"da ham).
- **Bo'sh va yuklanish holatlari:** skeleton kartalar; natija yo'q, turkum bo'sh va "Mening so'zlarim" bo'sh holatlari chiqishi uchun tugmali.

## 3. Sinov (8-bosqich)

Brauzerda (dev server va production build) sinaldi:

- **Ikkala yo'nalish:** `книги` → книга, `стол` → стол, столица…, `kitob` → книга, книжка, глава.
  Kirillcha yozilsa, yo'nalishni almashtirish taklifi chiqadi. Interfeys tili o'zgarmadi.
- **Turkum filtri:** o'zbekcha yo'nalishda fe'llar 605 ta, alifbo 27 harf. Filtr bilan qidiruv ishlaydi.
- **Alifbo ustuni:**
  - П ga sakrash aniq tushadi (0px);
  - aylantirilganda faol harf ko'rinib turgan bo'lim bilan mos;
  - Я ga uzoq sakrashda harf yo'lda boshqasiga o'zgarmaydi.
- **Ovoz:** kartada ijro holati ko'rinadi, ovoz chiqdi.
- **Saqlash:**
  - yulduzcha so'zni saqlaydi;
  - qayta yuklagandan keyin ham saqlangan bo'lib qoladi;
  - "Kartochkalar" sahifasida 2 ta yangi kartochka paydo bo'ldi.

  Sinov so'zlari o'chirildi.
- **So'z oynasi:** urg'uli so'z, tarjima, turkum, misollar, jadval va "Kartochkalarda bor" belgisi. URL'dagi `?word=` bilan ochiladi.
  "Tahlil" sahifasidagi panel ham yangi sarlavha bilan ishlaydi.
- **O'lchamlar:** 320, 375, 700, 1024 (menyu yoyiq/yig'iq), 1280, 1600, 1920, 2560px.
  Ustunlar soni 1 → 2 → 3 → 4, toshib ketish yo'q, alifbo kartalarni bosmaydi.
- **Mavzu:** yorug' va qorong'i mavzu. Konsolda xato yo'q.
- **Tezlik (production build):**
  - yo'nalish almashishi 54–240 ms (eng sekini 3023 ta karta to'liq chizilgandan keyin);
  - so'z oynasi 187 ms da ochiladi.

Avtomatik testlar: vitest 143 ta (shundan 28 tasi lug'at uchun yangi), core pytest 464 ta, typecheck va build.

## 4. Ma'lum cheklovlar

1. **Haqiqiy qurilmada sinalmagan:** Windows ilovasi (WebView2) va Android telefon. Brauzer pane'i yashirin bo'lgani uchun
   animatsiyalar ko'z bilan baholanmadi, ular joylashuvni o'lchab tekshirildi.
2. **Reduced motion** brauzerda yoqib ko'rilmadi. CSS qoidasi va kod yo'llari (darhol sakrash, yaqin harfgina kattalashishi) tekshirilgan.
3. **"Turkumda so'z yo'q" holati** hozirgi lug'atda uchramaydi (11 turkumning hammasida so'z bor). Matn va tugma tayyor.
4. **So'z oynasi yopilishi** animatsiyasiz: komponent `v-if` bilan olib tashlanadi.
5. **"O'qish" sahifasidagi panel** brauzerda ochilmadi, chunki matn qo'shish kerak edi. U "Tahlil"dagi komponentning o'zi.
6. **Interfeys tili.** Topshiriq faqat o'zbekcha matnni so'ragan. Loyiha qoidasiga ko'ra har yangi matn uz, ru va en tillarida yozildi.
