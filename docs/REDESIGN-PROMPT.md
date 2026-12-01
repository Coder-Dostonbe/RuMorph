# ZABON — Complete UI/UX Redesign: Windows + Android

## ROLE

Act as a Senior UI/UX Designer for premium EdTech products, an Android Product Designer, a motion designer, and a Senior Frontend Engineer.

Your task is to redesign and **implement** the interface of **ZABON**, an existing, working Russian-learning application for Uzbek speakers, on **both platforms**:

1. Windows desktop application.
2. Android mobile application.

This is not a new application and not a visual concept. You are improving a working product inside its existing architecture. Preserve all existing functionality, business logic, backend integrations, data structures and learning features.

The result must feel like one unified, premium language-learning ecosystem: the same brand and the same data on both platforms, with navigation and layout adapted to each platform.

---

## 0. PROJECT RULES (OVERRIDE EVERYTHING BELOW)

Read `CLAUDE.md`, `docs/MASTER_PROMPT.md` and `docs/DECISIONS.md` before starting. Their rules take precedence over this prompt. The most relevant ones:

1. **No fake features or data.** No fake statistics, demo data, mock data or buttons that lead nowhere. A metric that the app does not track is not shown.
2. **Interface text in three languages.** Uzbek Latin is the primary language and the default. Every new UI string is added to `uz`, `ru` and `en` (`apps/client/src/i18n/`). The Uzbek labels in this prompt are the exact `uz` texts. Do not hardcode text in components.
3. **No emoji** anywhere in the interface.
4. **Ask before adding any large library** (animation, chart or UI kit). The default is plain CSS, SVG and Vue.
5. **No AI claims in the interface.** AI features are not implemented yet. Do not write "AI-powered" or similar anywhere the user can see.
6. **Offline-unavailable features** say clearly that internet is needed.
7. **Work in stages.** After each stage: report what was done, which files, test results and what remains. Start the next stage only after the user approves.
8. **Git.** Each finished step is a separate commit (`feat:`, `fix:`, `docs:`, `test:`, `chore:`), all tests pass before a push, only normal pushes (no force push, no history rewriting), no secrets are committed. Keep `Desktop/RuMorph` in sync after each push.
9. **ArabMorph (`Desktop/arabmorph-ai`) is read-only.**
10. **No XP or level system.** Streaks, daily goals and statistics are allowed; points and levels are not.

---

## 1. BRAND IDENTITY

- **Product:** ZABON
- **Product type:** Russian-language learning application for Uzbek speakers
- **Official slogan (use exactly):** "O‘rgan. So‘zla. Rivojlan."
- **Personality:** premium, modern, intelligent, minimalist, elegant, friendly and motivating. It must look like professional software, not a game.

### Logo

- The official logo lives in `brand/` (`zabon-icon.png`, `zabon-android.png`) and in `apps/client/public/brand/zabon.png`.
- Use it as is. Do not redesign, reinterpret, recolor or replace it, and do not create alternative logos.
- The app icon tile background is currently `#050C26`. Change it to Deep Navy `#07142F` only if the user approves.

### Design tokens

| Token | Color | Use |
|---|---|---|
| Deep Navy | `#07142F` | Main background |
| Dark Navy | `#0B1B38` | Secondary surfaces |
| Elevated Surface | `#102544` | Cards, sheets, dialogs |
| Electric Blue | `#087BFF` | Primary accent, active states |
| Cyan | `#24D5F5` | Interactive highlights |
| Amber | `#FF9A23` | Streak and important highlights |
| Golden Yellow | `#FFD45A` | Achievement-type highlights |
| White | `#FFFFFF` | Primary text |
| Secondary Text | `#AAB8CC` | Secondary text |
| Muted Text | `#73839B` | Captions, hints |

- **Borders:** subtle transparent white, with soft blue and amber highlights where meaningful.
- **Balance:** solid surfaces, subtle gradients, transparency and depth.
- **Avoid:**
  - pure black backgrounds
  - excessive gradients, glow or neon
  - decoration that carries no meaning
  - too many heavily rounded cards
- Check text contrast against WCAG AA on every surface.

---

## 2. FIRST: AUDIT THE EXISTING PROJECT (STAGE 1)

Known context (verify it, do not trust it blindly):

- **Stack:**
  - Tauri 2 shell for Windows and Android.
  - One shared Vue 3 + TypeScript + Pinia + vue-router client: `apps/client`.
  - Python domain core `tilsim_core` (standard library only), running on the device through Pyodide.
  - Cloudflare Python Worker backend: `apps/api`.
- **One client for both platforms.** Every visual change affects both Windows and Android unless it is explicitly scoped.
- **Platform and layout switches:**
  - `src/app/platform.ts` exports `platform` and `compact`.
  - `App.vue` shows the sidebar when not compact and the bottom bar when compact.
  - `main.ts` sets the class `android` on `<html>`.
  - `style.css` defines `--status-h` and `--nav-inset` for the Android status and navigation bars (the app is edge-to-edge).
- **Navigation:**
  - The menu order lives in `src/app/nav.ts`; items marked `primary` go to the phone bottom bar.
  - `/more` (`MoreView.vue`) lists all sections on a phone.
  - The admin item is hidden until admin mode is unlocked. Keep that behavior.
- **Routes and views:**
  - `/` Home
  - `/dictionary` Lug‘at
  - `/cards` Kartochkalar
  - `/reading` O‘qish
  - `/tests` Mashqlar
  - `/grammar` Grammatika
  - `/spell` Imlo
  - `/calendar` Taqvim
  - `/analyze` Tahlil (morphological word analysis, **not** analytics)
  - `/account` Hisob
  - `/settings` Sozlamalar
  - `/about` Ilova haqida
  - `/admin` (hidden)
- **Learning data:** `core/src/tilsim_core/stats.py`, computed from the learner's own records.
  - Per day: `reviews`, `reviews_right`, `readings`, `reading_minutes`, `tests`, `test_answers`, `test_right`, `words_added`, `due`.
  - `summary()`: word totals (`total`, `known`, `learning`), cards (`total`, `new`, `learning`, `mature`, `due_now`), `today_done`, a `week` aggregate, `month_active_days`, `last_14_days`.
  - `month()`: one calendar month.
  - A day counts as active if it has reviews, readings, tests or added words.
- **Themes:** light, dark and system (`stores/settings.ts`). Keep all three.
- **Libraries:** no chart or animation library is installed. Do not add one.
- **Reduced motion:** there is a `prefers-reduced-motion` block in `style.css`.
- **Existing UI parts:** shared components are in `src/ui/` (`AppIcon.vue` is the icon set) and the existing Home dashboard is `HomeView.vue`.

Before changing anything, report briefly:

1. What you confirmed or found different from the list above.
2. Where each dashboard metric comes from.
3. Which metrics are **missing** (see section 7).
4. The list of files and modules you will create or modify.

---

## 3. DESIGN SYSTEM (STAGE 2)

Extend the existing styling in `style.css` (CSS custom properties). Do not introduce a second, conflicting design system.

Define tokens and reusable components for:

- Colors in dark and light variants. Light mode uses the same brand, but its own chosen steps, not inverted colors.
- Typography scale (the existing font is Noto Sans Variable).
- Spacing scale and corner radii (few, consistent values).
- Elevation and borders.
- Motion: durations, easing and spring parameters in one place.
- Cards, buttons (primary, secondary, quiet), navigation items, progress bars and rings, stat tiles, empty states, skeleton loaders, dialogs and bottom sheets.

Rules:

- Reuse components across views; avoid duplicated styling.
- Each component works in dark and light themes, on desktop and on Android.

---

## 4. WINDOWS: LIQUID GLASS SIDEBAR (STAGE 3)

### Layout

- A premium vertical sidebar:
  - official logo at the top
  - all sections from `nav.ts` in the existing order
  - elegant typography and consistent spacing
- Optional collapse to icons only. The collapse state is stored in settings.
- The content area uses the remaining width efficiently, with no horizontal scrolling at 1366x768 and above.

### Liquid Glass indicator: behavior

1. When the pointer hovers over an item, a translucent, softly rounded glass indicator moves to that item.
2. During movement it stretches and deforms like liquid.
3. A short concave "neck" or indentation remains at the previous position and is absorbed as the indicator leaves.
4. At the destination it settles back into its natural shape with a spring motion.
5. A subtle light reflection travels across its surface. Highlights are restrained: Electric Blue and Cyan, with a touch of Amber or Gold.
6. Icons respond with a slight scale and illumination.

### Interaction rules

- Hover moves the indicator only. It never navigates.
- A click navigates.
- The current page is always identifiable, even while the indicator is elsewhere. Do not rely on color alone; use the indicator plus label weight or a marker.
- When the pointer leaves the sidebar, the indicator returns to the current page.
- Keyboard focus moves the indicator the same way hover does.
- Hover behavior applies only under `(hover: hover) and (pointer: fine)`. On touch, a tap navigates directly.

---

## 5. ANDROID: MOBILE-FIRST NAVIGATION (STAGE 6, SEE ORDER IN SECTION 11)

Android gets its own mobile-first interface. Do not shrink the desktop layout.

### Bottom navigation

- A compact bottom bar with these slots:
  1. **Bosh sahifa** → `/`
  2. **O‘rganish** → `/cards` (flashcard learning)
  3. **Mashqlar** → `/tests`
  4. **Tahlil** → `/analyze`
  5. **Bo‘limlar** → the "Barcha bo‘limlar" screen
- Every slot opens an existing route. Lug‘at and the other sections stay reachable from "Barcha bo‘limlar" and from the Home quick actions.
- The active slot follows the actual current route, including routes reached from "Barcha bo‘limlar" or deep links.
- Android back navigation behaves correctly.
- The bar respects the system navigation inset (`--nav-inset`).
- Content is never hidden behind the bar: scroll containers get bottom padding equal to the bar height plus the inset.
- Keyboard handling: the bar hides or stays below the keyboard so that it never covers text fields.

### Liquid Glass indicator for touch

1. On tap, the indicator moves to the selected item.
2. It stretches slightly while moving and deforms elastically.
3. It settles back into its natural shape.
4. A subtle light reflection crosses its surface once.
5. A restrained Cyan / Electric Blue highlight marks the selected item.

Plus:

- Pressed state on tap (a scale-down of 0.96–0.98 and a highlight), with no hover-dependent behavior.
- Rapid repeated taps retarget the animation from its current position, without jumps or queued animations.
- Orientation and layout changes recompute the indicator position.

### "Barcha bo‘limlar" screen

Replace or rework `MoreView.vue` at `/more`. Group the sections:

| Group | Sections |
|---|---|
| **Lug‘at** | Lug‘at, Kartochkalar |
| **Amaliyot** | O‘qish, Mashqlar |
| **Til bilimlari** | Grammatika, Imlo, Tahlil |
| **Shaxsiy** | Taqvim, Hisob |
| **Ilova** | Sozlamalar, Ilova haqida (and Admin only when unlocked) |

- Compact cards with a consistent icon, a clear label and a one-line description where useful.
- Every card opens its existing route. No decorative cards. No section is removed or hidden.

### Mobile touch requirements

- Touch targets are at least 48x48 dp.
- Clear pressed states.
- No hover-only features.
- Proper scrolling.
- Safe-area awareness (`--status-h` at the top).
- No overlapping interactive elements.
- Pinch zoom stays disabled, as it is now.

---

## 6. HOME DASHBOARD (STAGE 4)

Redesign `HomeView.vue`. Keep all information it shows today and improve hierarchy and presentation.

- **Desktop:** a balanced grid.
- **Android:** a single column ordered by importance, with as little scrolling as possible and cards compact but readable.

### A. Welcome header

- Greeting: by name when the user is signed in to an account; otherwise a neutral greeting.
- Current date.
- A short motivational line, chosen from a small fixed set of i18n strings.
- The ZABON logo with the slogan, used with restraint.

### B. Daily goal

- **Target:** a daily goal the user sets in Sozlamalar, for example the number of card reviews per day (see section 7).
- **Display:** done today, remaining, and a progress ring or bar. "Done" comes from `today_done`.
- **Quick actions:**
  - "Mashq qilish" → `/tests`
  - "Matn o‘qish" → `/reading`
  - "Lug‘atni ochish" → `/dictionary`
  - "Kartochkalarni takrorlash" → `/cards`, shown only when cards are due

### C. Statistics

Only metrics the data model provides:

- Words in the vocabulary: total, being learned, known.
- Cards: total, new, learning, mature, due now.
- Reviews this week and their accuracy.
- Test accuracy this week.
- Reading minutes this week.
- Active days this week and this month.

Numbers count up on first load; there is no count-up under reduced motion. Hide accuracy when it is `null`; do not show 0%.

### D. Streak

- Current streak: consecutive active days ending today. If today is not active yet, the streak ending yesterday counts as current.
- Also show the longest streak.
- Use the warm Amber / Gold accent, together with an icon and text.
- No XP and no levels.

### E. Weekly progress

- A 7-day bar chart drawn with SVG or CSS: activity per day (reviews, tests, readings, words added).
- Optional second view: reading minutes per day.
- One axis only. Readable on a 360 dp wide screen.
- Bars animate on load, except under reduced motion.

### F. Activity calendar (two levels)

**Default view:**
- The last 7 days, with each day marked active, partially active or empty.
- Empty days must look different from active ones by more than color: an outline versus a fill.

**Expanded view:** a GitHub-style heatmap of the last 12 months.
- Month labels, weekday labels, and a legend of intensity levels.
- Single-hue intensity scale (blue → cyan). Level 0 is a neutral empty cell.
- Intensity is based on that day's real activity count. Document the thresholds.
- Desktop: hover tooltip with the date and that day's real numbers.
- Android: a tap opens a small sheet with the same summary: reviews, tests and answers, readings and minutes, words added.
- On narrow screens, the heatmap scrolls horizontally inside its own container (starting at the most recent week) and never makes the page overflow.
- A new user sees a meaningful empty state, not an empty grid that looks broken.
- The existing Taqvim screen (`CalendarView.vue`) stays and keeps working. It can reuse the new components.

### G. Recently added words

- The latest few vocabulary entries: Russian word with its stress mark (`accented`), Uzbek translation, the date it was added, and the pronounce button where a voice is available.
- Tapping an entry opens its dictionary entry.
- Hide the section when the vocabulary is empty.

### H. Recent activity

- Show only if a real event list can be derived from existing records.
- Otherwise omit the section; never show an empty placeholder.

---

## 7. DATA: WHAT EXISTS AND WHAT MUST BE ADDED

| Metric | Status | Action |
|---|---|---|
| Word totals, card states, per-day activity, reading minutes, week/month aggregates | Exists | Use as is |
| Streak (current and longest) | Not computed, derivable | Add a pure function to `stats.py` from the existing per-day data. Unit tests in `core/tests`. No new tracking. |
| Annual heatmap data | Only `month()` exists | Add a range function (last N days) to `stats.py` and expose it through `bridge.py`. Unit tests. |
| Daily goal target | Missing | A new user setting with a sensible default and a range, stored with the other settings. It syncs only if settings already sync. |
| Total learning time across all activities | **Not tracked** | Do not show it. Show only reading minutes, labelled as reading time. List it in the final report as a limitation. |

Rules for this data:

- Never mark a day active without supporting data.
- Never invent values.
- Handle missing history safely.
- Do not change database schemas or backend APIs unless unavoidable. If a change is needed, explain it and get approval first.

---

## 8. ANIMATION SYSTEM (STAGE 7)

- **Page transitions:** short fade plus a small slide (8–12 px). No large movement.
- **Navigation:** liquid indicator morphing, icon scale and light, spring motion.
- **Cards:**
  - Desktop: subtle hover elevation and border illumination, with a smooth return.
  - Android: press feedback instead of hover.
- **Statistics:** number count-up, progress transitions, chart bars growing on load.
- **Loading:** a branded ZABON loading state for the first load (Pyodide start), plus skeleton placeholders. Avoid generic spinners.
- **Feedback:** button press animation and clear focus rings.

### Technical requirements for the Liquid Glass indicators

- Animate only `transform` and `opacity` where possible.
- For the shape, use one of:
  - an SVG path whose control points are interpolated by a small spring step function in `requestAnimationFrame`
  - CSS squash-and-stretch (`scaleX`/`scaleY`) on the main blob, plus a trailing "neck" blob that shrinks
- The animation loop runs **only while moving** and stops when the spring settles. No permanent loops.
- `backdrop-filter` blur only on the small indicator element, with a small radius, and only if it performs well in the Android WebView. Otherwise use a lightweight approximation: a semi-transparent fill with an inner highlight gradient and a 1 px light border.
- Under `prefers-reduced-motion`: the indicator moves instantly with a short opacity fade, and there is no reflection sweep and no count-up.
- Stability beats effects. Disable any effect that causes jank on a mid-range Android phone.

---

## 9. RESPONSIVENESS

- **Windows:** 1920x1080, 1600x900, 1366x768, and a freely resizable window. A narrow window switches to the compact layout as it does today.
- **Android:** small (360 dp), standard and large phones, different aspect ratios and densities, and system font scaling up to 130%.
- **Always:**
  - no horizontal overflow
  - no clipped or overlapping text
  - no broken cards
  - no content hidden behind the system bars or the bottom navigation

---

## 10. ACCESSIBILITY

- Meaningful accessible labels (`aria-label`) on icon-only buttons and navigation, in all three languages.
- Text contrast meets WCAG AA in both themes.
- Visible keyboard focus on desktop.
- Touch targets of at least 48 dp.
- Information is never conveyed by color alone (streak, heatmap levels, active page, empty days).
- The heatmap and charts have a text or table alternative for screen readers.
- Reduced motion is respected everywhere.

---

## 11. STAGES

Start each stage only after the user approves the previous one.

| Stage | Work |
|---|---|
| 1 | Audit and report (section 2) |
| 2 | Design tokens and reusable components (section 3) |
| 3 | Data additions: streak, range activity, daily goal setting, with tests (section 7) |
| 4 | Windows Liquid Glass sidebar (section 4) |
| 5 | Home dashboard (section 6 A–E, G–H) |
| 6 | Activity heatmap and weekly statistics (section 6 E–F) |
| 7 | Android bottom navigation, touch indicator, "Barcha bo‘limlar", mobile dashboard layout (section 5) |
| 8 | Animation polish and performance (section 8) |
| 9 | Testing and final report (sections 12–13) |

Do not stop at a mockup. Implement the actual changes in the project.

---

## 12. TESTING

Run before every push:

- Python core tests (`pytest` in `core/`), including new tests for streak, range activity and goal logic.
- Client type check (`vue-tsc`) and unit tests (`vitest`).
- Production build (`vite build`).
- CI on GitHub: the Windows installer and the Android APK both build.

Plus:

- **Navigation checks:**
  - every sidebar item, bottom bar slot and "Barcha bo‘limlar" card opens the right route
  - the active indicator matches the route after a click, back navigation and a deep link
- **Layout checks:**
  - the resolutions in section 9
  - light and dark themes
  - uz, ru and en (Russian and English strings are longer)
- Fix every regression you introduce.

---

## 13. ACCEPTANCE CRITERIA AND FINAL REPORT

Done only when:

1. Windows and Android share one coherent ZABON design, with a platform-appropriate layout on each.
2. The logo and brand are preserved.
3. The Windows sidebar Liquid Glass indicator works with hover, click, keyboard and pointer-leave as specified.
4. The Android bottom bar has the slots in section 5, with a working touch indicator and correct back behavior.
5. The Home dashboard shows only real data, with a working streak and daily goal.
6. The weekly view and the 12-month heatmap work, with tooltips on desktop and a tap sheet on Android.
7. Every existing section is reachable on both platforms.
8. The interface is in Uzbek Latin by default, with complete `ru` and `en` translations.
9. There is no XP or level system, no fake data, no emoji and no AI claims.
10. Accounts, sync, offline behavior, vocabulary, cards, reading, tests, grammar, spelling, calendar, analysis and settings work as before.
11. There is no unrelated refactoring and no new large dependency without approval.
12. All tests pass, and both the Windows and Android builds succeed.

The final report lists:

- files created and modified
- components created
- what was redesigned
- the Liquid Glass implementation details
- the data sources for each metric
- new dependencies (expected: none)
- tests run and their results
- known limitations and remaining work

Do not claim that anything works unless it was implemented and verified.

**ZABON — O‘rgan. So‘zla. Rivojlan.**
