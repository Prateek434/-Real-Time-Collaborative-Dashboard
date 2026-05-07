

const express = require('express');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

router.get('/public/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const dashResult = await db.query(
      'SELECT * FROM dashboards WHERE id = $1 AND is_public = true',
      [id]
    );
    if (dashResult.rows.length === 0) {
      return res.status(404).json({ error: 'Dashboard not found or not public.' });
    }
    const widgetsResult = await db.query(
      `SELECT w.*, d.name AS dataset_name, d.columns AS dataset_columns
       FROM widgets w
       LEFT JOIN datasets d ON d.id = w.dataset_id
       WHERE w.dashboard_id = $1
       ORDER BY w.created_at ASC`,
      [id]
    );
    const datasetsResult = await db.query(
      `SELECT id, name, file_name, columns, data, row_count, created_at 
       FROM datasets WHERE dashboard_id = $1 ORDER BY created_at DESC`,
      [id]
    );
    res.json({
      dashboard: dashResult.rows[0],
      datasets: datasetsResult.rows,
      widgets: widgetsResult.rows,
    });
  } catch (err) {
    console.error('Get public dashboard error:', err);
    res.status(500).json({ error: 'Failed to fetch public dashboard.' });
  }
});

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        d.id, d.title, d.description, d.is_public, d.created_at, d.updated_at, d.owner_id,
        COUNT(ds.id)::int AS dataset_count,
        COALESCE(r.role, CASE WHEN d.owner_id = $1 THEN 'owner' ELSE NULL END) as role
       FROM dashboards d
       LEFT JOIN datasets ds ON ds.dashboard_id = d.id
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $1
       WHERE d.owner_id = $1 OR r.role IS NOT NULL
       GROUP BY d.id, r.role
       ORDER BY d.updated_at DESC`,
      [req.user.id]
    );
    res.json({ dashboards: result.rows });
  } catch (err) {
    console.error('List dashboards error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboards.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const dashResult = await db.query(
      `SELECT d.*, 
        COALESCE(r.role, CASE WHEN d.owner_id = $2 THEN 'owner' ELSE NULL END) as current_user_role
       FROM dashboards d 
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE d.id = $1 AND (d.owner_id = $2 OR r.role IS NOT NULL OR d.is_public = true)`,
      [id, req.user.id]
    );
    if (dashResult.rows.length === 0) {
      return res.status(404).json({ error: 'Dashboard not found.' });
    }
    const datasetsResult = await db.query(
      `SELECT id, name, file_name, columns, data, row_count, created_at 
       FROM datasets WHERE dashboard_id = $1 ORDER BY created_at DESC`,
      [id]
    );

    const widgetsResult = await db.query(
      `SELECT w.*, d.name AS dataset_name, d.columns AS dataset_columns
       FROM widgets w
       LEFT JOIN datasets d ON d.id = w.dataset_id
       WHERE w.dashboard_id = $1
       ORDER BY w.created_at ASC`,
      [id]
    );
    res.json({
      dashboard: dashResult.rows[0],
      datasets: datasetsResult.rows,
      widgets: widgetsResult.rows,
    });
  } catch (err) {
    console.error('Get dashboard error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, description } = req.body;
    const result = await db.query(
      `INSERT INTO dashboards (title, description, owner_id) 
       VALUES ($1, $2, $3) RETURNING *`,
      [title?.trim() || 'Untitled Dashboard', description?.trim() || '', req.user.id]
    );
    res.status(201).json({ message: 'Dashboard created!', dashboard: result.rows[0] });
  } catch (err) {
    console.error('Create dashboard error:', err);
    res.status(500).json({ error: 'Failed to create dashboard.' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, is_public } = req.body;

    const dashCheck = await db.query(
      `SELECT d.owner_id, r.role 
       FROM dashboards d 
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE d.id = $1`,
      [id, req.user.id]
    );
    
    if (dashCheck.rows.length === 0) return res.status(404).json({ error: 'Dashboard not found.' });
    const { owner_id, role } = dashCheck.rows[0];
    if (owner_id !== req.user.id && role !== 'editor') {
      return res.status(403).json({ error: 'Access denied. Editors only.' });
    }

    const result = await db.query(
      `UPDATE dashboards 
       SET title = COALESCE($1, title), description = COALESCE($2, description), is_public = COALESCE($3, is_public)
       WHERE id = $4 RETURNING *`,
      [title?.trim(), description?.trim(), is_public !== undefined ? is_public : null, id]
    );

    res.json({ message: 'Dashboard updated!', dashboard: result.rows[0] });
  } catch (err) {
    console.error('Update dashboard error:', err);
    res.status(500).json({ error: 'Failed to update dashboard.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query(
      'DELETE FROM datasets WHERE dashboard_id = $1 AND owner_id = $2',
      [id, req.user.id]
    );
    const result = await db.query(
      'DELETE FROM dashboards WHERE id = $1 AND owner_id = $2 RETURNING id',
      [id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dashboard not found.' });
    }
    res.json({ message: 'Dashboard deleted.' });
  } catch (err) {
    console.error('Delete dashboard error:', err);
    res.status(500).json({ error: 'Failed to delete dashboard.' });
  }
});

module.exports = router;
