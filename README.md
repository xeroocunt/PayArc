# PayArc — Institutional Subscription Manager on the Arc Network

![Built on Arc](https://img.shields.io/badge/Built%20on-Arc%20Network-2563EB?style=flat-square)
![USDC Native](https://img.shields.io/badge/Currency-USDC-10B981?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square)

**PayArc** is a premium, Web3-native subscription management dashboard designed for the [Arc Network](https://www.circle.com/arc) — Circle's high-performance stablecoin settlement layer. It enables institutions and DAOs to authorize, track, pause, and revoke recurring USDC payments via smart contracts.

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔐 **Smart Contract Controls** | Authorize, pause, resume, and revoke subscriptions directly from the UI |
| 📊 **Advanced Analytics** | 12-Month Treasury Projection, Category Donut Chart, Month-over-Month Trend Bar Chart |
| 💰 **Budget Alerts** | Set a monthly USDC spending limit with a color-coded progress bar (green → yellow → red) |
| 📱 **Mobile Optimized** | Fully responsive with a native-style bottom navigation bar on mobile |
| 💾 **Persistent Data** | Subscriptions and budget limits saved to LocalStorage |
| 📥 **CSV Export** | One-click export of transaction history for accounting and tax purposes |
| 🌙 **Dark Mode** | Toggle between light and dark themes |
| 🔗 **Wallet Detection** | Automatically detects MetaMask / Arc wallet and updates button state |
| 🎬 **Scroll Animations** | Landing page feature cards fade in on scroll |

## 🏗️ Arc Network Infrastructure

PayArc is built around real Arc blockchain primitives:

- **Circle CCTP Bridge Node** — Cross-Chain Transfer Protocol node hosting payments
- **StableFX Trading Engine** — On-chain foreign exchange subscription management
- **Malachite Validator Hosting** — Consensus engine validator fee automation

## 🚀 Getting Started

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/PayArc.git
cd PayArc

# Serve locally (Python)
python -m http.server 8002

# Or use any static file server
npx serve .
```

Then open `http://localhost:8002/landing.html` in your browser.

## 📁 Project Structure

```
PayArc/
├── landing.html     # Marketing landing page with Arc infrastructure showcase
├── index.html       # Main SPA (auth + dashboard)
├── styles.css       # Complete design system (light/dark, responsive, animations)
├── app.js           # Application logic (charts, persistence, wallet detection)
├── PayArc.sol       # Solidity smart contract for Arc Network deployment
└── README.md
```

## 🔧 Smart Contract (`PayArc.sol`)

The Solidity contract implements:
- `authorizeSubscription()` — Lock in a monthly USDC allowance
- `processPayment()` — Vendor pulls funds with strict 30-day cooldown
- `pauseSubscription()` / `resumeSubscription()` — Temporarily halt payments without losing history
- `revokeSubscription()` — Permanently set allowance to 0

Ready to compile and deploy on the Arc testnet.

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML / CSS / JavaScript
- **Charts**: Chart.js (via CDN)
- **Typography**: Inter (Google Fonts)
- **Smart Contract**: Solidity ^0.8.19
- **Target Chain**: Arc Network (Circle)

## 📄 License

MIT License — feel free to fork and build on top of this.

---

*Built with ❤️ for the Arc Network ecosystem.*
