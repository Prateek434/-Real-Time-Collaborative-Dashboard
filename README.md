# 🚀 Real-Time Collaborative Data Visualization Dashboard

A full-stack, real-time collaborative platform for uploading datasets, building dashboards, and visualizing data — now with a **Python data processing microservice** for automated cleaning and statistical analysis.

---

## 📐 Architecture

```
Browser  (React + Vite · port 5173)
    │
    │  REST / WebSocket
    ▼
Node.js Server  (Express + Socket.io · port 5000)
    │
    │  POST /process  (multipart CSV)
    ▼
Python Flask API  (data_processor · port 8000)
    │
    │  cleaned rows + statistical summary
    ▼
Node.js stores dataset in PostgreSQL
    │
    ▼
React renders charts from cleaned data
```

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, TailwindCSS |
| Backend | Node.js, Express 4, Socket.io 4 |
| Database | PostgreSQL (via `pg`) |
| File Storage | AWS S3 / local uploads |
| **Python Layer** | **Flask 3, pandas 2, openpyxl** |
| Auth | JWT (httpOnly cookies) |

---

## 📁 Project Structure

```
project-root/
├── client/              # React + Vite frontend
│   ├── src/
│   └── package.json
│
├── server/              # Node.js Express backend
│   ├── routes/
│   │   └── datasets.js  ← calls Python before storing data
│   ├── socket.js
│   └── server.js
│
├── python/              # 🐍 Python data processing microservice
│   ├── api.py           ← Flask REST API (POST /process)
│   ├── data_processor.py← pandas cleaning + stats engine
│   ├── requirements.txt
│   └── processed_output/← cleaned CSVs saved here
│
├── sample_data.csv      # Sample dataset for testing
└── README.md
```

---

## ⚙️ Setup & Running

### Prerequisites

- Node.js 18+
- Python 3.9+
- PostgreSQL 14+

---

### 1 · Database

```bash
# Create the database
createdb collab_dashboard

# Apply schema
psql -U postgres -d collab_dashboard -f server/db/schema.sql
```

---

### 2 · Node.js Backend

```bash
cd server
cp .env.example .env      # fill in DB credentials, JWT secret, etc.
npm install
npm run dev               # http://localhost:5000
```

**Required environment variables** (`server/.env`):

```env
PORT=5000
DATABASE_URL=postgresql://postgres:password@localhost:5432/collab_dashboard
JWT_SECRET=your_jwt_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
CLIENT_URL=http://localhost:5173

# Python microservice (optional — falls back to raw parse if not running)
PYTHON_API_URL=http://localhost:8000
```

---

### 3 · 🐍 Python Data Processor

```bash
cd python

# Create a virtual environment (recommended)
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the Flask API
python api.py             # http://localhost:8000
```

The Python service starts on **port 8000** by default.  
Override with: `set PYTHON_API_PORT=9000 && python api.py`

---

### 4 · React Frontend

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

---

## 🐍 Python Component — Deep Dive

### What it does

When a user uploads a CSV from the dashboard the Node.js backend **automatically forwards** the file to the Python microservice before storing anything in PostgreSQL.

**Processing pipeline:**

| Step | Action |
|---|---|
| 1. Read | Load CSV / Excel with pandas; auto-detect encoding |
| 2. Clean | Normalize column names → snake_case, strip whitespace, drop empty rows |
| 3. Analyse | Compute `min`, `max`, `mean`, `median`, `std_dev`, `null_count`, `unique_count` per column |
| 4. Save | Write cleaned CSV to `python/processed_output/cleaned_<name>.csv` |
| 5. Return | Send summary JSON + cleaned rows back to Node.js |

### Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness probe |
| `POST` | `/process` | Upload CSV → returns summary JSON |

### Sample `/process` response

```json
{
  "success": true,
  "original_name": "sales_data.csv",
  "summary": {
    "total_rows": 500,
    "total_columns": 4,
    "columns": {
      "revenue": {
        "dtype": "float64",
        "row_count": 498,
        "null_count": 2,
        "unique_count": 423,
        "min": 10.5,
        "max": 9800.0,
        "mean": 342.18,
        "median": 210.0,
        "std_dev": 580.34
      }
    }
  },
  "cleaned_rows": [{ "revenue": 342.18, "region": "North" }],
  "output_csv": "/abs/path/to/cleaned_sales_data.csv"
}
```

### Graceful fallback

If the Python service is **not running**, the Node.js upload route automatically falls back to PapaParse for raw CSV parsing — so uploads **never fail** even without Python. The API response will have `"python_summary": null` in that case.

---

## 🧪 Quick Test

```bash
# 1. Start Python API
cd python && python api.py

# 2. Test health
curl http://localhost:8000/health

# 3. Test processing with sample data
curl -X POST http://localhost:8000/process \
  -F "file=@../sample_data.csv"
```

---

## 🔌 WebSocket Events

| Event | Direction | Description |
|---|---|---|
| `join-dashboard` | Client → Server | Subscribe to a dashboard room |
| `widget-updated` | Server → Client | Broadcast widget changes |
| `dataset-uploaded` | Server → Client | Notify collaborators of new data |

---

## 📄 License

MIT
