# KALIT — logo (FLOW)

Belgi: "FLOW — Speech Flow". Bir-biriga o'ralgan shaffof lentalar, ular ichida ikki yuz va
o'rtada tovush to'lqini: tillar orasida oqib o'tadigan nutq va bilim. Doston tanlagan asl rasm:
[`design/brand/flow-reference.webp`](../design/brand/flow-reference.webp). Ikonkalar faqat shu
rasmdan olinadi: lentalar, yuzlar, to'lqin va ranglar qayta chizilmaydi.

| Fayl | Nima |
| ---- | ---- |
| `kalit-icon.png` | Asl plitka, tashqaridagi qora fon shaffof qilingan (1024). Windows ikonkalari, favicon va ilova ichidagi logo shundan. |
| `kalit-android-bg.png` | Android adaptive icon foni: plitkaning o'z foni, silliqlanib butun kvadratga yoyilgan. |
| `kalit-android-fg.png` | Android adaptive icon old qatlami: asl rasmdagi belgi, xavfsiz zonaga (markazning 61 %) sig'adigan o'lchamda, chetlari fonga silliq o'tadi. |
| `kalit-android.png` | Ikki qatlam birga: adaptive icon'ni bilmaydigan launcher'lar uchun. |
| `kalit-android.json` | `tauri icon` uchun manifest. |

Hammasi `tools/brand/build_flow_icons.py` bilan yaratiladi (Pillow, NumPy). Ikonkalarni yangilash
(`apps/client` ichida):

    python ../../tools/brand/build_flow_icons.py
    npx tauri icon ../../brand/kalit-icon.png -o <tmp>/w           # Windows: android/ dan boshqa fayllarni src-tauri/icons ga ko'chiring
    npx tauri icon ../../brand/kalit-android.json -o <tmp>/a       # Android: <tmp>/a/android ni src-tauri/icons/android o'rniga qo'ying

Tayyor ikonkalar repoda turadi; CI ularni qayta yaratmaydi. `tauri android init` o'zining standart
ikonkalarini qo'yadi, shuning uchun init'dan keyin (CI ham shunday qiladi):

    cp -r src-tauri/icons/android/. src-tauri/gen/android/app/src/main/res/
