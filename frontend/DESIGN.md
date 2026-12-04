# SocialPredict Frontend Design Brief

Status: **Direction A ("exchange grid") is the shipped design.** The current system is summarised in the next section; §0–§8 below are the original research brief written before the redesign, kept for its evidence (AI-tell research, accessibility checklist, colour maths). Where they disagree with the summary or the code, the summary, `src/styles/tokens.css`, `src/index.css` and the `/style` page win.
Stack: React 19, TypeScript, Tailwind 3.4, Vite. Fixed constraints: **dark theme is the default**, light theme is a full peer, and the "SP" mark and its **pink** stay.

## Current system (Direction A)

Chosen from two mockup directions: A's type held up better, and B's font read as generic. The look is modern trading-app (Polymarket/Kalshi-like) without copying either.

- **Type.** Onest Variable for everything; IBM Plex Mono only for usernames, config keys and formulas. Headings are bold with tight tracking (`-0.02em`); page titles 28/32px, section titles 18–22px. Every live number uses `tabular-nums`.
- **Radius.** Rounder than v1 on purpose: panels and cards 20–24px (`rounded-2xl`/`rounded-3xl`), buttons 10–14px (`rounded-lg`/`rounded-xl`), inputs 10px, chips 6px, avatars, pills and segmented controls fully round. No shadows on resting surfaces; elevation comes from `surface-1..3` steps and a 1px `border-subtle`.
- **Shell.** A top bar (logo, search with `/` shortcut, Markets/Stats/About, balance chip, account menu) and, on phones, a bottom tab bar. The v1 sidebar and rail are gone. Tablets reach Stats/About through the account menu.
- **Markets.** Topic tabs, status tabs and sort; a featured carousel (pins, or the five most traded) next to "Biggest movers" and "Closing soon" rails; a card grid with chance gauges, sparklines and one-tap Yes/No buttons that deep-link to a preselected ticket (`?side=`, `?answer=`).
- **Market detail.** Header with topic tile, chips and meta; a big chance number over the chart; a sticky ticket rail at ≥1024px (a bottom trade bar plus sheet below that); related markets from the same topic.
- **Outcome colours.** Yes is teal/cyan, No is orange, pink is never an outcome. Soft buttons use 15% tints, solid on hover. Outcome labels are shown without emoji, and bare YES/NO are shown as Yes/No.
- **Topic tiles.** A tinted square with a glyph per topic; the hue comes from the admin's tag `colorKey`, then a keyword match, then a hash. Neutral (slate) tiles use semantic tokens, because Tailwind's neutral ramps are theme-remapped.
- **Focus.** A 2px accent outline everywhere. Text inputs draw a 1px accent ring plus an accent border (also on `:focus-within`, because date inputs move focus into their shadow root), and the trade zone swaps accent for `fg`.
- **Data pacing.** Per-market preview fetches (sparklines, movers) go through `api/backgroundFetch.js` (2 in flight, backs off on 429) so the production limit of 1 req/s with a burst of 10 is not exceeded.

## 0. Design stance (read this first)

_§0–§8 predate the redesign. File names in them (`main.jsx`, `Sidebar.jsx`, `SellButtons.jsx`, …) refer to the code as it was then, and §3's font picks were superseded by Onest._

SocialPredict is a **forecasting instrument with a social layer**. It is not a landing page. Each screen should answer three questions quickly: what is the question, what does the crowd think (a number), and what can I do (Yes or No).

The look comes from four deliberate choices. Everything else stays quiet.

1. **Market questions read like headlines.** v1 set them in Schibsted Grotesk; *superseded: Onest, see Current system.*
2. **Big tabular probability numerals** are the hero of every market surface.
3. **Brand pink accent**, kept from the existing SocialPredict mark and used sparingly: brand, primary non-trade actions, focus ring, active navigation. It never appears inside the trade panel.
4. **Dense, divided lists** instead of card grids. Cards are reserved for things you act on independently. *(v2 keeps divided lists for rankings, positions and activity, but the markets index is a card grid.)*

## 1. Avoiding the "AI-generated" look

### 1.1 What the evidence shows

- **Measured, not just opinion.** Adrian Krebs scored about 1,400–1,590 Show HN landing pages against roughly 16 DOM/CSS patterns and put 22% in the "high" tier (4+ patterns) (https://adriankrebs.ch/blog/design-slop/, coverage at https://www.gigazine.net/gsc_news/en/20260423-design-slop).
  - Patterns checked: Inter everywhere; Space Grotesk, Instrument Serif and Geist; "VibeCode purple"; permanent dark mode with mid-grey text; barely passing contrast; gradients; colored glows; a badge above the H1; colored card edge stripes; identical icon-topped feature cards; stat banners; emoji navigation icons; all-caps labels; default shadcn/ui; glassmorphism.
- **Where the purple comes from.** It is usually traced to Tailwind UI's `bg-indigo-500` default; Adam Wathan joked about this in 2025 (https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p).
- **Seven common tells and their fixes** (https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui):
  - neon palettes with no hierarchy;
  - decorative glows on dark backgrounds;
  - emoji as icons;
  - purple-to-indigo gradients;
  - cards nested in cards;
  - multicolored side tabs;
  - status dots that mean nothing.
- **Anthropic's own guidance** names Inter, Roboto, Open Sans, Lato and system fonts as generic, and warns against converging on picks like Space Grotesk (https://claude.com/resources/articles/improving-frontend-design-through-skills).
  - A later revision of the skill reportedly also flags these as defaults rather than choices (https://dev.to/kenimo49/anthropic-rewrote-frontend-design-skill-3-ai-design-cliches-named-with-hex-codes-22m4): a near-black background with one bright acid-green or vermilion accent, a cream `#F4F1EA` background with a terracotta accent, and hairline broadsheet layouts.
  - The same revision advises one real aesthetic risk with everything else restrained.

### 1.2 Banned and replacement rules (enforced in code review)

| Tell | Rule for SocialPredict |
|---|---|
| Purple/indigo, gradient text, gradient buttons | No `indigo-*`, `violet-*` or `purple-*` utilities in UI chrome (the admin-selectable violet tag colour is the one exception). No `bg-gradient-*` on text or buttons. The only gradient allowed is none. |
| Inter/Roboto/system-only typography; Space Grotesk, Geist, Instrument Serif | Onest + IBM Plex Mono (Current system). |
| Glassmorphism (`backdrop-blur`), colored glows, colored `shadow-*` | Depth comes from surface steps and 1px borders. Shadows are allowed on overlays only (§7). |
| Cards with shadows, cards inside cards | No resting shadows and no card-in-card. *(v1 also capped radius at 10px; Direction A deliberately uses 20–24px panels, see Current system.)* |
| Uniform 3-up icon card grids, stat banners, numbered steps | The markets index is a **list** by default (§2.2). Stats are shown as tables or charts with real data, not vanity counters. |
| Emoji as UI (`🪙` is currently used for credits in `Sidebar.jsx`, `SellButtons.jsx`) | Replace it with a single SVG coin glyph component plus an accessible label ("credits"). Also drop the emoji stat icons (`💬`, `👤`) in `MarketDetailsLayout.jsx`. Emoji stay allowed only as user content, including each user's `personalEmoji` avatar. |
| Generic icon soup (default Lucide set on every label) | Use one icon set (Phosphor Regular, or the existing `src/assets/svg` normalized to 20px/1.5px stroke). Icons appear only on nav, actions and status, never as decoration above headings. |
| ALL-CAPS section labels, pill badge above titles | Use sentence case everywhere. Category labels are plain `caption` text. |
| Always-dark with mid-grey body text | Body text is `#E9EDF2`/`#B9C0CC` (≥9.5:1). The light theme is first-class, with the same QA. |
| Status dots without meaning | Every dot or badge has a text label and a defined state (Open, Closing soon, Resolved YES, Resolved NO, N/A). |
| Perfectly even spacing everywhere | Spacing reflects hierarchy: 8px inside groups, 24–32px between groups (§7). |
| Page-load stagger animations, decorative blobs, sparkles | None. Motion only gives feedback (§7). |

**Defending against the "near-black + one bright accent" cliché.**
- The canvas is a blue-slate (`#0E1116`), not pure black.
- The accent is the existing brand pink, and it covers no more than about 5% of any screen. NO is orange rather than red or rose so it never reads as the brand colour.
- Most of the color on screen is the semantic YES/NO pair, which carries meaning.
- Dense lists keep 6px radii and real hierarchy, so they do not drift into a zero-radius "broadsheet" style.

## 2. Prediction-market information patterns

### 2.1 What real products do

- **Polymarket.**
  - The displayed probability is the bid/ask midpoint, and buys usually fill at the ask (https://docs.polymarket.com/polymarket-learn/trading/how-are-prices-calculated).
  - Yes is green and No is red, placed side by side (https://deadspin.com/prediction-markets/guide/kalshi-vs-polymarket/).
  - The layout is low-density and feed-like: cards with clean probability lines and no depth chart (https://avark.agency/learn/prediction-market-design-patterns).
- **Kalshi.**
  - Higher density, with a category taxonomy and order book/depth one click away (Avark, above).
  - Colors reportedly blue for Yes and purple for No. This rests on a single review, the Deadspin link above.
- **Manifold.** Open source. YES is `teal`, NO is `scarlet`, N/A is yellow, and the colors are mapped through CSS variables `--color-yes-*` and `--color-no-*` (https://github.com/manifoldmarkets/manifold/blob/main/web/tailwind.config.js, https://github.com/manifoldmarkets/manifold/blob/main/web/components/outcome-label.tsx). This is a precedent for moving away from pure green/red.
- **Metaculus.** Per search-result snippets of its question pages (not opened directly), it shows the community prediction alongside a histogram, median and forecaster count on a 0–100% axis (https://www.metaculus.com/questions/28845).
- **Broker-style (Robinhood event contracts).**
  - Pick an outcome, choose Yes/No, confirm. Rolling number counters run about 200–300ms.
  - Prices are shown as "72¢", with the percentage as the plain-language primary.
  - Muted green/red is used only for movement (Avark, above).
- **Critique worth heeding.** A midpoint price in an illiquid market can mislead, and price moves are not tied to news (https://humaninvariant.substack.com/p/novel-interface-designs-for-prediction). Show liquidity or volume next to the probability, and allow annotations on the chart later.

### 2.2 SocialPredict patterns (spec)

**Markets index**
- The default view is a **dense list**, with an optional "Cards" toggle that is remembered per user.
- Row anatomy, left to right:
  - creator's `personalEmoji` in a 24px `surface-2` circle (the existing avatar model);
  - question (`title-sm`, 2-line clamp);
  - meta line (`caption`, muted): category · volume · closes in 3d · N users (`numUsers`);
  - 48×20 sparkline, hidden below `md`;
  - **probability** (`num-lg`, right-aligned);
  - delta (`▲ 4 pts` in YES color or `▼ 3 pts` in NO color; arrow plus color plus text).
- Row height is 64px on desktop and auto (min 56px) on mobile. Rows are separated by 1px `border-subtle`, with hover `surface-2`. The whole row is one link; quick-trade buttons appear on desktop hover/focus only.
- Filter bar: status segmented control (Open / Closing soon / Resolved), a sort select and a search field. It is sticky under the header.

**Probability display**
- Use integers: `63%`.
- Never show 0% or 100% for an open market; show `<1%` or `>99%`.
- Label it "chance" (`63% chance`). Movement is shown in percentage points (`+4 pts`), never as "+4%".
- The probability numeral itself is neutral `text-primary`. Color goes on the delta and on the YES/NO controls only.
- Binary split bar: a 6px bar with a YES segment (`yes`) and a NO segment (`no`) and a 2px gap. It is labelled in text with "Yes 63%" and "No 37%", never by color alone.

**Market detail, desktop ≥1024px**: 2 columns.
- **Main column**, fluid with max width 760px:
  1. question as H1 plus meta;
  2. probability hero (`num-hero`) plus delta plus volume and users (liquidity only if the backend exposes it);
  3. chart;
  4. tabs (current `ActivityTabs`): Bets, Positions, Leaderboard, Comments (currently a placeholder; hide it until built), plus a new Rules/Resolution tab.
- **Right column**, 344px, `position: sticky; top: header + 16px`: trade panel, then "Your position" summary.

**Trade panel**, top to bottom:
1. **Buy | Sell** as APG tabs.
2. **Outcome selector**: a 2-option radio group (`role="radiogroup"`), not tabs, with buttons "Yes 63%" and "No 37%". The selected one is a solid fill in the outcome color; the unselected one is outlined.
3. **Amount input**: `inputmode="decimal"`, right-aligned tabular numerals, coin glyph prefix, and quick chips `+10 +50 +100 Max`. Balance is shown under it ("Balance 1,240").
4. **Summary rows** (`dl`, label left and value right, tabular): shares, payout if correct, and (new, needs backend) average price and probability after trade.
5. **Submit button**, full width, 48px, filled with the outcome color. Its label states the exact action: "Buy Yes · 50". Errors are inline under the input and say what happened and how to fix it ("Not enough credits: you have 40").
6. After success: a polite live-region toast with an inline summary. No confetti.

**Mobile (<768px)**
- The trade panel becomes a **sticky bottom bar**: 64px plus `env(safe-area-inset-bottom)`, with two half-width buttons "Yes 63%" and "No 37%".
- Tapping a button opens a **modal bottom sheet** pre-set to that outcome:
  - `role="dialog"`, `aria-modal="true"`;
  - max height `90dvh`;
  - visible Close button;
  - Escape, Back gesture and scrim tap all close it;
  - drag-to-dismiss is optional, never the only way to close (WCAG 2.5.7);
  - sheets never stack (https://www.nngroup.com/articles/bottom-sheet/).
- The bottom nav is hidden on market detail while the trade bar is shown, so there are never two stacked bars.
- Add `scroll-padding-bottom: calc(64px + env(safe-area-inset-bottom) + 8px)` so focused elements are not hidden behind the bar (WCAG 2.4.11, technique C43).

**Charts**
- **One** library. The repo currently ships canvasjs, chart.js, recharts and d3; consolidate on Recharts (SVG, already a dependency).
- Probability-of-YES is a **step line** (`type="stepAfter"`, since probability changes only at trades) at 2px in `--yes`.
- No gradient fill. If an area is used, make it a solid `--yes` at 8% opacity.
- Y axis is **fixed 0–100%**, never auto-scaled. Labels sit on the right (finance convention) at 25/50/75. Gridlines are `border-subtle`, with a dashed 50% reference line in `border-strong`.
- Range toggles: 1D 1W 1M All, as a segmented radio group. The current value label is pinned at the line end. A crosshair tooltip shows value and timestamp.
- Animation is off by default and always off under reduced motion.
- Multi-outcome or poll charts: at most 4 series, each labelled directly at the line end (no legend-only identification).
- Accessibility: see §5.

**Number formatting.** Use `Intl.NumberFormat` everywhere through one `formatNumber` helper.
- Credits use thousands separators (`1,240`). Compact forms (`12.4K`) appear in lists and cards only; tables and tooltips show full values.
- Negatives use U+2212 `−`, and signs are always explicit on deltas and P&L (`+120`, `−45`).
- Dates: relative in lists ("closes in 3d"), absolute in tooltips and rules ("12 Jan 2027, 18:00 CET").
- All changing or comparable numbers get `tabular-nums` and are right-aligned in columns.

## 3. Typography

> v1 recommended Schibsted Grotesk; Direction A ships Onest. The evaluation method below still applies.

All candidates below were checked with fontTools on the actual font files for the OpenType `tnum` feature (tabular figures) and `zero` (slashed zero).

| Pairing | UI and headings | Numbers | Mono (code, IDs, API keys) | Notes |
|---|---|---|---|---|
| **A, recommended** | **Schibsted Grotesk** (variable, wght 400–900) | Same family with `tnum` (verified in the shipped `@fontsource-variable` latin woff2) | **IBM Plex Mono** 400/500 | "Digital-first … crafted for user interfaces", taking cues from Schibsted's printed-media history (Bakken & Bæck, 2023; https://github.com/google/fonts/blob/main/ofl/schibstedgrotesk/DESCRIPTION.en_us.html); x-height 0.527 em, which holds up at 13–14px. Not on any "slop" list. |
| B | **Archivo** (variable, wght 100–900, **wdth 62–125**) | Same family; use `font-stretch: 87.5%` for big numerals and narrow table columns | JetBrains Mono | The width axis is the strongest tool for 320px screens and dense tables. Has `tnum` and `zero`. More neutral voice. |
| C | **Red Hat Display** (headings) + **Red Hat Text** (body, wght 300–700) | Red Hat Text with `tnum`/`zero` | Red Hat Mono | One coherent superfamily and the safest option. Lower x-height (0.488), so body text should be 16px. |

Rejected:
- Inter, Roboto, Geist, Space Grotesk: generic or flagged.
- Albert Sans, Libre Franklin: no tabular figures at all. Hanken Grotesk: tabular-only digits, no proportional option.
- IBM Plex Sans: its default digits are already tabular, so proportional prose numbers are impossible, and it reads very corporate.

**Why A.**
- Questions are headlines, and Schibsted was drawn for exactly that.
- It has one variable file for all weights, real tabular figures, and good Latin Extended coverage (č ć š ž đ in the latin-ext subset).
- Pairing it with a humanist mono keeps code and IDs clearly different from numbers, without the "terminal aesthetic" cliché of setting every number in mono.

**Install and configure.**
- Packages: `npm i @fontsource-variable/schibsted-grotesk @fontsource/ibm-plex-mono`.
- In `main.jsx`, import `@fontsource-variable/schibsted-grotesk` and `@fontsource/ibm-plex-mono/400.css` and `500.css`.
- In the Tailwind config: `fontFamily: { sans: ['"Schibsted Grotesk Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'], mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'] }`.

**Feature caveats (verified).**
- The fontsource latin subset keeps `tnum` but drops `zero`, so do not rely on `slashed-zero`.
- The latin-ext subset has no `tnum`. Digits come from the latin subset, so this is harmless.

**Type scale.** Base 16px. Roles are named, not numbered.

| Token | Size / line-height | Weight | Tracking | Use |
|---|---|---|---|---|
| `num-hero` | `clamp(2.25rem, 1.6rem + 2.4vw, 3rem)` / 1 | 700 | −0.02em | Market probability hero |
| `h1` | `clamp(1.5rem, 1.3rem + 0.9vw, 1.875rem)` / 1.2 | 700 | −0.015em | Page title, market question |
| `h2` | 1.375rem / 1.75rem | 650 | −0.01em | Section titles |
| `h3` / `title-sm` | 1.0625rem / 1.5rem | 600 | 0 | Card and row titles, list questions |
| `num-lg` | 1.25rem / 1.5rem | 700 | −0.01em | List probability, balances |
| `body` | 1rem / 1.5rem | 400 | 0 | Descriptions, comments, rules |
| `body-sm` | 0.875rem / 1.25rem | 400 | 0 | Table cells, trade summary, inputs on desktop |
| `caption` | 0.8125rem / 1.125rem | 500 | 0.005em | Meta lines, axis labels, helper text |
| `micro` | 0.75rem / 1rem | 500 | 0.01em | Smallest allowed: chart ticks, badges |

**Rules.**
- Nothing below 12px. Remove the current `text-[10px]` uses.
- Inputs are at least 16px on mobile, so iOS does not zoom.
- Weights: 400 body, 500 labels, 600 titles, 700 headings and numbers, 800 at most for `num-hero` in light theme.
- Apply `tabular-nums` (Tailwind) to every number that updates or sits in a column (https://developer.mozilla.org/docs/Web/CSS/font-variant-numeric). Leave prose numbers proportional.
- Measure: long text (descriptions, rules, comments, about/CMS pages) at `max-width: 68ch`. Line-height 1.5 for body and 1.2–1.3 for headings.
- Use `text-wrap: balance` on h1/h2 and `text-wrap: pretty` on body.
- Long user strings (usernames, URLs, unbroken titles) get `overflow-wrap: anywhere` plus `min-w-0` on flex parents.

## 4. Color system

### 4.1 Theming mechanics (Tailwind 3.4)

- Tokens are CSS variables in **RGB channel form**, so opacity modifiers work (`bg-yes/10`).
- `:root` holds dark, which is the default. `[data-theme="light"]` overrides.
- `tailwind.config.js` maps semantic names: `colors: { canvas: 'rgb(var(--canvas) / <alpha-value>)', ... }` and sets `darkMode: ['selector', '[data-theme="dark"]']` for rare overrides (supported from 3.4.1).
- Components use **semantic utilities only** (`bg-surface-1 text-fg border-border-subtle`). Raw palette classes such as `bg-gray-800` and `text-slate-400` are linted out.
- **Theme resolution order.**
  1. The stored user choice in `localStorage['sp-theme']` (`dark` | `light` | `system`).
  2. If none is stored, default to **`dark`**.
  3. `system` follows `prefers-color-scheme` live, through `matchMedia(...).addEventListener('change')`.
- To avoid a flash, an inline script in `index.html` `<head>` sets `data-theme` and `style="color-scheme: dark|light"` before React mounts.
- The toggle lives at the bottom of the sidebar and in the mobile "More" drawer, as a 3-option radio group: Dark / Light / Auto.
- Charts read token values with `getComputedStyle` and re-render on theme change.

```css
:root { --canvas: 14 17 22; --surface-1: 22 26 33; --fg: 233 237 242; --yes: 56 198 212; /* … */ color-scheme: dark; }
[data-theme="light"] { --canvas: 244 246 248; --surface-1: 255 255 255; --fg: 17 21 27; --yes: 0 107 121; /* … */ color-scheme: light; }
```

### 4.2 Palette

Contrast ratios below were computed with the WCAG 2.x relative-luminance formula. They are the minimum across canvas, surface-1, surface-2 and surface-3 unless noted. Targets: text 4.5:1 (SC 1.4.3), UI boundaries and focus 3:1 (SC 1.4.11).

| Token | Dark | Light | Use | Min contrast, dark / light |
|---|---|---|---|---|
| `canvas` | `#0E1116` | `#F4F6F8` | Page background | n/a |
| `surface-1` | `#161A21` | `#FFFFFF` | Panels, list containers, trade panel | n/a |
| `surface-2` | `#1E232C` | `#ECEFF3` | Inputs, row hover, segmented-control track | n/a |
| `surface-3` | `#272D38` | `#E2E6EC` | Pressed/selected rows, tooltips | n/a |
| `border-subtle` | `#2A303B` | `#D9DEE5` | Dividers (decorative only, not a boundary) | 1.04 / 1.08 (exempt) |
| `border-strong` | `#737D90` | `#737C8D` | Input and checkbox outlines, outlined buttons | 3.34 / 3.35 ✓ |
| `fg` | `#E9EDF2` | `#11151B` | Body and headings | 11.76 / 14.62 ✓ |
| `fg-secondary` | `#B9C0CC` | `#394150` | Secondary text | 7.56 / 8.19 ✓ |
| `fg-muted` | `#959EAD` | `#566070` | Meta, captions, placeholders | 5.12 / 5.08 ✓ |
| `fg-disabled` | `#5C6575` | `#9AA2AF` | Disabled only (exempt) | n/a |
| `accent` | `#F7468E` | `#C2185B` | Brand pink: primary non-trade buttons, active nav bar | 4.10 / 4.69 ✓ (≥3) |
| `accent-hover` | `#FF69A4` | `#A8124E` | Hover/pressed accent fill | n/a |
| `on-accent` | `#16070D` | `#FFFFFF` | Text on accent fill | 5.81 / 5.87 ✓ |
| `accent-fg` | `#FF6FA8` | `#B0144F` | Links, accent text, focus ring | 5.33 / 5.48 ✓ |
| `yes` | `#38C6D4` | `#006B79` | YES text, fills, chart line | 6.71 / 4.96 ✓ |
| `yes-hover` | `#5DD3DE` | `#005662` | YES fill hover | n/a |
| `on-yes` | `#0B1417` | `#FFFFFF` | Text on YES fill | 9.05 / 6.21 ✓ |
| `no` | `#FF8F57` | `#A63F0A` | NO text, fills (orange) | 6.14 / 5.02 ✓ |
| `no-hover` | `#FFA67A` | `#8C3408` | NO fill hover | n/a |
| `on-no` | `#1A0D06` | `#FFFFFF` | Text on NO fill | 8.44 / 6.29 ✓ |
| `warning` | `#E9C349` | `#805300` | Closing soon, low balance | 8.14 / 5.31 ✓ |
| `info` | `#86B2FF` | `#1D5BB8` | Notices, neutral highlights | 6.47 / 5.17 ✓ |
| `yes-subtle` | `#16303A` | `#E3F0F2` | Selected-YES tint, positive delta chip | `yes` on it 6.72 / 5.33 ✓ |
| `no-subtle` | `#3A2A22` | `#FBEDE4` | Selected-NO tint, negative delta chip | `no` on it 6.07 / 5.50 ✓ |
| `accent-subtle` | `#3A2030` | `#FBE7EF` | Active nav row background | `accent-fg` on it 5.66 / 5.81 ✓ |
| `warning-subtle` | `#343027` | `#F2EEE6` | Warning banners | `warning` on it 7.74 / 5.75 ✓ |
| `info-subtle` | `#262F40` | `#E8EFF8` | Info banners | `info` on it 6.29 / 5.60 ✓ |
| `series-1` | `#38C6D4` | `#006B79` | Chart series 1 (= yes) | 6.71 / 4.96 ✓ (≥3) |
| `series-2` | `#86B2FF` | `#1D5BB8` | Chart series 2 | 6.47 / 5.17 ✓ (≥3) |
| `series-3` | `#E9C349` | `#805300` | Chart series 3 | 8.14 / 5.31 ✓ (≥3) |
| `series-4` | `#B9C0CC` | `#566070` | Chart series 4 | 7.56 / 5.08 ✓ (≥3) |

Chart series use these four tokens in order; never more than four lines in one chart.

The subtle tints are **solid hex values**, not alpha overlays, so their contrast is fixed whatever the parent surface.

**Error state.** Use `no` for validation errors. The context is different (a form field rather than an outcome), and errors always carry an icon and text.

### 4.3 YES/NO and colorblind safety

- Hues were chosen to separate under color-vision deficiency. Cyan-teal YES against orange NO gives ΔE76 = 96 normal vision, 56 protan, 72 deutan and 99 tritan in dark (light: 88 / 55 / 68 / 92), using Machado et al. 2009 simulation at full severity. That is clearly better than the rose NO of the first draft (27 protan, 42 deutan). Pure green/red would collapse under deutan.
- Color is **never the only cue** (WCAG 1.4.1, https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html):
  - every YES/NO control and badge carries the word "Yes" or "No";
  - deltas carry ▲ or ▼ plus a sign;
  - order is consistent (Yes left or top, No right or bottom);
  - resolved badges read "Resolved Yes", "Resolved No" or "N/A". N/A uses neutral `surface-3` with `fg-secondary`.
- **Accent quarantine.**
  - The accent sits close to `no` (ΔE 35; 23 deutan) and `info` sits close to `yes` (ΔE 45; tritan 14).
  - So **no accent or info fills inside or adjacent to the trade panel, outcome selector, probability bar or chart.**
  - On market pages the accent appears only in the global nav and in links in body text.

## 5. Accessibility checklist (WCAG 2.2 AA)

Normative text: https://www.w3.org/TR/WCAG22/

- [ ] **Focus visible.**
  - All interactive elements get `:focus-visible { outline: 2px solid rgb(var(--accent-fg)); outline-offset: 2px; }`; ring contrast is ≥4.9:1 in both themes.
  - Never `outline: none` without a replacement.
  - Inside the trade panel the ring uses `fg` instead, because of the accent quarantine.
- [ ] **Focus not obscured (2.4.11).** Set `scroll-padding-top` to the header height and `scroll-padding-bottom` to the bottom bar or nav height. Toasts must not cover the focused element (https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).
- [ ] **Target size (2.5.8).**
  - Minimum 24×24 CSS px, or 24px spacing circles. Exceptions: inline links, equivalent controls (https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
  - House rule (same as §7): **44px** minimum for every control below 1024px; on desktop 40px default and 32px compact (table row actions only, spaced so 2.5.8 still passes); 48px for trade submit and bottom-bar buttons.
- [ ] **Dragging (2.5.7).** Sheet swipe-to-dismiss, chart scrubbing and any slider all have a non-drag alternative: Close button, range buttons, tap-to-set (https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).
- [ ] **Dialogs and sheets**, following the APG modal dialog pattern (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/):
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to the title;
  - focus moves inside on open (to the amount input in the trade sheet);
  - Tab/Shift+Tab are trapped;
  - Escape closes;
  - focus returns to the trigger;
  - the background gets `inert`.
  - Use native `<dialog>` with `showModal()` where possible.
- [ ] **Tabs** (Buy/Sell, market detail sections, profile, stats) follow the APG pattern (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/):
  - `tablist` with an accessible name, `tab` with `aria-selected` and `aria-controls`, and `tabpanel` with `aria-labelledby`;
  - Left/Right arrows with wrap, Home/End;
  - roving `tabindex`.
  - Tabs that change the URL (profile `?tab=`) can be links in a `nav` instead; do not mix the two models.
- [ ] **Menus** (account menu, sort, admin row actions): a menu button with `aria-haspopup`/`aria-expanded`, arrow-key navigation, Escape returns focus to the button. For plain navigation lists, use a disclosure plus links rather than `role="menu"`.
- [ ] **Radio groups** for outcome Yes/No, chart ranges, theme and status filters: native `<input type="radio">` styled as segmented controls, inside a `fieldset` with a `legend` (it can be visually hidden).
- [ ] **Landmarks and skip link.**
  - Landmarks: `header`, `nav aria-label="Primary"`, `main id="main"`, `aside aria-label="Trade"`, `footer`.
  - The first focusable element is "Skip to content", visible on focus.
  - One `h1` per page and no skipped heading levels.
- [ ] **Forms** (create market, login, register, change password, admin):
  - every input has a visible `<label>`, never a placeholder alone;
  - required fields marked in text;
  - errors are inline, linked through `aria-describedby`, and use `aria-invalid="true"`;
  - on submit, show an error summary at the top and move focus to it;
  - `autocomplete` attributes set on auth fields.
- [ ] **Live updates.**
  - Trade results go to `role="status"` (polite). Probability changes do **not** announce continuously.
  - Errors go to `role="alert"`.
- [ ] **Reduced motion.** Under `@media (prefers-reduced-motion: reduce)`, remove transforms and slides; sheets and dialogs fade at 0–100ms; chart and number animations are off (https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion).
- [ ] **Color scheme.** Honor `prefers-color-scheme` when the theme setting is "Match system", and set the CSS `color-scheme` so native controls and scrollbars match.
- [ ] **Charts.**
  - The SVG gets `role="img"` with an `aria-label` summary, for example "Chance of Yes: 63%, up 4 points over 7 days, range 41–66%".
  - Add a "Show data table" disclosure under each chart that renders the series as a real `<table>` (https://www.w3.org/WAI/tutorials/images/complex/).
  - Range buttons are keyboard-operable.
  - Line versus reference meets 3:1 (YES line against canvas: 9.18:1 dark, 5.74:1 light).
- [ ] **Images.** The fox logo gets `alt="BrierFox Forecast"`. Emoji avatars get `aria-hidden="true"` when the username is shown next to them. Decorative SVGs get `aria-hidden="true"`.
- [ ] **Reflow and zoom.** No loss of content at 320 CSS px width or 400% zoom (SC 1.4.10). Text-spacing overrides (1.4.12) must not clip text: no fixed heights on text containers.

## 6. Responsive layout

> The sidebar and icon rail described here were replaced by the top bar and phone tab bar; see Current system.

**Breakpoints.** Keep the Tailwind defaults (`sm` 640, `md` 768, `lg` 1024, `xl` 1280). Design mobile-first, and **test at 320, 375, 768, 1024 and 1440**.

| Range | Navigation | Market detail | Content width |
|---|---|---|---|
| <768 | Top bar (56px): logo, balance, account. **Bottom nav** (64px plus safe area): Markets (`/markets`), Stats (`/stats`, holds the global leaderboard), Create, Profile (`/profile`, holds the user's markets and bets), More (drawer: Home, Polls, Notifications, About, Admin, Theme, Change password, Log out) | Single column; sticky Yes/No bar opens the trade sheet | 16px side padding |
| 768–1023 | **Icon rail** sidebar, 72px, with text labels under icons (no tooltip-only labels) | Single column; trade panel inline below the probability hero | 24px padding |
| ≥1024 | **Sidebar** 240px with labels, collapsible to the 72px rail (state persisted). Admin items in a separate labelled group | 2 columns, sticky 344px trade panel | Main max 1200px, 32px padding |

- The bottom nav has 5 items at most. The active item shows an icon plus a label with a `fg` color change and a 2px `accent` top bar, and gets `aria-current="page"`.
- "Create" in the bottom nav is a normal item, not a floating gradient FAB.
- Logged-out users see Markets, Stats, About and Log in.

**Tables to lists below `md`.**
- **Bets, positions, activity, admin user lists** become stacked rows. The primary line is the subject, with the value right-aligned. The secondary line is a `caption` meta row. Use `<ul>` with `<dl>` pairs, not `display: block` on `<td>` (that breaks table semantics).
- **Leaderboards** stay real `<table>`s, as 2-D data allowed by 1.4.10. Reduce to Rank, User, Score below `md`, put the full stats in a tap-through row, and use a sticky first column. Only the table container may scroll horizontally (`overflow-x: auto`, `tabindex="0"`, an `aria-label`), never the page.

**No horizontal overflow at 320px.**
- Never use `w-screen`/`100vw`.
- Flex children that hold text get `min-w-0`.
- Images, SVG and charts get `max-width: 100%`.
- Long strings get `overflow-wrap: anywhere`.
- Fixed widths ≤288px.
- Add a CI or Playwright check that `document.documentElement.scrollWidth <= 320` on every route at 320px.

**Fluid type.** Only `h1` and `num-hero` use `clamp()` (§3); everything else stays fixed-step. Clamp formulas follow Utopia's method (https://utopia.fyi/type/calculator/) and still scale with browser zoom because they mix `rem` and `vw`.

**Logos across themes.**
- The header "SP" mark (`Logo.jsx`) hard-codes `fill: rgb(255,255,255)`. Change it to `fill="currentColor"` and set it to `text-fg` so it works in light theme.
- The BrierFox `HomePageLogo.png` (CMS home content) is fully opaque with a black background (checked: alpha channel present but every pixel opaque). In light theme, show it on a 10px-radius plate in `#0E1116`. Better: export a transparent-background PNG or SVG of the same art; the artwork itself does not change.

## 7. Spacing, radius, elevation, motion tokens

> Radius values in this section are v1 and superseded; see Current system.

**Spacing.** 4px base, using the default Tailwind scale.
- Allowed steps: 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px.
- Inside a component: 8–12px. Between related groups: 16px. Between sections: 32px (mobile 24px). Page top: 24px.
- Control heights: compact 32px (desktop table actions only), desktop default 40px, every control below 1024px 44px, primary and trade 48px.
- List rows: 56–64px. Table cells: 12px horizontal and 10px vertical padding.

**Radius.**

| Token | Value | Use |
|---|---|---|
| `radius-xs` | 2px | Probability bar, sparkline area, focus-adjacent chips |
| `radius-sm` | 4px | Inputs, chips, tags, tooltips, table row hover |
| `radius-md` | 6px | Buttons, cards, trade panel, segmented controls |
| `radius-lg` | 10px | Dialogs, popovers, top corners of bottom sheets |
| `radius-full` | 9999px | Avatars, toggles, radio dots only |

Remove the existing `borderRadius.badge: 12px`, and `rounded-full` from text chips (`.sp-chip`).

**Elevation.** Elevation comes from surface steps, not shadows.
- Levels: `canvas` (page), `surface-1` (panels), `surface-2` (inputs and hover), `surface-3` (selected and tooltip).
- Panels get a 1px `border-subtle` and no shadow.
- Shadows exist only for **floating** layers:
  - dark: `0 12px 32px rgb(0 0 0 / 0.5), 0 0 0 1px rgb(255 255 255 / 0.06)`;
  - light: `0 12px 32px rgb(17 21 27 / 0.14), 0 1px 2px rgb(17 21 27 / 0.08)`.
- Scrim: dark `rgb(0 0 0 / 0.6)`, light `rgb(17 21 27 / 0.4)`.
- z-index scale: sticky filter 20, header and nav 30, dropdown/popover 40, scrim 50, dialog/sheet 60, toast 70. This replaces the ad hoc `zIndex.sidebar: 40`.

**Motion.** Feedback only, with no ambient or entrance choreography.

| Token | Duration | Easing | Use |
|---|---|---|---|
| `motion-instant` | 0ms | n/a | Reduced-motion fallback |
| `motion-fast` | 120ms | `cubic-bezier(0.2, 0, 0, 1)` | Hover, press, color changes, tab indicator |
| `motion-base` | 200ms | `cubic-bezier(0.2, 0, 0, 1)` | Popovers, dropdowns, toasts in |
| `motion-slow` | 280ms | enter `cubic-bezier(0.2, 0, 0, 1)` / exit `cubic-bezier(0.4, 0, 1, 1)` at 200ms | Sheets, dialogs, drawer |

- Probability updates: crossfade the numeral over 200ms and flash the delta chip background (`yes-subtle` or `no-subtle`) for 600ms. No rolling counters on lists.
- Buttons: `active:scale-[0.98]` only on touch-sized primary buttons; removed under reduced motion.
- Animate only `opacity` and `transform`. Never animate layout properties or chart redraws.

## 8. Implementation order

1. Tokens + Tailwind mapping + theme script/toggle + fonts; delete legacy color names (`beige`, `primary-pink`, `neutral-btn`, `green-btn`, `red-btn`, …) once migrated.
2. Primitives: Button (accent, yes, no, outline, ghost), Field (label/hint/error), SegmentedRadio, Tabs, Dialog/Sheet, Menu, Toast, Badge, CoinAmount, Probability, Delta, SplitBar.
3. Shell (header, sidebar/rail, bottom nav, skip link, landmarks) → markets list → market detail + trade panel + sheet + chart (Recharts) → profile, leaderboards/stats, polls, create, admin.
4. QA at 320px in both themes: keyboard-only, VoiceOver/NVDA smoke test, reduced motion, axe-core zero violations.

Contrast, CVD and font claims above were computed (WCAG luminance, Machado 2009 matrices, fontTools on Google Fonts TTFs and fontsource woff2); re-run whenever a token changes.
