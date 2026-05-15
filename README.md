# 📈 Ramdas Traders – AI Stock Advisor

A full-stack AI-powered Indian stock market advisor with NSE data, technical analysis, buy/sell signals, portfolio tracking, and admin dashboard.

---

## 🏗️ Architecture

```
NSE Data (yfinance) → FastAPI Backend → MongoDB Atlas → REST APIs
                                                      ↓
                                     React Web + React Native App
```

---

## 🚀 Quick Start

### 1. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Copy and configure .env
cp .env.example .env
# Edit .env with your MongoDB URL and secret key

# (optional) populate the stocks collection with the full NSE list
python import_stocks.py
# or hit the admin endpoint once the server is running:
# curl -X POST http://localhost:8000/admin/import-stocks -H "Authorization: Bearer <token>"

# Run the server
uvicorn main:app --reload --port 8000
```

Backend will be available at: `http://localhost:8000`
API docs: `http://localhost:8000/docs`

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env: VITE_API_URL=http://localhost:8000

npm run dev
```

Web app will be at: `http://localhost:3000`

### 3. Mobile App Setup

```bash
cd mobile
npm install

# Update API_URL in src/services/api.js to your backend URL

# Start Expo
npx expo start

# Build APK
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

---

## 🔐 Authentication

- **First registered user** automatically becomes **Admin**
- JWT tokens expire in 24 hours
- Role-based access: `user` | `admin`
- Secure token storage in mobile (Expo SecureStore)

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register new user |
| POST | `/login` | Login and get JWT |
| GET | `/me` | Get current user |

### Stocks

> **💡 Tip:** the backend now automatically imports the complete NSE
> equity list on startup if the database is empty.  You can also manually
> refresh the list with the `/admin/import-stocks` endpoint (admin only).

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/stocks` | Get all tracked stocks |
| GET | `/stocks/overview` | Market overview & stats |
| GET | `/stock/{symbol}` | Get stock details |
| GET | `/signal/{symbol}` | Get AI signal |
| GET | `/history/{symbol}` | Price history for charts |
| GET | `/search/stocks?q=` | Search stocks |
| POST | `/refresh/{symbol}` | Force refresh (auth required) |

### Portfolio
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/portfolio/add` | Add stock to portfolio |
| GET | `/portfolio` | Get portfolio with P&L |
| DELETE | `/portfolio/{symbol}` | Remove stock |
| PUT | `/portfolio/{symbol}` | Update entry |

### Admin (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/users` | List all users |
| DELETE | `/admin/users/{id}` | Delete user |
| POST | `/admin/update-stocks` | Force update all stocks |
| POST | `/admin/import-stocks` | Download and store full NSE symbol list |
| GET | `/admin/stocks/signals` | All signal summary |
| GET | `/admin/logs` | System logs |
| GET | `/admin/stats` | System statistics |

---

## 🧠 AI Signal Logic

### Indicators Calculated
- RSI (14-period)
- MACD (12/26/9)
- Moving Averages (50-day, 200-day)
- Bollinger Bands (20-period, 2 std dev)
- Volume Breakout Detection

### Signal Rules
```python
BUY:  RSI < 30 AND Price > MA50  → High confidence opportunity
SELL: RSI > 70 AND Price < MA50  → High confidence exit
HOLD: Otherwise                  → Monitor

# Additional scoring:
+30  RSI < 30 (oversold)
+20  Price > MA50 (bullish trend)
+15  Price > MA200 (long-term bullish)
+15  MACD > Signal line (bullish crossover)
+10  Price near lower Bollinger Band
+10  Volume breakout detected

# Negative scoring for bearish conditions
```

### Response Format
```json
{
  "stock": "RELIANCE",
  "signal": "BUY",
  "confidence": 80,
  "stop_loss": 2450.50,
  "target": 2750.00,
  "rsi": 28.5,
  "reasons": [
    "RSI oversold (bullish)",
    "Price above MA50 (bullish)",
    "MACD bullish crossover"
  ]
}
```

---

## 📊 Tracked NSE Stocks

The system auto-tracks 30 major NSE stocks including:
RELIANCE, TCS, HDFCBANK, INFY, HINDUNILVR, ICICIBANK, KOTAKBANK, SBIN, BHARTIARTL, ITC, AXISBANK, LT, ASIANPAINT, MARUTI, BAJFINANCE, TITAN, SUNPHARMA, WIPRO, and more.

---

## ⏱️ Background Scheduler

- Updates all stocks every **5 minutes** automatically
- Smart scheduling: **Only updates during NSE market hours** (9:15 AM - 3:30 PM IST, Mon-Fri)
- Logs all operations in the admin panel

---

## 🎨 UI Design

- **Theme**: Dark mode by default (`#0f172a` background)
- **Cards**: `#1e293b`
- **BUY**: Green `#22c55e`
- **SELL**: Red `#ef4444`  
- **HOLD**: Amber `#f59e0b`
- **Accent**: Blue `#3b82f6`
- **Fonts**: Space Grotesk + JetBrains Mono

---

## 🚢 Deployment

### Backend → Render.com (Free)

1. Push backend to GitHub
2. Create new Web Service on Render
3. Set environment variables:
   - `MONGODB_URL` → Your MongoDB Atlas connection string
   - `SECRET_KEY` → Random 64-char string
   - `DB_NAME` → `ramdas_traders`
4. Deploy!

### Frontend → Vercel (Free)

1. Push frontend to GitHub
2. Import project on Vercel
3. Set `VITE_API_URL` to your Render backend URL
4. Deploy!

### Mobile APK → Expo EAS

```bash
cd mobile
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Update API URL in src/services/api.js

# Build APK (free tier available)
eas build -p android --profile preview

# Download APK from Expo dashboard
```

---

## 🗄️ MongoDB Atlas Setup

1. Create free account at [mongodb.com/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free M0 cluster
3. Create database user with read/write access
4. Whitelist IP `0.0.0.0/0` (for Render deployment)
5. Copy connection string to `.env`

---

## 🔮 Future Enhancements

- [ ] LSTM price prediction model
- [ ] News sentiment analysis (NLP)
- [ ] Telegram bot alerts
- [ ] Subscription model (Razorpay)
- [ ] Backtesting engine
- [ ] NSE direct scraping (replace yfinance)
- [ ] Options chain analysis
- [ ] Mutual fund tracking

---

## ⚠️ Disclaimer

This application is for **educational purposes only**. The AI signals are based on technical analysis and should not be considered as financial advice. Always consult a SEBI-registered financial advisor before making investment decisions.

---

## 📁 Project Structure

```
ramdas-traders/
├── backend/
│   ├── main.py          # FastAPI app entry point
│   ├── database.py      # MongoDB connection
│   ├── auth.py          # JWT authentication
│   ├── ai_engine.py     # Technical analysis & signals
│   ├── stocks.py        # Stock API endpoints
│   ├── portfolio.py     # Portfolio management
│   ├── admin.py         # Admin endpoints
│   ├── scheduler.py     # Background update scheduler
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/  # Reusable UI components
│   │   ├── context/     # React context (Auth)
│   │   ├── pages/       # Dashboard, Portfolio, Admin, Stock
│   │   └── services/    # Axios API layer
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
└── mobile/
    ├── App.js           # Navigation setup
    ├── src/
    │   ├── screens/     # All app screens
    │   ├── context/     # Auth context
    │   ├── services/    # API layer
    │   └── theme.js     # Design tokens
    ├── app.json         # Expo config
    └── eas.json         # EAS Build config
```
