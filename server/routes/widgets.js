

const express = require('express');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

router.get('/dashboards/:dashId/widgets', async (req, res) => {
  try {
    const { dashId } = req.params;

const dashCheck = await db.query(
      `SELECT d.id FROM dashboards d
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE d.id = $1 AND (d.owner_id = $2 OR r.role IS NOT NULL OR d.is_public = true)`,
      [dashId, req.user.id]
    );
    if (dashCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Dashboard not found.' });
    }

    const result = await db.query(
      `SELECT w.*, d.name AS dataset_name, d.columns AS dataset_columns
       FROM widgets w
       LEFT JOIN datasets d ON d.id = w.dataset_id
       WHERE w.dashboard_id = $1
       ORDER BY w.created_at ASC`,
      [dashId]
    );

    res.json({ widgets: result.rows });
  } catch (err) {
    console.error('List widgets error:', err);
    res.status(500).json({ error: 'Failed to fetch widgets.' });
  }
});

router.post('/dashboards/:dashId/widgets', async (req, res) => {
  try {
    const { dashId } = req.params;
    const { type, title, dataset_id, config, position } = req.body;

const dashCheck = await db.query(
      `SELECT d.id FROM dashboards d
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE d.id = $1 AND (d.owner_id = $2 OR r.role = 'editor')`,
      [dashId, req.user.id]
    );
    if (dashCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Dashboard not found.' });
    }

    const result = await db.query(
      `INSERT INTO widgets (dashboard_id, dataset_id, type, title, config, position)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        dashId,
        dataset_id || null,
        type || 'bar',
        title || 'Untitled Chart',
        JSON.stringify(config || {}),
        JSON.stringify(position || { x: 0, y: 0, w: 6, h: 4 }),
      ]
    );

    res.status(201).json({ message: 'Widget created!', widget: result.rows[0] });
  } catch (err) {
    console.error('Create widget error:', err);
    res.status(500).json({ error: 'Failed to create widget.' });
  }
});

router.put('/widgets/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { type, title, dataset_id, config, position, version } = req.body;

    const widgetCheck = await db.query(
      `SELECT w.id FROM widgets w
       JOIN dashboards d ON d.id = w.dashboard_id
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE w.id = $1 AND (d.owner_id = $2 OR r.role = 'editor')`,
      [id, req.user.id]
    );
    if (widgetCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Widget not found.' });
    }

    const result = await db.query(
      `UPDATE widgets SET
        type = COALESCE($1, type),
        title = COALESCE($2, title),
        dataset_id = $3,
        config = COALESCE($4, config),
        position = COALESCE($5, position),
        version = version + 1
       WHERE id = $6 AND version = $7
       RETURNING *`,
      [
        type || null,
        title || null,
        dataset_id !== undefined ? (dataset_id || null) : undefined,
        config ? JSON.stringify(config) : null,
        position ? JSON.stringify(position) : null,
        id,
        version || 1
      ]
    );

    if (result.rows.length === 0) {
      const latest = await db.query('SELECT * FROM widgets WHERE id = $1', [id]);
      if (latest.rows.length > 0) {
        return res.status(409).json({ error: 'Widget was modified by someone else.', widget: latest.rows[0] });
      }
      return res.status(404).json({ error: 'Widget not found.' });
    }

    res.json({ message: 'Widget updated!', widget: result.rows[0] });
  } catch (err) {
    console.error('Update widget error:', err);
    res.status(500).json({ error: 'Failed to update widget.' });
  }
});

router.delete('/widgets/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const checkResult = await db.query(
      `SELECT w.id FROM widgets w
       JOIN dashboards d ON d.id = w.dashboard_id
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE w.id = $1 AND (d.owner_id = $2 OR r.role = 'editor')`,
      [id, req.user.id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Widget not found.' });
    }

    const result = await db.query(
      `DELETE FROM widgets WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Widget not found.' });
    }

    res.json({ message: 'Widget deleted.' });
  } catch (err) {
    console.error('Delete widget error:', err);
    res.status(500).json({ error: 'Failed to delete widget.' });
  }
});

router.put('/dashboards/:dashId/layout', async (req, res) => {
  try {
    const { dashId } = req.params;
    const { widgets } = req.body;

const dashCheck = await db.query(
      `SELECT d.id FROM dashboards d
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE d.id = $1 AND (d.owner_id = $2 OR r.role = 'editor')`,
      [dashId, req.user.id]
    );
    if (dashCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Dashboard not found.' });
    }

    if (!Array.isArray(widgets)) {
      return res.status(400).json({ error: 'widgets must be an array.' });
    }

    let conflict = false;
    for (const w of widgets) {
      if (w.id && w.position) {
        const result = await db.query(
          `UPDATE widgets SET position = $1, version = version + 1 WHERE id = $2 AND dashboard_id = $3 AND version = $4 RETURNING id`,
          [JSON.stringify(w.position), w.id, dashId, w.version || 1]
        );
        if (result.rows.length === 0) {
          conflict = true;
        }
      }
    }

    if (conflict) {
      const latestWidgets = await db.query('SELECT * FROM widgets WHERE dashboard_id = $1', [dashId]);
      return res.status(409).json({ error: 'Layout conflict', widgets: latestWidgets.rows });
    }

    res.json({ message: 'Layout saved!' });
  } catch (err) {
    console.error('Save layout error:', err);
    res.status(500).json({ error: 'Failed to save layout.' });
  }
});

router.put('/dashboards/:dashId/widgets/sync', async (req, res) => {
  try {
    const { dashId } = req.params;
    const { widgets } = req.body;

    const dashCheck = await db.query(
      `SELECT d.id FROM dashboards d
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE d.id = $1 AND (d.owner_id = $2 OR r.role = 'editor')`,
      [dashId, req.user.id]
    );
    if (dashCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Dashboard not found.' });
    }

    await db.query('BEGIN');
    await db.query('DELETE FROM widgets WHERE dashboard_id = $1', [dashId]);
    for (const w of widgets) {
      await db.query(
        `INSERT INTO widgets (id, dashboard_id, dataset_id, type, title, config, position, version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [w.id, dashId, w.dataset_id, w.type, w.title, JSON.stringify(w.config), JSON.stringify(w.position), w.version || 1]
      );
    }
    await db.query('COMMIT');
    res.json({ message: 'Dashboard synced!' });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('Sync error:', err);
    res.status(500).json({ error: 'Failed to sync widgets.' });
  }
});

module.exports = router;
