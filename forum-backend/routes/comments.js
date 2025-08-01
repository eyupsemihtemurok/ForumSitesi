const express = require('express');
const router = express.Router(); //Yeni bir router nesnesi oluşturuluyor
const db = require('../db'); //Veritabanı bağlantısı
const jwt = require('jsonwebtoken'); //JWT işlemleri için
const multer = require("multer");

const commentStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "./uploads/posts/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const commentFileFilter = (req, file, cb) => {
  const types = ["image/jpeg", "image/png", "image/jpg", "image/webp", "image/gif"];
  if (types.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Yalnızca resim dosyası yüklenebilir!"), false);
};
const commentUpload = multer({
  storage: commentStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: commentFileFilter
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

// POST /api/comments — Yeni yorum oluştur
router.post('/', authenticateToken, commentUpload.single("file"), async (req, res, next) => {
    const { post_id, comment } = req.body;
    const user_id = req.user.id;
    let file = req.file ? req.file.filename : null;

    if (!post_id || !comment) {
        return res.status(400).json({ message: 'Post ID ve içerik zorunludur.' });
    }

    try {
        // Post kilitli mi kontrolü ve bildirim kısmı (aynı)
        const [postRows] = await db.promise().query(
            'SELECT is_locked, user_id FROM posts WHERE id = ?',
            [post_id]
        );
        if (postRows.length === 0) {
            return res.status(404).json({ message: 'Post bulunamadı.' });
        }
        if (postRows[0].is_locked) {
            return res.status(403).json({ message: 'Bu posta yorum yapılamaz, çünkü kilitlenmiş.' });
        }

        // Yorumu ekle (file varsa ekle)
        const [result] = await db.promise().query(
            'INSERT INTO comments (post_id, user_id, comment, file) VALUES (?, ?, ?, ?)',
            [post_id, user_id, comment, file]
        );

        // Bildirim vs. aynı kalıyor
        const postOwnerId = postRows[0].user_id;
        if (postOwnerId !== user_id) {
            const [[userRow]] = await db.promise().query(
                "SELECT username FROM users WHERE id = ?",
                [user_id]
            );
            const notifText = `${userRow.username} senin konuna cevap yazdı!`;

            await db.promise().query(
                "INSERT INTO notifications (user_id, type, text, ref_id, is_read, created_at, is_deleted) VALUES (?, 'reply', ?, ?, 0, NOW(), 0)",
                [postOwnerId, notifText, post_id]
            );
        }

        // Eklenen yorumu kullanıcı bilgileriyle birlikte getir (file ile!)
        const [rows] = await db.promise().query(`
            SELECT comments.id, comments.comment, comments.created_at, comments.file, users.username, users.profile_image
            FROM comments
            JOIN users ON comments.user_id = users.id
            WHERE comments.id = ?
        `, [result.insertId]);

        res.status(201).json(rows[0]);
    } catch (err) {
        next(err);
    }
});

//GET /api/comments/:postId — Belirli bir postun yorumlarını getir
router.get('/:postId', async (req, res) => {
    const postId = req.params.postId;

    try {
        // comments.file kolonu eklendi!
        const [comments] = await db.promise().query(`
            SELECT comments.id, comments.comment, comments.created_at, comments.file, users.username, users.profile_image
            FROM comments 
            JOIN users ON comments.user_id = users.id 
            WHERE comments.post_id = ?
            ORDER BY comments.created_at ASC
        `, [postId]);

        res.json(comments);
    } catch (err) {
        next(err);
    }
});

// DELETE /api/comments/:id — Belirli yorumu sil
router.delete('/:id', authenticateToken, async (req, res, next) => {
  const commentId = req.params.id;
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    // Yorumun sahibi kim?
    const [rows] = await db.promise().query('SELECT user_id FROM comments WHERE id = ?', [commentId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Yorum bulunamadı.' });
    }
    const commentOwnerId = rows[0].user_id;

    // Sadece sahibi veya admin silebilir
    if (commentOwnerId !== userId && userRole !== 'admin') {
      return res.status(403).json({ message: 'Bu yorumu silme yetkiniz yok.' });
    }

    // Yorumu sil
    await db.promise().query('DELETE FROM comments WHERE id = ?', [commentId]);
    res.json({ message: 'Yorum başarıyla silindi.' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/comments/:id — Belirli yorumu güncelle
router.put('/:id', authenticateToken, async (req, res, next) => {
  const commentId = req.params.id;
  const userId = req.user.id;
  const { comment } = req.body;
  const userRole = req.user.role;

  if (!comment) {
    return res.status(400).json({ message: "Yorum içeriği gerekli." });
  }

  try {
    // Yorumun sahibi kim?
    const [rows] = await db.promise().query('SELECT user_id FROM comments WHERE id = ?', [commentId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Yorum bulunamadı.' });
    }
    const commentOwnerId = rows[0].user_id;

    // Sadece sahibi veya admin güncelleyebilir
    if (commentOwnerId !== userId && userRole !== 'admin') {
      return res.status(403).json({ message: 'Bu yorumu güncelleme yetkiniz yok.' });
    }

    // Yorumu güncelle
    await db.promise().query('UPDATE comments SET comment = ? WHERE id = ?', [comment, commentId]);
    res.json({ message: 'Yorum başarıyla güncellendi.' });
  } catch (err) {
    next(err);
  }
});

//Router dışa aktarılıyor
module.exports = router;
