# Money Flow 2.0

A tactile, dark-first personal finance mapper and net worth projector. Draw how your cash moves from income to wallet, spends, debt, savings, and investments, then see where your wealth compounds month by month for up to 20 years.

Everything is completely self-contained and private. All data is stored in your device's browser `localStorage` with zero trackers, zero cloud dependencies, and 100% offline functionality.

---

## ✨ What's New in Version 2.0

- **CRED-inspired Visual Architecture:** Dark-first aesthetic, Manrope typography, tabular financial numerals, refined glassmorphism, soft glow accents, and custom SVG line iconography.
- **4 Focused Spaces:**
  - **Home:** Hero Net Worth display, horizon chips (1Y, 3Y, 5Y, 10Y, 20Y), sparkline with glow, 3 supporting health indicators, expandable detailed breakdown, and dynamic AI-style smart insight cards.
  - **Flow:** Fluid drag-and-drop canvas with curved Bézier flow lines, cash flow velocity animation, frosted-glass Assets container, Wallet hub gauge, auto-arrange, pan/zoom, and an accessible **List View** mode.
  - **Plan:** Full-screen interactive timeline chart with series toggles, interactive month scrubber with hover tooltip, and **Draggable Prepayment Pins** on the timeline rail with real-time interest-saved calculations.
  - **You:** Offline privacy assurance, theme switcher (Dark/Light), number formatting (compact Indian `₹1.2L` / `₹3.4Cr` or full grouped `₹1,20,000`), flow animation controls, JSON backup export & restore, starter scenarios, and quick reset.
- **Full Progressive Web App (PWA):** Offline service worker (`sw.js`), Web App Manifest (`manifest.webmanifest`), and home screen installability on iOS and Android.
- **Tactile UX:** Haptic feedback on mobile devices, 50-step undo/redo history (`Ctrl+Z` / `Ctrl+Y`), and 4-second Undo toast notifications upon deleting blocks.

---

## 🚀 Quick Start

1. Open `Money Flow.html` directly in any modern web browser or mobile browser.
2. Follow the 3-step setup walkthrough or choose **Use Sample Data**.
3. In **Flow**, drag blocks from the dock onto the canvas or tap blocks to edit amounts in the inspector.
4. In **Plan**, scrub across the timeline and drag prepayment pins along the rail to test paying down loans early.
5. In **You**, export a JSON backup anytime to keep a local copy on your device.

---

## 🧠 Core Financial Model

All money routes through a central **Wallet** pool:

```
                  ┌──▶ Spends (Rent, bills, groceries)
                  ├──▶ Investments (SIPs, index funds, compounding corpus)
 Income ──▶ Wallet ──▶ Debt EMIs (Loans, cards + lump sum prepayments)
                  ├──▶ Monthly Buffer (Miscellaneous unplanned cash spends)
                  └──▶ Savings (Fixed recurring transfers or Auto-Sweep)
```

- **Wallet:** Your liquid cash pool. All income streams deposit here; all living expenses, EMIs, and SIP contributions deduct from here.
- **Monthly Buffer:** Set aside on the Wallet for miscellaneous unplanned expenses. Assumed spent and never sweeps.
- **Assets:** The combined value of your **Savings** and **Investments**. Grouped visually in a glass enclosure and counted toward net worth.
- **Net Worth:** `Wallet Cash + Total Savings + Total Investments − Remaining Debt`.

---

## 🧱 Block Types

| Block | Represents | Key Inputs |
|---|---|---|
| 👛 **Wallet** | Central liquid cash pool | Starting cash, monthly miscellaneous buffer |
| 💰 **Income** | Take-home pay, salary, freelancing, rental | Monthly take-home amount, frequency, optional extra incentive/bonus and bonus interval |
| 🧾 **Spend** | Fixed and living expenses | Amount, frequency (monthly, quarterly, 6 months, yearly) |
| 🏦 **Savings** | Low-risk liquid reserves (Emergency Fund, FDs, Gold) | Current value, growth rate (% p.a.), fixed recurring transfer, and **"Move spare cash here" (Auto-Sweep)** toggle |
| 📈 **Investment** | Compounding market assets (SIPs, Mutual Funds, Index Funds) | Recurring SIP amount, frequency, already invested corpus, expected return (% p.a.) |
| 💳 **Debt** | Amortizing loans and liabilities | Outstanding balance, annual interest rate (%), monthly EMI, list of big prepayments |

---

## ⚙️ Simulation Engine

For each month `m` from `1` to `M`:
1. **Income arrives:** regular income credited; bonuses credited if `m % bonusFrequency == 0`.
2. **Spends deducted:** regular expenses deducted from liquid wallet cash.
3. **Savings accrue interest:** balances compound monthly at `rate / 12`.
4. **Investments compound & contributions added:** existing corpus compounds at `rate / 12`, then regular SIP is added and deducted from wallet.
5. **Debt interest & repayments:** outstanding debt incurs interest at `rate / 12`. Regular EMI is deducted (capped at remaining balance). Any planned big prepayments for month `m` are drawn down from wallet first, then proportionately from savings.
6. **Monthly buffer deducted:** buffer deducted as miscellaneous expense. If wallet balance turns negative, the "runs dry" month is flagged.
7. **Fixed savings transfers:** scheduled transfers move from wallet into target savings accounts (capped at available positive wallet cash).
8. **Spare cash sweep:** if auto-sweep is enabled on one or more savings blocks, all remaining positive wallet cash is transferred into them.
9. **Snapshot recorded:** net worth, assets, investments, savings, cash, and debt are recorded for charting.

---

## 📱 PWA & Local Storage

- **100% Local Storage:** Saved under the browser `localStorage` key `mf2`. Data never leaves your device.
- **PWA Ready:** Includes `manifest.webmanifest` and `sw.js` for standalone display, offline caching, and add-to-homescreen prompt.
- **JSON Export / Import:** Under the **You** tab, export your data as a clean JSON backup file or restore from a previously saved file.

---

## 📂 Project Structure

```
├── Money Flow.html                  # Self-contained single-page application (HTML, CSS, JS)
├── Money Flow UI UX Design Document.md # Design system, tokens, and specifications
├── README.md                        # Documentation and architecture guide
├── manifest.webmanifest             # Web App Manifest for PWA installation
├── sw.js                            # Offline Service Worker cache
├── icon.svg                         # Vector icon for modern web & desktop
├── icon-192.png                     # Standard 192x192 PWA app icon
└── icon-512.png                     # High-resolution 512x512 PWA splash icon
```
