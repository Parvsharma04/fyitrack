# Money Flow: UI/UX Design Document

Redesign for web and mobile app · Version 2.0

## 1. Why this redesign

Money Flow works, but it still reads like a tool. The canvas is a strong idea, while the UI around it (heavy palette cards, a long edit form, a five-line chart, eleven equal summary tiles) is dense and utilitarian. Version 2 turns it into a premium personal finance product: calm, confident, dark by default, number-first and tactile, in the spirit of CRED.

**Goals**

- Sleek and modern: dark-first, high contrast, generous space, big numerals
- Easy: one primary action per screen, plain language, details only when asked for
- One product across web (desktop, tablet) and the mobile app (iOS, Android, installed PWA)
- Keep the canvas as the signature feature, and make planning, especially big debt payments, feel effortless

**Non-goals:** bank syncing, tax filing, multi-user collaboration.

## 2. Audit of the current UI

| Area | Problem today | v2 direction |
| --- | --- | --- |
| Palette | Five large text cards compete with the canvas | Floating dock of icon buttons, labels on hover or long-press |
| Edit panel | Long form with many fields at once | Inspector with a big amount field, segmented frequency, extras under “More” |
| Summary | Eleven equal-weight tiles | One hero number, three supporting stats, the rest in a detail drawer |
| Chart | Five lines, tiny legend, hard to read | Three default series, toggles, a scrubber with tooltip |
| Big payments | Form rows with month numbers | Draggable pins on the timeline with live impact |
| Canvas | Flat grey, plain straight arrows | Colour-coded glow blocks, curved animated flow lines, glass Assets container |
| Mobile | Sheet covers the canvas, no gestures | Sheet with detents, pinch zoom, long-press menu |
| Identity | System fonts, white cards, emoji icons | Dark-first tokens, display numerals, custom line icons |

## 3. Design principles

1. **Numbers are the hero.** The most important figure on any screen is the largest thing on it.
2. **One thing at a time.** Each screen has one primary action. Everything else is secondary or hidden.
3. **Calm, not clinical.** Dark surfaces, restrained colour. Colour always means something (a block type or a warning), never decoration.
4. **Tactile.** Things have weight: dragging lifts, dropping settles, numbers roll to their new value.
5. **Show, don’t explain.** Flow lines, live previews and impact cards replace help text.
6. **Same product everywhere.** Web and app share tokens, components and wording. Only the input model differs.

## 4. Visual language

### 4.1 Colour (dark first)

| Token | Value | Use |
| --- | --- | --- |
| --bg | #0A0A0D | App background |
| --surface-1 | #121217 | Cards, blocks |
| --surface-2 | #1A1A21 | Sheets, inspector, dock |
| --surface-3 | #23232C | Inputs, pressed states |
| --line | rgba(255,255,255,.07) | Hairlines |
| --text | #F5F5F7 | Primary text |
| --text-2 | #9A9AA6 | Secondary text |
| --text-3 | #62626C | Hints, disabled |
| --action | #F5F5F7 on #0A0A0D text | Primary button (white pill, CRED style) |

**Block identity colours.** Each is used for the block’s icon chip, glow, flow line and chart line, and nowhere else.

| Block | Colour | Hex |
| --- | --- | --- |
| Income | Mint | #5CF2C0 |
| Savings | Sky | #5BB8FF |
| Investment | Violet | #A78BFA |
| Spend | Coral | #FF7A8A |
| Debt | Amber | #FFB547 |
| Wallet | Pearl, with a mint glow | #F5F5F7 |

Net worth is drawn in white so it stands apart from the block colours. A light theme is supported through the same tokens: --bg #F4F4F1, --surface-1 #FFFFFF, --text #111114, with the block colours darkened about 15% to keep contrast.

### 4.2 Typography

Manrope for all UI text and numerals (system font fallback), with tabular figures so amounts never jitter as they change.

| Style | Size / line | Weight | Use |
| --- | --- | --- | --- |
| Hero | 48 / 52 | 600 | Net worth, wallet balance |
| Title | 24 / 30 | 600 | Screen and sheet titles |
| Section | 16 / 22 | 600 | Group headings |
| Body | 14 / 20 | 500 | Default text |
| Caption | 12 / 16 | 500 | Hints, secondary info |
| Micro | 11 / 14 | 600 | Uppercase labels, +0.06em tracking |

Numbers use Indian grouping. In tight spaces use short form: ₹1.2L, ₹3.4Cr. Hero values show the full figure.

### 4.3 Shape, depth and spacing

- **Spacing:** 4pt grid (4, 8, 12, 16, 24, 32, 48)
- **Radii:** 12 inputs, 20 cards and blocks, 28 sheets, full pills for buttons and chips
- **Depth:** a 1px top highlight (rgba(255,255,255,.06)), a soft shadow (0 8px 24px rgba(0,0,0,.45)), and a faint radial glow of the block colour in one corner. Avoid hard borders.
- **Glass:** the dock and the Assets container use a 20px backdrop blur at 60% surface opacity
- **Icons:** 24px rounded line icons, 1.75 stroke, one custom glyph per block type (replacing emoji)

### 4.4 Motion

| Interaction | Duration | Easing | Detail |
| --- | --- | --- | --- |
| Pick up block | 120 ms | ease-out | Scale 1.04, deeper shadow, light haptic |
| Drop block | 220 ms | spring | Settles and snaps to an 8px grid |
| Number change | 400 ms | ease-out | Digits roll to the new value |
| Sheet open | 260 ms | cubic-bezier(.2,.8,.2,1) | Slides up and rests at a detent |
| Flow lines | 2 s loop | linear | Dots travel along the path, speed in proportion to the amount |
| Chart draw-in | 600 ms | ease-out | On load and when a scenario changes |
| Pin drag | live | none | Chart recomputes with every frame |

With “reduce motion” on, flow dots, number roll and draw-in are replaced by instant updates.

## 5. Information architecture

Four areas, shown as a bottom tab bar in the app and a left rail on web.

| Area | Contents |
| --- | --- |
| **Home** | Net worth hero, horizon chips, this month’s snapshot, one insight |
| **Flow** | The canvas, dock and block inspector |
| **Plan** | Timeline, big-payment pins, impact card, scenario comparison |
| **You** | Theme, number format, export and import, app lock, reset |

## 6. Screens

### 6.1 Home

The answer to “where am I heading?” in one glance.

```
  NET WORTH IN 5 YEARS
  ₹48.2L              ▲ ₹31.4L from today
  [ sparkline, mint glow ]     1Y  3Y [5Y] 10Y 20Y

  ┌ Left over ┐ ┌ Debt-free ┐ ┌ Savings rate ┐
  │ ₹23,500   │ │ Mar 2029  │ │ 29%          │
  └───────────┘ └───────────┘ └──────────────┘

  Paying ₹50,000 in month 12 saves ₹18,400 interest.
  [ Plan a big payment → ]
```

- Horizon chips replace the 6 to 240 month slider
- Three supporting stats only. The full set lives in a “Details” drawer
- One insight card, generated from the user’s own data, and one primary action

### 6.2 Flow (canvas)

**Layout**

- *Desktop:* dock on the left (64px), canvas in the centre, inspector on the right (340px)
- *Tablet:* dock on the left, inspector slides over the canvas
- *Mobile and app:* full-bleed canvas, floating dock at the bottom with a + button that expands, inspector as a bottom sheet

**Canvas**

- Near-black background with a dot grid at 4% opacity. Pan and pinch-zoom (Space + drag and scroll on web)
- **Wallet** is a glowing ring in the centre. It shows current cash, with an arc gauge of this month’s left-over against income
- **Blocks** are compact 140 × 72 cards: colour icon chip, name, amount in tabular numerals, and a small frequency tag. Selected blocks get a 1.5px colour ring and glow
- **Connectors** are curved Béziers. Thickness runs from 1 to 4px in proportion to the monthly amount, with dots flowing in the direction of money. Inactive links are dashed
- **Assets container** is a frosted rounded box labelled “Assets” with the combined value and a mini sparkline. Savings and Investment blocks dragged near it are pulled in magnetically, and dragged out they leave
- **Toolbar** (top right): undo, redo, auto-arrange, zoom to fit, and a list-view toggle

### 6.3 Block inspector

One layout for every block type.

1. **Header:** icon chip, editable name, a “···” menu (duplicate, delete)
2. **Amount:** a 40px numeral field with a quiet ₹ prefix, quick chips (−1k, +1k, +5k) and a caret in the block colour
3. **Frequency:** a segmented control (Monthly, Quarterly, 6 months, Yearly) instead of a dropdown
4. **More options** (collapsed): growth or interest rate, opening balance, income bonus, buffer
5. **Type-specific cards**
   - Savings: a toggle “Move spare cash here” with a one-line explanation
   - Debt: a “Big payments” list of pins and an “Add” button
6. **Live preview line:** “Adds ₹80,000 to your wallet every month.”
7. **Footer:** one primary Done pill

Delete never asks for confirmation. It removes the block and shows an Undo toast for 4 seconds.

### 6.4 Plan (timeline)

The redesigned chart and the home of big-payment planning.

- A large chart with horizon chips. **Net worth**, **Assets** (savings plus investments) and **Debt** are on by default. Wallet cash and the individual savings and investment lines are toggles
- **Scrubber:** press and drag along the chart. A tooltip card shows that month’s net worth, savings, investments, debt and wallet cash
- **Pins:** big payments sit on a rail under the chart. Drag a pin to change its month, tap to edit its amount, long-press an empty spot on the rail to add one
- **Impact card** updates live while a pin moves: interest saved, new debt-free date, lowest wallet balance
- **Ghost line:** while editing a pin, the “before” projection stays as a faint dashed line for comparison
- **Warnings:** a coral band on the timeline marks months where the wallet is negative, with the text “Wallet runs dry in month 14”

### 6.5 First run

Three questions, then the canvas builds itself with animation.

1. “What do you earn each month?”
2. “What goes out?” (rent, an EMI, a SIP, each optional)
3. “Here is your future.” The user lands on Home

A “Use sample data” link skips setup. An empty canvas shows a single prompt, “Add your first income”, and nothing else.

### 6.6 You

Theme (Dark, Light, System), number format (₹1,00,000 or ₹1L), export and import as JSON, app lock (biometric on the app), reset all data.

## 7. Component specifications

| Component | Spec |
| --- | --- |
| Primary button | White pill, 48px tall, 600 weight. Press: scale 0.97 and a light haptic |
| Secondary button | surface-3 pill, text colour |
| Segmented control | surface-3 track, thumb slides in 200 ms |
| Amount input | 40px tabular numerals, ₹ in text-3, inline ± chips |
| Toggle | 44 × 26, block colour when on |
| Chip | 32px tall, horizontally scrollable group |
| Tooltip | surface-2, 12px radius, soft shadow |
| Toast | Bottom centre, with an Undo action, 4 s |
| Bottom sheet | 28px top radius, grabber, detents at peek (120), half and full |
| Block card | 140 × 72, 20px radius, colour glow in one corner |

## 8. Responsive behaviour and platform differences

| Breakpoint | Layout |
| --- | --- |
| 1200px and up | Left dock, canvas, right inspector. Plan is full width |
| 768 to 1199px | Left dock, inspector overlays from the right |
| Under 768px (mobile web and app) | Bottom tab bar, full-bleed canvas, floating bottom dock, inspector as a bottom sheet |

**Web:** hover states, right-click context menu, drag from the dock, keyboard shortcuts (N new block, Delete remove, Ctrl/Cmd + Z undo, Space pan, + and − zoom).

**App:** haptics on pick up, drop and primary actions, long-press for the block menu, pinch zoom, swipeable sheets, safe-area aware layout, biometric lock, an optional net-worth widget and local reminders for planned payments.

## 9. UX patterns and microcopy

- **Undo over confirm.** A 50-step undo and redo history, and no confirmation dialogs
- **Smart defaults.** New blocks arrive with sensible values and the inspector open on the amount
- **Live feedback.** Every edit updates the numbers and chart right away, with an unobtrusive “Saved” indicator
- **Plain language.** Sentence case, no jargon, verbs first

| Instead of | Say |
| --- | --- |
| Cash pool | Wallet |
| Amount you receive | You earn |
| Repeats every 3 months | Quarterly |
| Sweep spare cash | Move spare cash here |
| Error: invalid value | Enter an amount above ₹0 |

## 10. Accessibility

- Text contrast of at least 4.5:1 (3:1 for large text and icons)
- Colour is never the only signal: chart lines also differ by dash style, and blocks carry icons and labels
- 44px minimum touch targets. A 2px mint focus ring for keyboard users
- **List view** is a full alternative to the canvas, where every block can be read, edited and reordered with the keyboard or a screen reader
- Respects reduce-motion, dynamic type and the system theme

## 11. Implementation notes

- Keep the single-file architecture. Move all colours to CSS custom properties from the token tables above, with dark as the default and light via prefers-color-scheme and the theme setting
- Fonts from Google Fonts with a system fallback. Icons as an inline SVG sprite
- Connectors as SVG cubic paths, animated with stroke-dashoffset in CSS so no per-frame JavaScript is needed
- Pins use pointer events on the timeline rail. Recompute the simulation inside requestAnimationFrame. At 240 months and about 20 blocks it is far below a frame budget
- Undo and redo as a stack of node snapshots
- PWA: web app manifest, service worker for offline, 192 and 512 icons, theme-color #0A0A0D

## 12. Phasing

| Phase | Scope |
| --- | --- |
| 1. Visual refresh | Tokens, typography, icons, dock, block cards, curved connectors, Home hero number |
| 2. UX | New inspector, segmented controls, undo and redo, Home tab, first-run flow |
| 3. Planning | Scrubber, draggable pins, impact card, ghost line, scenario comparison |
| 4. App | PWA install and offline, haptics, gestures, biometric lock, widget |

## 13. Success metrics

- Time to first projection under 2 minutes for a new user
- At least 80% of users complete an edit without help
- At least half of users with debt try a big payment
- Weekly return rate and a System Usability Scale score above 80

## 14. Open questions

- Should the light theme be a co-equal theme or secondary to dark?
- Should the Wallet stay fixed in the centre of the canvas?
- Native app or installed PWA for the first mobile release?
- Always short-form amounts (₹1.2L), or full figures wherever space allows?
