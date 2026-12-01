# Zabon — logo

Logoni Doston tayyorlab berdi (`zabon-original.png`): chapda to'liq logo (belgi, "ZABON" yozuvi,
shior), o'ngda ilova ikonkasi. Belgi: "Z" harfi, ichida nutq pufakchasi (uch nuqta), ustida
ochilgan kitob. Ranglar: ko'k `#1E6EFF` → firuza, to'q sariq `#FF8C1E` → sariq, fon to'q ko'k.

| Fayl | Nima |
| ---- | ---- |
| `zabon-original.png` | Doston bergan asl rasm (1536×1024). |
| `zabon-icon.png` | Ikonka: dumaloq burchakli plitka, to'q sariqdan ko'kka o'tuvchi hoshiya. Windows ikonkalari va ilova ichidagi logo shundan. |
| `zabon-android.png` | Android ikonkasi: belgi butun kvadratni to'ldiradigan fonda, markazning yarmida. Android o'z shaklini (doira, kvadrat) o'zi qirqadi. |

Ikkalasi `tools/brand/build_icons.py` bilan asl rasmdagi o'ng ikonkadan olinadi (Pillow kerak).
Belgi plitka ichidan ajratib olinib, toza fonga qo'yiladi: shunda kichik o'lchamda ham tiniq turadi
va plitkaning nuri burchaklarga tushmaydi.

Ikonkalarni yangilash (`apps/client` ichida):

    npx tauri icon ../../brand/zabon-icon.png -o src-tauri/icons      # Windows
    npx tauri icon ../../brand/zabon-android.png -o /tmp/a && cp -r /tmp/a/android src-tauri/icons/

CI Android yig'ishda ikonkalarni `zabon-android.png` dan qayta yaratadi.
