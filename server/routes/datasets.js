

const express = require('express');
const multer  = require('multer');
const Papa    = require('papaparse');
const fs      = require('fs');
const path    = require('path');
const axios   = require('axios');
const FormData = require('form-data');
const db      = require('../config/db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// ---------------------------------------------------------------------------
// Python Flask microservice URL
// Falls back to localhost:8000 if the env var is not set.
// ---------------------------------------------------------------------------
const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://localhost:8000';

// ---------------------------------------------------------------------------
// Multer storage — saves the uploaded file to /server/uploads temporarily
// ---------------------------------------------------------------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed.'), false);
    }
  },
});

// ---------------------------------------------------------------------------
// Helper: forward a file on disk to the Python /process endpoint
// Returns the Python summary + cleaned rows, or null if the service is down.
// ---------------------------------------------------------------------------
async function sendToPythonProcessor(filePath, originalName) {
  try {
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath), { filename: originalName });

    const response = await axios.post(`${PYTHON_API_URL}/process`, form, {
      headers: form.getHeaders(),
      timeout: 30_000, // 30 s — generous for large files
    });

    if (response.data && response.data.success) {
      return {
        summary: response.data.summary,
        cleanedRows: response.data.cleaned_rows,
      };
    }

    console.warn('[Python processor] Returned unsuccessful response:', response.data);
    return null;
  } catch (err) {
    // If Python service is unavailable we log a warning and fall back to the
    // raw PapaParse result so the upload still succeeds.
    console.warn(
      '[Python processor] Service unavailable — falling back to raw parse.',
      err.message
    );
    return null;
  }
}

// ---------------------------------------------------------------------------
// POST /api/datasets/upload
// 1. Multer saves the CSV to disk
// 2. File is forwarded to the Python Flask microservice for cleaning + stats
// 3. Cleaned data (or raw fallback) is persisted in PostgreSQL
// 4. Temp file is removed; enriched dataset + Python summary returned to client
// ---------------------------------------------------------------------------
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded.' });
    }

    const { dashboard_id, name } = req.body;

    // ---- Step 1: Parse the raw CSV with PapaParse (always as a safety net) ----
    const csvContent = fs.readFileSync(req.file.path, 'utf-8');
    const parsed = Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
    });

    if (parsed.errors.length > 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        error: 'CSV parsing failed.',
        details: parsed.errors.slice(0, 5),
      });
    }

    // ---- Step 2: Send to Python for cleaning + statistical summary ----------
    console.log('[Upload] Sending file to Python processor:', req.file.originalname);
    const pythonResult = await sendToPythonProcessor(req.file.path, req.file.originalname);

    // Use Python-cleaned rows if available, otherwise fall back to raw parse
    const finalData    = pythonResult ? pythonResult.cleanedRows : parsed.data;
    const finalColumns = finalData.length > 0 ? Object.keys(finalData[0]) : parsed.meta.fields;
    const pythonSummary = pythonResult ? pythonResult.summary : null;

    if (pythonResult) {
      console.log(
        `[Upload] Python processed ${pythonResult.summary.total_rows} rows across ` +
        `${pythonResult.summary.total_columns} columns.`
      );
    }

    // ---- Step 3: Persist in PostgreSQL -------------------------------------
    const result = await db.query(
      `INSERT INTO datasets (name, file_name, columns, data, row_count, owner_id, dashboard_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, file_name, columns, row_count, dashboard_id, created_at`,
      [
        name || req.file.originalname.replace('.csv', ''),
        req.file.originalname,
        JSON.stringify(finalColumns),
        JSON.stringify(finalData),
        finalData.length,
        req.user.id,
        dashboard_id || null,
      ]
    );

    // ---- Step 4: Clean up temp file ----------------------------------------
    fs.unlinkSync(req.file.path);

    // ---- Step 5: Return enriched response ----------------------------------
    res.status(201).json({
      message: `Uploaded ${finalData.length} rows successfully!`,
      dataset: result.rows[0],
      // Python summary is included when the microservice is running;
      // null when falling back to raw parse (service unavailable).
      python_summary: pythonSummary,
    });
  } catch (err) {
    console.error('Upload error:', err);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Failed to upload dataset.' });
  }
});

router.get('/', async (req, res) => {
  try {
    const { dashboard_id } = req.query;
    let query = `SELECT id, name, file_name, columns, row_count, dashboard_id, created_at
                 FROM datasets WHERE owner_id = $1`;
    const params = [req.user.id];

    if (dashboard_id) {
      query += ' AND dashboard_id = $2';
      params.push(dashboard_id);
    }

    query += ' ORDER BY created_at DESC';
    const result = await db.query(query, params);
    res.json({ datasets: result.rows });
  } catch (err) {
    console.error('List datasets error:', err);
    res.status(500).json({ error: 'Failed to fetch datasets.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT ds.* 
       FROM datasets ds
       LEFT JOIN dashboards d ON d.id = ds.dashboard_id
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE ds.id = $1 AND (
         ds.owner_id = $2 OR 
         d.owner_id = $2 OR 
         r.role IS NOT NULL OR 
         d.is_public = true
       )`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dataset not found.' });
    }

    res.json({ dataset: result.rows[0] });
  } catch (err) {
    console.error('Get dataset error:', err);
    res.status(500).json({ error: 'Failed to fetch dataset.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const result = await db.query(
      'DELETE FROM datasets WHERE id = $1 AND owner_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dataset not found.' });
    }

    res.json({ message: 'Dataset deleted.' });
  } catch (err) {
    console.error('Delete dataset error:', err);
    res.status(500).json({ error: 'Failed to delete dataset.' });
  }
});

module.exports = router;
