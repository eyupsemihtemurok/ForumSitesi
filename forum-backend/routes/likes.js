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

// POST /api/likes — Beğeni ekle
router.post('/', authenticateToken, async (req, res, next) => {
  const userId = req.user.id;
  const { post_id, comment_id } = req.body;

  if (!post_id && !comment_id) {
    return res.status(400).json({ message: 'post_id veya comment_id gereklidir.' });
  }

  if (post_id && comment_id) {
    return res.status(400).json({ message: 'Sadece post_id veya comment_id gönderilmelidir.' });
  }

  try {
    // Aynı kullanıcı aynı post veya yorumu zaten beğenmiş mi kontrol et
    let query, params;
    if (post_id) {
      query = 'SELECT * FROM likes WHERE user_id = ? AND post_id = ?';
      params = [userId, post_id];
    } else {
      query = 'SELECT * FROM likes WHERE user_id = ? AND comment_id = ?';
      params = [userId, comment_id];
    }

    const [existing] = await db.promise().query(query, params);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Zaten beğenmişsiniz.' });
    }

    // Beğeniyi ekle
    if (post_id) {
      await db.promise().query('INSERT INTO likes (user_id, post_id) VALUES (?, ?)', [userId, post_id]);
    } else {
      await db.promise().query('INSERT INTO likes (user_id, comment_id) VALUES (?, ?)', [userId, comment_id]);
    }

    res.status(201).json({ message: 'Beğeni eklendi.' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/likes — Beğeniyi kaldır
router.delete('/', authenticateToken, async (req, res, next) => {
  const userId = req.user.id;
  const { post_id, comment_id } = req.body;

  if (!post_id && !comment_id) {
    return res.status(400).json({ message: 'post_id veya comment_id gereklidir.' });
  }

  if (post_id && comment_id) {
    return res.status(400).json({ message: 'Sadece post_id veya comment_id gönderilmelidir.' });
  }

  try {
    let query, params;
    if (post_id) {
      query = 'DELETE FROM likes WHERE user_id = ? AND post_id = ?';
      params = [userId, post_id];
    } else {
      query = 'DELETE FROM likes WHERE user_id = ? AND comment_id = ?';
      params = [userId, comment_id];
    }

    const [result] = await db.promise().query(query, params);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Beğeni bulunamadı.' });
    }

    res.json({ message: 'Beğeni kaldırıldı.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/likes/count — Beğeni sayısını getir
// ?post_id=xx veya ?comment_id=xx olarak sorgulanabilir
router.get('/count', async (req, res, next) => {
  const { post_id, comment_id } = req.query;

  if (!post_id && !comment_id) {
    return res.status(400).json({ message: 'post_id veya comment_id gereklidir.' });
  }

  if (post_id && comment_id) {
    return res.status(400).json({ message: 'Sadece post_id veya comment_id gönderilmelidir.' });
  }

  try {
    let query, params;
    if (post_id) {
      query = 'SELECT COUNT(*) AS likeCount FROM likes WHERE post_id = ?';
      params = [post_id];
    } else {
      query = 'SELECT COUNT(*) AS likeCount FROM likes WHERE comment_id = ?';
      params = [comment_id];
    }

    const [rows] = await db.promise().query(query, params);
    res.json({ likeCount: rows[0].likeCount });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
