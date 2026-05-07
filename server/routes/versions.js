

const express = require('express');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

async function checkEditPermission(dashId, userId) {
  const dashCheck = await db.query(
    `SELECT d.owner_id, r.role 
     FROM dashboards d 
     LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
     WHERE d.id = $1`,
    [dashId, userId]
  );
  if (dashCheck.rows.length === 0) return false;
  const { owner_id, role } = dashCheck.rows[0];
  if (owner_id === userId || role === 'editor') return true;
  return false;
}

router.get('/dashboards/:dashId/versions', async (req, res) => {
  try {
    const { dashId } = req.params;

    const dashCheck = await db.query(
      `SELECT d.id FROM dashboards d 
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE d.id = $1 AND (d.owner_id = $2 OR r.role IS NOT NULL OR d.is_public = true)`,
      [dashId, req.user.id]
    );
    if (dashCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const result = await db.query(
      `SELECT v.id, v.name, v.created_at, u.name as created_by_name
       FROM dashboard_versions v
       LEFT JOIN users u ON u.id = v.created_by
       WHERE v.dashboard_id = $1
       ORDER BY v.created_at DESC`,
      [dashId]
    );

    res.json({ versions: result.rows });
  } catch (err) {
    console.error('List versions error:', err);
    res.status(500).json({ error: 'Failed to fetch versions.' });
  }
});

router.post('/dashboards/:dashId/versions', async (req, res) => {
  try {
    const { dashId } = req.params;
    const { name } = req.body;

    const hasAccess = await checkEditPermission(dashId, req.user.id);
    if (!hasAccess) return res.status(403).json({ error: 'Access denied. Editors only.' });

    const widgetsResult = await db.query(
      'SELECT type, title, dataset_id, config, position FROM widgets WHERE dashboard_id = $1',
      [dashId]
    );

    const snapshot = widgetsResult.rows;

    const result = await db.query(
      `INSERT INTO dashboard_versions (dashboard_id, name, snapshot, created_by)
       VALUES ($1, $2, $3, $4) RETURNING id, name, created_at`,
      [dashId, name || 'Untitled Version', snapshot, req.user.id]
    );

    res.status(201).json({ message: 'Version saved!', version: result.rows[0] });
  } catch (err) {
    console.error('Create version error:', err);
    res.status(500).json({ error: 'Failed to create version.' });
  }
});

router.post('/dashboards/:dashId/versions/:versionId/restore', async (req, res) => {
  try {
    const { dashId, versionId } = req.params;

    const hasAccess = await checkEditPermission(dashId, req.user.id);
    if (!hasAccess) return res.status(403).json({ error: 'Access denied. Editors only.' });

    const versionResult = await db.query(
      'SELECT snapshot FROM dashboard_versions WHERE id = $1 AND dashboard_id = $2',
      [versionId, dashId]
    );

    if (versionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Version not found.' });
    }

    let snapshot = versionResult.rows[0].snapshot;
    if (typeof snapshot === 'string') {
      snapshot = JSON.parse(snapshot);
    }
    if (!Array.isArray(snapshot)) {
      return res.status(400).json({ error: 'Invalid snapshot format.' });
    }

    await db.query('BEGIN');
    
    await db.query('DELETE FROM widgets WHERE dashboard_id = $1', [dashId]);

    for (const w of snapshot) {
      const config = typeof w.config === 'string' ? w.config : JSON.stringify(w.config);
      const position = typeof w.position === 'string' ? w.position : JSON.stringify(w.position);
      await db.query(
        `INSERT INTO widgets (dashboard_id, dataset_id, type, title, config, position)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [dashId, w.dataset_id || null, w.type, w.title, config, position]
      );
    }

    await db.query('COMMIT');

    res.json({ message: 'Dashboard restored successfully.' });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('Restore version error:', err);
    res.status(500).json({ error: 'Failed to restore version.' });
  }
});

module.exports = router;
