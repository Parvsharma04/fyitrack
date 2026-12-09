# FyiTrack v3: Master Build Prompt

A complete, copy-paste prompt that rebuilds the UI so it looks premium, feels instant and explains itself.

**How to use it**

1. Start a new chat with Claude (or open Claude Code).
2. Attach your current `money-flow.html`. It holds the working simulation and data model.
3. Paste everything between BEGIN PROMPT and END PROMPT below.
4. Polish afterwards with the short follow-up prompts at the end of this doc.

**Decisions made for you, and why**

- **The freeform canvas is replaced by an auto-laid-out Flow Map.** Dragging blocks around is fiddly on a phone, easy to leave messy, and slow when building a first model. The map keeps the same idea (income, wallet, then spends, debt and assets) but arranges itself, so a first projection takes under a minute.
- **Two tabs, not four.** Flow (build) and Future (see and plan). A live net-worth hero stays visible on both, so every edit shows its effect at once.
- **No forms.** Tap a row, edit one big number in a sheet, done.
- **Templates and real dates** (Mar 2029, not month 27) make it feel personal from the first second.
- **Assets = Savings + Investments** stay one group, now one card.
- **If goals conflict, the order is:** correct numbers, speed, clarity, beauty, extras.

---

**BEGIN PROMPT**

---

## ROLE AND GOAL

You are a principal product designer and senior front-end engineer who has shipped award-winning fintech apps. Rebuild the attached FyiTrack app as ONE self-contained HTML file with a CRED-level finish: rich dark surfaces, huge confident numbers, tactile motion, zero clutter. A new user must understand the screen in 10 seconds and see their own 5-year projection within 60 seconds. Make every decision yourself and do not ask questions. Note your assumptions in at most 3 lines at the end.

## 1. HARD RULES (verify each before finishing)

1. One file. Vanilla JS and CSS, no framework, no build step, under 90 KB.
2. External resources: Google Fonts only (Manrope 500/600/700, display=swap) with a full system-font fallback. No remote scripts, images or APIs. The app must work if the font fails.
3. Mobile-first and perfect at 320, 390, 768, 1024 and 1440 px. Use viewport-fit=cover and env(safe-area-inset-\*).
4. Every tap, drag and keystroke responds within 100 ms. Drags and sheet gestures run at 60 fps. Nothing shifts layout while the user is acting.
5. Never lose or corrupt data. Autosave, migrate old data, never throw on bad input.
6. The simulation must match section 6 exactly. Ship `window.__selfTest()` that runs the section 11 tests and returns an array of {name, pass}.
7. Colours come only from CSS custom properties on :root. Dark is the default. Light follows prefers-color-scheme, with a Settings override.

## 2. CONCEPT: THE FLOW MAP (replaces the freeform canvas)

Money moves left to right (desktop) or top to bottom (mobile) through fixed, auto-arranged zones:

```
 INCOME  ──▶  WALLET  ──▶  SPENDS
                      ──▶  DEBT
                      ──▶  ASSETS  (Savings + Investments)
```

- Zones never overlap and never need positioning by the user.
- Links are curved SVG paths on desktop and short vertical connectors on mobile. Thickness (1.5 to 4 px) follows each zone’s share of monthly money. Dots flow along links using a CSS stroke-dashoffset animation only, and stop under reduced motion.
- Items in a zone are **rows**. Rows reorder by drag (handle, or long-press on touch). The editor also has Move up and Move down buttons.
- Desktop (960 px and up): the Quick-add tray shows template chips that can be dragged onto a zone, which highlights as a drop target. Mobile: adding is tap-only.

## 3. SCREENS AND LAYOUT

### 3.1 Persistent hero (top of both tabs)

- Label “In 5 years” (follows the horizon). Value: projected net worth, 44 px mobile and 56 px desktop, weight 700, tabular figures, counts up in 400 ms.
- Delta chip: ▲ ₹31.4L vs today (mint) or ▼ (coral).
- Horizon control: 1Y · 3Y · 5Y · 10Y · 20Y, default 5Y.
- A 40 px net-worth sparkline below.
- On scroll it collapses to a 56 px sticky bar (value and horizon). A gear icon opens Settings.

### 3.2 Tab: Flow

Two tabs sit in a bottom bar on mobile and a top segmented control on desktop: **Flow** and **Future**.

Mobile order, top to bottom:

1. **Income card:** header (label, monthly total, + button), rows. If empty, one dashed row “Add your first income”.
2. Connector.
3. **Wallet card**, the only element with a glow (radial mint gradient in the top-left corner). It shows:
   - Cash in wallet today (tap to edit, 32 px)
   - Left over each month after everything, in mint, or coral if negative
   - A buffer stepper: “Buffer for miscellaneous spends ₹5,000” with − and + (step 500)
   - One line saying where spare cash goes, for example “Spare cash moves to Emergency fund”, or “Spare cash stays in wallet”
4. Connector that splits into three.
5. **Spends card**, **Debt card** and **Assets card**. The Assets card has a blue-tinted border and two sub-labels, Savings and Investments. Each card header shows its monthly total.

Desktop (960 px and up): three columns of equal height. Income on the left, Wallet in the centre, and Spends, Debt and Assets stacked on the right, with SVG links drawn between them. Recompute links with ResizeObserver inside requestAnimationFrame.

**Row spec (64 px tall):**

- 40 px icon chip tinted with the type colour
- Name (15 px, 600) over a caption (12 px, secondary): “Monthly”, “Every 3 months · +₹30,000 bonus”, “EMI ₹10,000 · ₹3L left”
- Right-aligned amount (16 px, 600, tabular)
- Tap opens the editor. On touch, swipe left reveals Delete. A drag handle appears on hover (desktop) or after long-press (touch)

### 3.3 Quick-add sheet

The + on a card opens a sheet of template chips for that zone. Tapping one adds the item with realistic defaults and immediately opens its editor with the amount focused.

| Zone | Templates |
| --- | --- |
| Income | Salary, Freelance, Rent received, Bonus |
| Spends | Rent, Groceries, Utilities, Subscriptions, Insurance, Travel, Custom |
| Debt | Home loan, Car loan, Personal loan, Credit card, Education loan |
| Savings | Emergency fund, FD, RD, Gold |
| Investments | SIP (equity), SIP (index fund), PPF, NPS, Stocks |

### 3.4 Editor sheet (one pattern for every item)

A bottom sheet on mobile, a right drawer on desktop, with a drag handle and detents (half, full) on mobile. No modals, no multi-field forms.

1. Header: icon chip, editable name, a menu (Duplicate, Move up, Move down, Delete). Delete removes at once and shows an Undo toast for 5 seconds. Never show a confirm dialog.
2. **Hero amount field:** 44 px numerals, quiet ₹ prefix, numeric keyboard (inputmode=decimal). Quick chips beside it: −1k +1k +5k below ₹1L, and −10k +10k +50k above.
3. **Frequency:** segmented control (Monthly · Quarterly · 6 months · Yearly). Hidden for Savings and Assets balances.
4. **Live sentence** under the amount, for example “Adds ₹80,000 to your wallet every month.”
5. **More options** (collapsed): rate, opening balance, income bonus and its frequency, and per-type fields below.
6. Per type:
   - **Savings:** worth today, growth % per year, fixed transfer from wallet (amount and frequency), toggle “Move spare cash here”
   - **Investment:** amount, frequency, already invested, return % per year
   - **Debt:** still owe, interest % per year, EMI amount and frequency, and **Big payments**: rows of (month stepper showing the real date, amount) with “Add big payment”. If EMI is below the monthly interest, show an amber note: “EMI doesn’t cover interest, so this debt will grow.”
7. Footer: one white Done pill.

### 3.5 Tab: Future

- **Insight line** at the top, auto-generated, one of: a coral warning if the wallet runs dry (“Your wallet runs dry in Aug 2027”); else, if there is debt, “A ₹50,000 payment in {date} would save about ₹X interest”; else “You keep ₹X of every ₹100 you earn.”
- **Chart** (260 px tall on mobile): Net worth (white, 3 px), Assets (sky), Debt (amber) on by default. Toggle chips add Savings, Investments (violet) and Wallet cash (grey). Colour is never the only cue, so also vary the dash style per line. The y axis is hidden, with min and max labels only. Months use real dates.
- **Scrubber:** press and drag across the chart. A vertical line and a tooltip card show the date and every visible series, with Net worth first.
- **Danger band:** months where the wallet is below zero are shaded coral at 12% opacity.
- **Big-payment pins** on a 44 px rail under the chart: amber circles labelled with the amount. Drag horizontally to move the month (snap to months, a light vibrate on each year boundary), tap to edit the amount in a small popover. The button “Plan a big payment” adds a pin 12 months out on the chosen debt (if several, ask with chips).
- **Impact card**, live while a pin moves: Interest saved, Debt-free date (and how many months earlier), Wallet low point. While dragging, draw the unchanged projection as a faint dashed ghost line.
- **Three KPI cards:** Left over per month, Debt-free date, Total interest. A “Details” link opens a drawer with the rest (monthly in and out, savings, investments, debt at horizon).

### 3.6 First run

If there is no saved data, show a full-screen welcome: “Where does your money go?” with four large cards: **Salaried**, **Salaried + home loan**, **Freelancer**, **Start blank**, and a small “Try sample data” link. Choosing one fills the map instantly with realistic numbers and shows three one-time coach marks: “Tap any row to edit”, “Watch your future change here” (pointing at the hero), “Plan a big payment” (pointing at the Future tab). Never show them again.

### 3.7 Settings (sheet)

Theme (System, Dark, Light), amount format (Short ₹1.2L, Full ₹1,20,000), default horizon, **Copy my data** (to clipboard) and **Paste to import** (textarea), and **Reset everything** (with an Undo toast). Downloads can be blocked where the page is hosted, so use copy and paste.

## 4. VISUAL SYSTEM

**Dark tokens (default)**

| Token | Value |
| --- | --- |
| --bg | #0A0A0D |
| --s1 (cards) | #121217 |
| --s2 (sheets, tab bar) | #1A1A21 |
| --s3 (inputs, pressed) | #23232C |
| --line | rgba(255,255,255,.07) |
| --tx / --tx2 / --tx3 | #F5F5F7 / #9A9AA6 / #62626C |
| --action | #F5F5F7 (text #0A0A0D) |

**Light tokens:** --bg #F4F4F1, --s1 #FFFFFF, --s2 #FFFFFF, --s3 #ECECE8, --tx #111114, --tx2 #55555F, --tx3 #8A8A94, --action #111114 (text #FFFFFF), --line rgba(0,0,0,.08).

**Type colours (dark / light):** Income mint #5CF2C0 / #0E9F78, Savings sky #5BB8FF / #1F7ACF, Investment violet #A78BFA / #6D4FD6, Spend coral #FF7A8A / #D6364C, Debt amber #FFB547 / #C77A00. Net worth is white (light theme: near-black). Colour appears only as a block identity or a warning, never as decoration.

**Type:** Manrope with font-variant-numeric: tabular-nums on every number. Scale: Hero 44/48 (700), Title 22/28 (700), Section 15/20 (600), Body 14/20 (500), Caption 12/16 (500), Micro 11/14 (700, uppercase, +0.06em). Never below 12 px, except Micro.

**Shape:** 4 px spacing grid (4, 8, 12, 16, 24, 32). Radii: 12 inputs, 20 cards, 28 sheets, pills for buttons and chips. Screen padding 16 px mobile, 24 px desktop (max content width 1120 px).

**Depth:** a 1 px inner top highlight (rgba(255,255,255,.06)) and a soft shadow (0 8px 24px rgba(0,0,0,.45)) on cards. The Wallet card gets a radial gradient glow in its corner. The tab bar and sheets use backdrop-filter blur(20px) over 70% surface. No hard borders, no heavy shadows.

**Icons:** hand-drawn inline SVG, 24 px, 1.75 stroke, round caps, currentColor. One glyph each for Income, Wallet, Spend, Savings, Investment, Debt, plus plus, close, gear, chevron, drag handle, trash, undo. No emoji, no icon fonts.

**Money format:** Indian grouping. Short form: ≥ ₹1Cr → ₹1.2Cr, ≥ ₹1L → ₹1.2L, otherwise full (₹85,000). Hero and compact spots use the chosen format. Editors always show full digits. Negative: −₹5,000 in coral. Dates: Mon YYYY, where month 1 is next month.

## 5. MOTION AND FEEL

| Interaction | Spec |
| --- | --- |
| Press any button or row | scale .97, 90 ms, plus navigator.vibrate(8) if available |
| Add item | row slides in with a 220 ms spring, height animates |
| Pick up (drag) | scale 1.03 with deeper shadow, others make room |
| Drop | 220 ms spring settle |
| Numbers | count up or down in 400 ms ease-out (not for every keystroke) |
| Sheet | 260 ms cubic-bezier(.2,.8,.2,1), draggable, rubber-band at the edges |
| Chart | lines draw in over 600 ms on first view only, then update instantly while scrubbing or dragging pins |
| Tab switch | 160 ms cross-fade |

Animate only transform and opacity. Wrap all of it in a prefers-reduced-motion block that removes the movement but keeps the state changes.

## 6. SIMULATION SPEC (preserve exactly)

State: wallet {balance, buffer}; items of type income, spend, asset (Savings), invest, debt. Run month m = 1 to horizon (up to 240). Monthly rate r = annual % / 12 / 100. An item is **due** in month m when m is divisible by its `every` (default 1). Start with cash = wallet.balance. Each month, in this order:

1. **Income:** if due, cash += amount. If bonus > 0 and m is divisible by bevery (default 3), cash += bonus.
2. **Spends:** if due, cash −= amount.
3. **Savings:** balance \*= 1 + r.
4. **Investments:** corpus \*= 1 + r, then if due, corpus += amount and cash −= amount.
5. **Debt:** interest = balance × r, balance += interest, and add it to the item’s interest-paid total. If due, pay = min(EMI, balance), balance −= pay, cash −= pay. Then every big payment with month == m: pay = min(amount, balance), balance −= pay, then **draw(pay)**.
6. **Buffer:** cash −= wallet.buffer.
7. If cash < 0 and no dry month is recorded yet, record month m as the first dry month.
8. **Fixed transfers:** for each Savings item with amount > 0 that is due: move = min(amount, max(cash, 0)), savings += move, cash −= move.
9. **Sweep:** if any Savings item has sweep on and cash > 0, split cash equally across those items and set cash = 0.
10. Record series for this month: net worth = cash + savings + investments − debt, plus each part.

**draw(x):** take from cash while it is positive. If more is needed, take proportionally from Savings balances (never Investments). Any remainder makes cash negative.

Also return: first debt-free month (total debt ≤ 0.5), total interest paid, the dry month, and the lowest wallet value. Month 0 is today’s state. **Impact of a pin** is computed by running the simulation twice (with and without it) and differencing interest paid and debt-free month. The ghost line is the run without it.

## 7. DATA MODEL AND MIGRATION

Storage key `mf3`, wrapped in try/catch with a debounced write (300 ms) and a flush on visibilitychange and pagehide. Shape:

`{ v: 4, wallet: {balance, buffer}, items: [{id, type, name, amount, every, bonus, bevery, balance, rate, sweep, extra: [{m, amt}]}], ui: {tab, horizon, theme, fmt, series: [...], seen: {welcome, coach}} }`

Item order in the array is display order.

**Migration:** if `mf3` is missing but `mf2` exists, read `{nodes: [...]}`. The node of type hub becomes `wallet` using its balance and buffer. All other nodes keep their type and fields (types are income, spend, asset, invest, debt), sorted by their old y then x position, and x, y are dropped. Skip `seen.welcome` for migrated users. Validate every number: non-finite becomes 0, `every` is clamped to 1 to 12, rates to −50 to 100, amounts to ≥ 0.

## 8. PERFORMANCE RULES

- Keep one state object. Every change schedules **one** requestAnimationFrame that runs the simulation and updates the DOM. Never run it per input event more than once per frame.
- Update text nodes and attributes in place. Do not rebuild lists with innerHTML on each change. Use small keyed row elements.
- Update chart paths by setting the `d` attribute of existing elements. Build paths with one string join.
- Use `contain: layout paint` on cards, `touch-action: pan-y` on rows and `touch-action: none` on drag handles and pins, and passive scroll listeners.
- Compute link geometry only on layout changes, never during scrolling.
- No setInterval. No timers for animation. No layout reads inside drag loops (cache rects at drag start).
- Budgets: first paint under 200 ms, input to visual response under 100 ms, a 240-month simulation under 5 ms, file under 90 KB.

## 9. ACCESSIBILITY AND EDGE CASES

- WCAG AA contrast in both themes. 44 px minimum targets. A visible 2 px focus ring (--tx) on everything focusable.
- Roles: tablist for tabs, dialog with aria-modal for sheets (trap focus, close on Escape, return focus), aria-live=polite on the hero value, `aria-label` on every icon button. The chart has a text summary for screen readers.
- Drag always has a keyboard or button alternative (Move up and Move down).
- Edge cases to handle: zero income, empty zones, a debt that is already paid off (row shows “Paid off in {date}”), pins beyond the chosen horizon (shown dimmed and clamped to the end), very large numbers, 40-character names (ellipsis), deleting a debt (also removes its pins, with Undo), NaN or blank inputs (treated as 0 without breaking), and a corrupt saved value (fall back to the sample data, never a blank screen).
- Undo: keep the last 30 snapshots of state. Delete, Reset and Import each show an Undo toast.

## 10. WORKFLOW (follow in order)

1. Read the attached file. List in 10 lines what you will keep (simulation, data model) and what you will replace.
2. Build the whole app in one pass, then reread your own code once.
3. Extract the simulation and run the section 11 tests. If you have a code tool, run them in Node. Otherwise trace them by hand. Fix any failure.
4. Run this review and fix what fails: all 7 hard rules; 320 px width has no horizontal scroll; every tap target ≥ 44 px; both themes readable; reduced motion works; nothing is emoji; no modal used for editing; Undo exists for every destructive action.
5. Do not add features that are not in this prompt. Do not remove anything that is.

## 11. ACCEPTANCE TESTS (numbers must match)

| # | Setup | Expected |
| --- | --- | --- |
| A | Wallet 0, buffer 5,000. Income 80,000 monthly. Spend 20,000 monthly. Savings 0 at 0% with sweep on. Run 12 months | Savings 660,000, wallet 0, net worth 660,000 |
| B | Income 50,000 monthly with bonus 30,000 every 3 months. Nothing else. 12 months | Wallet 720,000 |
| C | Debt 100,000 at 12%, EMI 10,000 monthly. Wallet 200,000, no income | Debt-free in month 11, interest paid 5,898.48 (±1) |
| D | Wallet 10,000. Savings 100,000 at 0%. Debt 100,000 at 0%, EMI 0, big payment 40,000 in month 5 | After month 5: wallet 0, savings 70,000, debt 60,000, net worth 10,000 |
| E | Wallet 25,000. Spend 10,000 monthly. Nothing else | First dry month is 3 |
| F | Income 10,000 monthly. SIP 10,000 monthly at 12%, corpus 0. 12 months | Investments 126,825 (±1), wallet 0 |
| G | Income 10,000 monthly. Spend 12,000 every 3 months. 12 months | Wallet 72,000 |
| H | Test C plus a big payment of 50,000 in month 1 | Debt-free in month 6, interest paid 2,081.36 (±1), interest saved 3,817 (±1), 5 months earlier |

## 12. OUTPUT FORMAT

Deliver exactly one file, `money-flow.html`, complete and runnable. If you can write extra files, also add `manifest.webmanifest` (name, short\_name, standalone, theme-color #0A0A0D, 192 and 512 icons) and `sw.js` (cache-first for the HTML and icons). Skip these if you cannot. After the file, write at most 5 lines: what changed, the results of the 8 tests, and your assumptions. No other commentary.

---

**END PROMPT**

---

## Follow-up prompts for polishing

Use these one at a time after the first build.

- **Premium feel:** “Audit every screen against the visual system. Fix spacing, type sizes, contrast and any element that looks generic. Make the Wallet card and the hero number feel more luxurious without adding new colours.”
- **Speed:** “Profile the app mentally for jank. Find any place that rebuilds the DOM, reads layout during a drag, or runs the simulation more than once per frame, and fix it. Report what you changed.”
- **Phone check:** “Walk through the app at 320 px and 390 px width with thumbs only. Fix any target under 44 px, anything hidden by the keyboard, and anything that needs two hands.”
- **First minute:** “Simulate a brand-new user choosing Salaried + home loan. List every moment of hesitation in the first 60 seconds and remove each one.”
- **PWA:** “Add manifest.webmanifest, sw.js and the Apple touch icon and meta tags so it installs and works offline. Include the icon generation as inline SVG converted to PNG instructions.”
- **Light theme:** “Review the light theme for contrast and warmth. Keep it as polished as dark.”
