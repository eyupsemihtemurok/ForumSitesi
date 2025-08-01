const express = require('express');
const router = express.Router();
const db = require('../db');
const jwt = require('jsonwebtoken');

// JWT doğrulama middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Token bulunamadı' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token geçersiz' });
    req.user = user;
    next();
  });
}

// Kullanıcının son 20 bildirimi (sadece silinmemişler)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      "SELECT * FROM notifications WHERE user_id = ? AND is_deleted = 0 ORDER BY created_at DESC LIMIT 20",
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "DB error" });
  }
});

// Okundu olarak işaretle
router.patch('/:id/read', authenticateToken, async (req, res) => {
  try {
    await db.promise().query(
      "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "DB error" });
  }
});

// Bildirimi sil (soft delete)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await db.promise().query(
      "UPDATE notifications SET is_deleted = 1 WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    res.sendStatus(204);
  } catch (err) {
    res.status(500).json({ error: "DB error" });
  }
});

module.exports = router;
