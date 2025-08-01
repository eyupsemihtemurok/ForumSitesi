const express = require('express');
const router = express.Router(); // Express router oluşturuluyor
const db = require('../db'); // Veritabanı bağlantısı
const jwt = require('jsonwebtoken'); // JWT işlemleri için
const multer = require("multer");
const path = require("path");

// Sadece resim ve max 5MB kontrolü
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./uploads/posts/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});
const fileFilter = (req, file, cb) => {
  const types = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (types.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Yalnızca resim dosyası yüklenebilir!"), false);
};
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter
});

// JWT token doğrulama fonksiyonu
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization']; // Header'dan "Bearer token" alınır
    const token = authHeader && authHeader.split(' ')[1]; // Sadece token kısmı ayrılır

    if (!token) {
        return res.status(401).json({ message: 'Token bulunamadı' }); // Token yoksa 401 hatası
    }

    // Token doğrulaması yapılır
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
        return res.status(403).json({ message: 'Token geçersiz' }); // Hatalı token 403 döner
        }
        req.user = user; // Doğrulanmış kullanıcı bilgileri req.user içine yerleştirilir
        next(); // Bir sonraki middleware veya route’a geçilir
    });
}

// POST /api/posts (Post ve dosya ekleme)
router.post("/", authenticateToken, upload.array("files", 5), async (req, res, next) => {
  const { title, content, category_id, is_pinned = false, is_locked = false } = req.body;
  const user_id = req.user.id;
  if (!title || !content || !category_id) {
    return res.status(400).json({ message: "Başlık, içerik ve kategori zorunludur." });
  }

  try {
    // 1. Postu ekle
    const [result] = await db.promise().query(
      'INSERT INTO posts (user_id, category_id, title, content, is_pinned, is_locked) VALUES (?, ?, ?, ?, ?, ?)',
      [user_id, category_id, title, content, is_pinned, is_locked]
    );
    const post_id = result.insertId;

    // 2. Dosyaları tabloya ekle (varsa)
    if (req.files && req.files.length > 0) {
      const fileInserts = req.files.map(file => [
        post_id,
        file.originalname,
        file.filename
      ]);
      await db.promise().query(
        'INSERT INTO post_files (post_id, file_name, file_path) VALUES ?',
        [fileInserts]
      );
    }

    res.status(201).json({ message: "Post oluşturuldu.", postId: post_id });
  } catch (err) {
    next(err);
  }
});

// GET /api/posts — Tüm postları gelişmiş şekilde listele
router.get('/', async (req, res, next) => {
  const { type } = req.query;

  let orderBy = "p.is_pinned DESC, last_reply_at DESC, p.created_at DESC";
  let where = "p.is_hidden = 0";

  if (type === "newest") orderBy = "p.created_at DESC";
  if (type === "popular") orderBy = "reply_count DESC, p.is_pinned DESC, p.created_at DESC";
  if (type === "offtopic") where = "p.category_id = 4";

  try {
    const [posts] = await db.promise().query(`
      SELECT
        p.id,
        p.title,
        LEFT(p.content, 120) AS content,    -- Kısa özet
        p.is_pinned,
        c.name AS forum,
        u.username AS author,
        u.profile_image AS author_avatar,   -- Konu açanın avatarı
        p.created_at,
        (
          SELECT COUNT(*) FROM comments WHERE comments.post_id = p.id
        ) AS reply_count,
        (
          SELECT created_at FROM comments WHERE comments.post_id = p.id ORDER BY created_at DESC LIMIT 1
        ) AS last_reply_at,
        (
          SELECT u2.username FROM comments cm
            JOIN users u2 ON cm.user_id = u2.id
            WHERE cm.post_id = p.id
            ORDER BY cm.created_at DESC LIMIT 1
        ) AS last_replier,
        (
          SELECT u2.profile_image FROM comments cm
            JOIN users u2 ON cm.user_id = u2.id
            WHERE cm.post_id = p.id
            ORDER BY cm.created_at DESC LIMIT 1
        ) AS last_replier_avatar
      FROM posts p
      JOIN categories c ON p.category_id = c.id
      JOIN users u ON p.user_id = u.id
      WHERE ${where}
      ORDER BY ${orderBy}
      LIMIT 30
    `);

    res.json(posts);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/posts/:id — Belirli postu sil
router.delete('/:id', authenticateToken, async (req, res, next) => {
  const postId = req.params.id;
  const userId = req.user.id;  // Token'dan gelen kullanıcı ID'si
  const userRole = req.user.role; // Kullanıcının rolü (admin olabilir)

  try {
    // 1. Önce postun sahibi kim ona bakalım
    const [rows] = await db.promise().query('SELECT user_id FROM posts WHERE id = ?', [postId]);

    if (rows.length === 0) {
      // Post bulunamadıysa 404 dön
      return res.status(404).json({ message: 'Post bulunamadı.' });
    }

    const postOwnerId = rows[0].user_id;

    // 2. Kullanıcı post sahibi değilse ve admin değilse izin verme
    if (postOwnerId !== userId && userRole !== 'admin') {
      return res.status(403).json({ message: 'Bu postu silme yetkiniz yok.' });
    }

    // 3. Postu sil
    await db.promise().query('DELETE FROM posts WHERE id = ?', [postId]);

    res.json({ message: 'Post başarıyla silindi.' });
  } catch (err) {
    console.error(err);
    next(err); // Error handling middleware'e gönder
  }
});

// PUT /api/posts/:id — Belirli postu güncelleme
router.put('/:id', authenticateToken, async (req, res, next) => {
  const postId = req.params.id;
  const { title, content, category_id, is_pinned = false, is_locked = false } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  // Gerekli alan kontrolü
  if (!title || !content || !category_id) {
    return res.status(400).json({ message: 'Başlık, içerik ve kategori zorunludur.' });
  }

  try {
    // Önce postu getir, var mı ve sahibi kim kontrol et
    const [rows] = await db.promise().query('SELECT user_id FROM posts WHERE id = ?', [postId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Post bulunamadı.' });
    }

    const postOwnerId = rows[0].user_id;

    // Post sahibi veya admin değilse izin verme
    if (postOwnerId !== userId && userRole !== 'admin') {
      return res.status(403).json({ message: 'Bu postu güncelleme yetkiniz yok.' });
    }

    // Güncelleme sorgusu
    await db.promise().query(
      'UPDATE posts SET title = ?, content = ?, category_id = ?, is_pinned = ?, is_locked = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [title, content, category_id, is_pinned, is_locked, postId]
    );

    res.json({ message: 'Post başarıyla güncellendi.' });

  } catch (err) {
    next(err);
  }
});

// GET /api/posts/search — Başlığa göre arama
router.get('/search', authenticateToken, async (req, res, next) => {
    const title = req.query.title || '';

    try {
        const [posts] = await db.promise().query(`
            SELECT posts.id, posts.title, posts.content, posts.created_at, users.username
            FROM posts
            JOIN users ON posts.user_id = users.id
            WHERE posts.title LIKE ?
            ORDER BY posts.created_at DESC
        `, [`%${title}%`]);

        res.json(posts);
    } catch (err) {
        next(err);
    }
});

// GET /api/posts/:id — Belirli postun detaylarını getir
router.get('/:id', async (req, res, next) => {
    const postId = req.params.id;

    try {
        await db.promise().query(
            `UPDATE posts SET view_count = view_count + 1 WHERE id = ?`, [postId]
        );

        // Postu, kategorisini ve yazarını getir
        const [rows] = await db.promise().query(`
            SELECT 
                p.id,
                p.title,
                p.content,
                p.created_at,
                p.is_pinned,
                p.is_locked,
                p.view_count,
                p.category_id,
                c.name AS category_name,
                u.username AS author,
                u.profile_image AS avatar
            FROM posts p
            JOIN categories c ON p.category_id = c.id
            JOIN users u ON p.user_id = u.id
            WHERE p.id = ?
            LIMIT 1
        `, [postId]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Post bulunamadı." });
        }

        const post = rows[0];

        // POST dosyalarını getir
        const [files] = await db.promise().query(
          "SELECT file_name, file_path FROM post_files WHERE post_id = ?", [postId]
        );

        // Dosyaları post objesine ekle
        post.files = files;

        res.json(post);
    } catch (err) {
        next(err);
    }
});

// GET /api/:id/similar - Benzer konuları getir
router.get('/:id/similar', async (req, res, next) => {
  const postId = req.params.id;

  try {
    // 1. Ana postun başlığını ve kategorisini al
    const [rows] = await db.promise().query(
      `SELECT title, category_id FROM posts WHERE id = ?`, [postId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Post bulunamadı." });
    }

    const { category_id } = rows[0];

    // 2. Aynı kategorideki diğer postları getir, yorum sayısını da hesapla
    const [similar] = await db.promise().query(
      `SELECT 
          p.id, 
          p.title, 
          p.created_at,
          p.view_count,
          u.username AS username, 
          u.profile_image AS profile_image,
          COUNT(c.id) AS reply_count
       FROM posts p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN comments c ON c.post_id = p.id
       WHERE p.category_id = ? AND p.id <> ?
       GROUP BY p.id, p.title, p.created_at, p.view_count, u.username, u.profile_image
       ORDER BY p.created_at DESC
       LIMIT 5`,
      [category_id, postId]
    );

    res.json(similar);

  } catch (err) {
    next(err);
  }
});

// Bu router dışa aktarılır
module.exports = router;