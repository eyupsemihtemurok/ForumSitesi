// routes/search.js
const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res) => {
  const q = req.query.q;
  if (!q) return res.json([]);

  // 1. Konu ve içerikte arama + kullanıcı bilgisi
  const [rows] = await db.promise().query(
    `
    SELECT 
      p.id, p.title, p.content, p.created_at,
      u.username AS author,
      u.profile_image AS author_avatar,
      (
        SELECT u2.username 
        FROM comments c2
        JOIN users u2 ON u2.id = c2.user_id
        WHERE c2.post_id = p.id
        ORDER BY c2.created_at DESC
        LIMIT 1
      ) AS last_comment_user,
      (
        SELECT u2.profile_image
        FROM comments c2
        JOIN users u2 ON u2.id = c2.user_id
        WHERE c2.post_id = p.id
        ORDER BY c2.created_at DESC
        LIMIT 1
      ) AS last_comment_avatar
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.title LIKE ? OR p.content LIKE ?
    ORDER BY p.created_at DESC
    LIMIT 20
    `,
    [`%${q}%`, `%${q}%`]
  );
  res.json(rows);
});

module.exports = router;
