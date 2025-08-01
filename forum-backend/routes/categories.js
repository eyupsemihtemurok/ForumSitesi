const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res, next) => {
  try {
    const [categories] = await db.promise().query("SELECT id, name, description, slug FROM categories");
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

router.get('/:slug/posts', async (req, res, next) => {
  const slug = req.params.slug;
  try {
    // Slug'a göre kategori ID'sini bul
    const [catRows] = await db.promise().query(
      "SELECT id FROM categories WHERE slug = ?", [slug]
    );
    if (!catRows.length) {
      return res.status(404).json({ error: "Kategori bulunamadı" });
    }
    const categoryId = catRows[0].id;

    // O kategoriye ait postları (yazan ve cevap sayısı ile birlikte) getir
    const [posts] = await db.promise().query(`
      SELECT
        p.id,
        p.title,
        u.username,
        u.profile_image,    -- PROFİL RESMİ EKLENDİ
        p.created_at,
        p.view_count,
        COUNT(c.id) AS reply_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN comments c ON c.post_id = p.id
      WHERE p.category_id = ?
      GROUP BY p.id, p.title, u.username, u.profile_image, p.created_at, p.view_count
      ORDER BY p.created_at DESC
    `, [categoryId]);
    res.json(posts);
  } catch (err) {
    next(err);
  }
});


// Kategori detayları (tek kategori)
router.get('/:slug', async (req, res, next) => {
  const slug = req.params.slug;
  try {
    const [rows] = await db.promise().query(
      "SELECT id, name, description, slug FROM categories WHERE slug = ?", [slug]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Kategori bulunamadı" });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;