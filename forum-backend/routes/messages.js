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

// Kullanıcının DM kutusu - sadece engellemediği kullanıcıların mesajlarını getir
router.get('/inbox', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.promise().query(
      `SELECT m.*, u.username AS from_username 
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.receiver_id = ? 
       AND (m.is_deleted = 0 OR m.is_deleted IS NULL)
       AND u.id NOT IN (
          SELECT blocked_id FROM blocks WHERE blocker_id = ?
       )
       ORDER BY m.created_at DESC
       LIMIT 20`,
      [userId, userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "DB error" });
  }
});

// Tek bir kullanıcı ile olan tüm mesajlaşma
router.get('/with/:userid', authenticateToken, async (req, res) => {
  try {
    const myId = req.user.id;
    const otherId = req.params.userid;
    const [rows] = await db.promise().query(
      `SELECT * FROM messages WHERE 
        (sender_id = ? AND receiver_id = ?) OR 
        (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC`,
      [myId, otherId, otherId, myId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "DB error" });
  }
});

// Yeni mesaj gönderme - engel kontrolü eklenmiş hali
router.post('/', authenticateToken, async (req, res) => {
  try {
    const senderId = req.user.id;
    const { receiver_id, text } = req.body;

    // ENGEL KONTROLÜ: Alıcı sender'ı engellemiş mi?
    const [blocked] = await db.promise().query(
      'SELECT * FROM blocks WHERE blocker_id = ? AND blocked_id = ?',
      [receiver_id, senderId]
    );
    if (blocked.length > 0) {
      return res.status(403).json({ message: 'Bu kullanıcı sizi engelledi, mesaj gönderemezsiniz.' });
    }

    // Mesajı kaydet
    await db.promise().query(
      "INSERT INTO messages (sender_id, receiver_id, text) VALUES (?, ?, ?)",
      [senderId, receiver_id, text]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "DB error" });
  }
});

// DM okundu olarak işaretle
router.patch('/:id/read', authenticateToken, async (req, res) => {
  try {
    const [result] = await db.promise().query(
      "UPDATE messages SET is_read = 1 WHERE id = ? AND receiver_id = ?",
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: "Mesaj bulunamadı veya size ait değil" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "DB error" });
  }
});

// DM sil (soft delete)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    // Sadece kendi gelen kutundaki mesajı silebilsin
    const [result] = await db.promise().query(
      "UPDATE messages SET is_deleted = 1 WHERE id = ? AND receiver_id = ?",
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: "Mesaj bulunamadı veya size ait değil" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "DB error" });
  }
});

// Sohbet listesi endpoint (conversations)
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [convos] = await db.promise().query(`
      SELECT 
        u.id, u.username, u.profile_image AS avatar,
        (SELECT m.text FROM messages m 
          WHERE ((m.sender_id = ? AND m.receiver_id = u.id) OR (m.sender_id = u.id AND m.receiver_id = ?))
          ORDER BY m.created_at DESC LIMIT 1) AS last_message,
        (SELECT m.created_at FROM messages m
          WHERE ((m.sender_id = ? AND m.receiver_id = u.id) OR (m.sender_id = u.id AND m.receiver_id = ?))
          ORDER BY m.created_at DESC LIMIT 1) AS last_message_time,
        (SELECT COUNT(*) FROM messages m 
          WHERE m.receiver_id = ? AND m.sender_id = u.id AND m.is_read = 0) AS unread,
        (CASE WHEN u.online_until > NOW() THEN 1 ELSE 0 END) AS online
      FROM users u
      WHERE u.id != ?
      AND u.id NOT IN (
        SELECT blocked_id FROM blocks WHERE blocker_id = ?
      )
      AND u.id NOT IN (
        SELECT blocker_id FROM blocks WHERE blocked_id = ?
      )
      AND EXISTS (
        SELECT 1 FROM messages m
        WHERE (m.sender_id = ? AND m.receiver_id = u.id) OR (m.sender_id = u.id AND m.receiver_id = ?)
      )
      ORDER BY last_message_time DESC
    `, [userId,userId,userId,userId,userId,userId,userId,userId,userId,userId]);

    res.json(convos);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "DB error", details: err.message });
  }
});

module.exports = router;
