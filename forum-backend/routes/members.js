const express = require('express');
const router = express.Router();
const db = require('../db');

// Helper: LIMIT parametresi
function getLimit(req, def = 10, max = 100) {
  let l = parseInt(req.query.limit, 10);
  if (isNaN(l) || l <= 0) return def;
  return Math.min(l, max);
}

// En çok mesaj yazanlar (tüm kullanıcılar dahil, özet/detay farkı)
router.get('/top-posters', async (req, res) => {
  const limit = getLimit(req, 10, 1000); // kartta 10, detayda 1000'e kadar getirilebilir
  const [rows] = await db.promise().query(`
    SELECT u.id, u.username, u.profile_image, COUNT(p.id) AS post_count
    FROM users u
    LEFT JOIN posts p ON u.id = p.user_id
    GROUP BY u.id
    ORDER BY post_count DESC, u.username ASC
    LIMIT ?
  `, [limit]);
  res.json(rows);
});

// En çok yorum yapanlar (comments) (veya is_best varsa en iyi cevap)
router.get('/top-answers', async (req, res) => {
  const [rows] = await db.promise().query(`
    SELECT u.id, u.username, u.profile_image, COUNT(c.id) AS answer_count
    FROM users u
    JOIN comments c ON u.id = c.user_id
    GROUP BY u.id
    ORDER BY answer_count DESC
    LIMIT 10
  `);
  res.json(rows);
});

// Bugün doğanlar
router.get('/today-birthdays', async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT id, username, profile_image, birthdate
      FROM users
      WHERE birthdate IS NOT NULL
        AND DATE_FORMAT(birthdate, '%m-%d') = DATE_FORMAT(NOW(), '%m-%d')
      ORDER BY birthdate DESC
      LIMIT 10
    `);
    res.json(rows);
  } catch (err) {
    console.error("today-birthdays error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Yöneticiler
router.get('/admins', async (req, res) => {
  const limit = getLimit(req, 10, 100);
  const [rows] = await db.promise().query(`
    SELECT id, username, profile_image
    FROM users
    WHERE role = 'admin'
    ORDER BY username ASC
    LIMIT ?
  `, [limit]);
  res.json(rows);
});

// Yeni üyeler
router.get('/new-members', async (req, res) => {
  const limit = getLimit(req, 12, 100);
  const [rows] = await db.promise().query(`
    SELECT id, username, profile_image, created_at
    FROM users
    ORDER BY created_at DESC
    LIMIT ?
  `, [limit]);
  res.json(rows);
});

// Arama
router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  const [rows] = await db.promise().query(`
    SELECT id, username, profile_image FROM users WHERE username LIKE ?
    ORDER BY username LIMIT 10
  `, [`%${q}%`]);
  res.json(rows);
});

module.exports = router;
