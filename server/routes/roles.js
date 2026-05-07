

const express = require('express');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

async function checkOwnerPermission(dashId, userId) {
  const dashCheck = await db.query(
    'SELECT owner_id FROM dashboards WHERE id = $1',
    [dashId]
  );
  if (dashCheck.rows.length === 0) return false;
  return dashCheck.rows[0].owner_id === userId;
}

router.get('/dashboards/:dashId/collaborators', async (req, res) => {
  try {
    const { dashId } = req.params;

const dashCheck = await db.query(
      `SELECT d.id FROM dashboards d 
       LEFT JOIN dashboard_roles r ON r.dashboard_id = d.id AND r.user_id = $2
       WHERE d.id = $1 AND (d.owner_id = $2 OR r.role = 'editor')`,
      [dashId, req.user.id]
    );
    if (dashCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const result = await db.query(
      `SELECT r.user_id, r.role, u.email, u.name 
       FROM dashboard_roles r
       JOIN users u ON u.id = r.user_id
       WHERE r.dashboard_id = $1
       ORDER BY r.created_at ASC`,
      [dashId]
    );

    res.json({ collaborators: result.rows });
  } catch (err) {
    console.error('List collaborators error:', err);
    res.status(500).json({ error: 'Failed to fetch collaborators.' });
  }
});

router.post('/dashboards/:dashId/collaborators', async (req, res) => {
  try {
    const { dashId } = req.params;
    const { email, role } = req.body;

    const isOwner = await checkOwnerPermission(dashId, req.user.id);
    if (!isOwner) return res.status(403).json({ error: 'Access denied. Only the owner can manage roles.' });

    const userCheck = await db.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'No user found with this email. Ensure they have registered.' });
    }

    const targetUserId = userCheck.rows[0].id;

    if (targetUserId === req.user.id) {
      return res.status(400).json({ error: 'Cannot add yourself as a collaborator.' });
    }

    await db.query(
      `INSERT INTO dashboard_roles (dashboard_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (dashboard_id, user_id) 
       DO UPDATE SET role = EXCLUDED.role`,
      [dashId, targetUserId, role || 'viewer']
    );

    res.json({ message: 'Collaborator added/updated successfully.' });
  } catch (err) {
    console.error('Add collaborator error:', err);
    res.status(500).json({ error: 'Failed to add collaborator.' });
  }
});

router.delete('/dashboards/:dashId/collaborators/:userId', async (req, res) => {
  try {
    const { dashId, userId } = req.params;

    const isOwner = await checkOwnerPermission(dashId, req.user.id);
    if (!isOwner) return res.status(403).json({ error: 'Access denied. Only the owner can manage roles.' });

    await db.query(
      'DELETE FROM dashboard_roles WHERE dashboard_id = $1 AND user_id = $2',
      [dashId, userId]
    );

    res.json({ message: 'Collaborator removed.' });
  } catch (err) {
    console.error('Remove collaborator error:', err);
    res.status(500).json({ error: 'Failed to remove collaborator.' });
  }
});

module.exports = router;
