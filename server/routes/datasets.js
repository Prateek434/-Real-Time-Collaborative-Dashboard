

const express = require('express');
const multer = require('multer');
const Papa = require('papaparse');
const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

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
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed.'), false);
    }
  },
});

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded.' });
    }

    const { dashboard_id, name } = req.body;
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

    const columns = parsed.meta.fields;
    const data = parsed.data;

    const result = await db.query(
      `INSERT INTO datasets (name, file_name, columns, data, row_count, owner_id, dashboard_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, file_name, columns, row_count, dashboard_id, created_at`,
      [
        name || req.file.originalname.replace('.csv', ''),
        req.file.originalname,
        JSON.stringify(columns),
        JSON.stringify(data),
        data.length,
        req.user.id,
        dashboard_id || null,
      ]
    );

    fs.unlinkSync(req.file.path);

    res.status(201).json({
      message: `Uploaded ${data.length} rows successfully!`,
      dataset: result.rows[0],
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
