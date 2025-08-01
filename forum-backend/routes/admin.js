// routes/admin.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const authenticateToken = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

router.get('/stats', authenticateToken, adminAuth, async (req, res) => {
  try {
    // Toplam kullanıcı
    const [userRows] = await db.promise().query("SELECT COUNT(*) AS total FROM users");
    // Toplam gönderi
    const [postRows] = await db.promise().query("SELECT COUNT(*) AS total FROM posts");
    // Günlük ziyaret (users tablosunda last_active üzerinden)
    const [visitRows] = await db.promise().query(
      "SELECT COUNT(*) AS total FROM users WHERE DATE(last_active) = CURDATE()"
    );
    // Aktif kullanıcı (ör: online_until ile)
    const [activeRows] = await db.promise().query(
      "SELECT COUNT(*) AS total FROM users WHERE online_until > NOW()"
    );
    // Son aktiviteler (en son kullanıcı, post ve yanıtlar birleştirilebilir)
    const [activityRows] = await db.promise().query(`
      (SELECT u.username AS user, 'user' AS type, u.created_at AS time FROM users u ORDER BY u.created_at DESC LIMIT 2)
      UNION ALL
      (SELECT p.title AS user, 'post' AS type, p.created_at AS time FROM posts p ORDER BY p.created_at DESC LIMIT 2)
      UNION ALL
      (SELECT c.comment AS user, 'comment' AS type, c.created_at AS time FROM comments c ORDER BY c.created_at DESC LIMIT 2)
      ORDER BY time DESC
      LIMIT 6
    `);
    // Haftalık yeni üyeler
    const [weekUsers] = await db.promise().query(
      "SELECT COUNT(*) AS count FROM users WHERE YEARWEEK(created_at, 1) = YEARWEEK(NOW(), 1)"
    );
    // Haftalık yeni konular
    const [weekTopics] = await db.promise().query(
      "SELECT COUNT(*) AS count FROM posts WHERE YEARWEEK(created_at, 1) = YEARWEEK(NOW(), 1)"
    );
    // Haftalık yanıtlar
    const [weekReplies] = await db.promise().query(
      "SELECT COUNT(*) AS count FROM comments WHERE YEARWEEK(created_at, 1) = YEARWEEK(NOW(), 1)"
    );
    // Popüler kategoriler
    const [popCats] = await db.promise().query(`
      SELECT c.name, COUNT(p.id) AS count
      FROM categories c
      LEFT JOIN posts p ON c.id = p.category_id
      GROUP BY c.id
      ORDER BY count DESC
      LIMIT 3
    `);

    res.json({
      totalUsers: userRows[0].total,
      totalPosts: postRows[0].total,
      dailyVisits: visitRows[0].total,
      activeUsers: activeRows[0].total,
      activities: activityRows,
      weekStats: {
        newUsers: weekUsers[0].count,
        newTopics: weekTopics[0].count,
        replies: weekReplies[0].count
      },
      popularCategories: popCats
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Sunucu hatası" });
  }
});

// Tüm kullanıcıları getir
router.get('/users', authenticateToken, adminAuth, async (req, res) => {
  try {
    const [users] = await db.promise().query(
      `SELECT 
          u.id, u.username, u.email, u.role, u.status, u.created_at, u.profile_image, u.last_active,
          (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS posts
        FROM users u
        ORDER BY u.created_at DESC`
    );
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Kullanıcılar alınamadı" });
  }
});

// Kategori Listesi
router.get('/categories', authenticateToken, adminAuth, async (req, res) => {
  try {
    const [categories] = await db.promise().query(`
      SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        (SELECT COUNT(*) FROM posts WHERE category_id = c.id) AS posts
      FROM categories c
      ORDER BY c.id DESC
    `);
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Kategoriler alınamadı" });
  }
});

// Kategori Ekleme
router.post('/categories', authenticateToken, adminAuth, async (req, res) => {
  const { name, slug, description } = req.body;
  if (!name || !slug) return res.status(400).json({ message: "Ad ve slug zorunlu." });

  try {
    await db.promise().query(
      "INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)",
      [name, slug, description || ""]
    );
    res.status(201).json({ message: "Kategori eklendi." });
  } catch (err) {
    res.status(500).json({ message: "Kategori eklenemedi." });
  }
});

// Kategori Güncelleme
router.put('/categories/:id', authenticateToken, adminAuth, async (req, res) => {
  const categoryId = req.params.id;
  const { name, slug, description } = req.body;

  if (!name || !slug) {
    return res.status(400).json({ message: "Ad ve slug zorunlu." });
  }

  try {
    await db.promise().query(
      "UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?",
      [name, slug, description || "", categoryId]
    );
    res.json({ message: "Kategori güncellendi." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Kategori güncellenemedi." });
  }
});

// Kategori Gizleme
router.put('/categories/:id/toggle-visibility', authenticateToken, adminAuth, async (req, res) => {
  try {
    const categoryId = req.params.id;
    // Mevcut durumu çek
    const [[cat]] = await db.promise().query(
      "SELECT is_hidden FROM categories WHERE id = ?",
      [categoryId]
    );
    if (!cat) return res.status(404).json({ error: "Kategori bulunamadı" });
    // Toggle et
    const newHidden = cat.is_hidden ? 0 : 1;
    await db.promise().query(
      "UPDATE categories SET is_hidden = ? WHERE id = ?",
      [newHidden, categoryId]
    );
    res.json({ success: true, is_hidden: newHidden });
  } catch (err) {
    res.status(500).json({ error: "Kategori güncellenemedi" });
  }
});

// Kategori sil
router.delete('/categories/:id', authenticateToken, adminAuth, async (req, res) => {
  try {
    await db.promise().query("DELETE FROM categories WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Kategori silinemedi" });
  }
});

// Gönderiler listesi
router.get('/posts', authenticateToken, adminAuth, async (req, res) => {
  try {
    const [posts] = await db.promise().query(
      `SELECT p.id, p.title, p.content, p.created_at, u.username AS author, c.name AS category, p.view_count, p.status, p.is_pinned, p.is_locked, p.is_hidden, 
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) AS comment_count
       FROM posts p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN categories c ON p.category_id = c.id
       ORDER BY p.created_at DESC`
    );
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: "Gönderiler alınamadı" });
  }
});

// Gönderi sil
router.delete('/posts/:id', authenticateToken, adminAuth, async (req, res) => {
  try {
    await db.promise().query("DELETE FROM posts WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Silinemedi" });
  }
});

// Tek bir postu güncelle
router.put('/posts/:id', authenticateToken, adminAuth, async (req, res) => {
  const { title, content } = req.body;
  try {
    await db.promise().query(
      "UPDATE posts SET title=?, content=? WHERE id=?",
      [title, content, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Gönderi güncellenemedi" });
  }
});

// Gönderi gizleme/gösterme (toggle)
router.put('/posts/:id/toggle-visibility', authenticateToken, adminAuth, async (req, res) => {
  const postId = req.params.id;
  try {
    // Mevcut is_hidden durumunu çek
    const [[post]] = await db.promise().query(
      "SELECT is_hidden FROM posts WHERE id = ?",
      [postId]
    );
    if (!post) return res.status(404).json({ error: "Gönderi bulunamadı" });

    // Durumu tersine çevir (BURASI!)
    const newHidden = Number(post.is_hidden) === 1 ? 0 : 1;

    await db.promise().query(
      "UPDATE posts SET is_hidden = ? WHERE id = ?",
      [newHidden, postId]
    );
    res.json({ success: true, is_hidden: newHidden });
  } catch (err) {
    res.status(500).json({ error: "Gizleme/gösterme işlemi başarısız" });
  }
});

// Yeni kullanıcı ekleme (admin yetkisi gerektirir)
router.post('/users', authenticateToken, adminAuth, async (req, res) => {
  const { username, email, password, role } = req.body;

  if (!username || !email || !password || !role) {
    return res.status(400).json({ message: "Tüm alanlar zorunludur." });
  }

  try {
    // Kullanıcı adı benzersiz mi kontrol et
    const [existingUsers] = await db.promise().query(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );
    if (existingUsers.length > 0) {
      return res.status(400).json({ message: "Kullanıcı adı veya e-posta zaten kayıtlı." });
    }

    // Şifreyi hashle
    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Kullanıcıyı ekle
    await db.promise().query(
      'INSERT INTO users (username, email, password, role, created_at) VALUES (?, ?, ?, ?, NOW())',
      [username, email, hashedPassword, role]
    );

    res.status(201).json({ message: "Kullanıcı başarıyla eklendi." });
  } catch (err) {
    console.error("Kullanıcı ekleme hatası:", err);
    res.status(500).json({ message: "Kullanıcı eklenirken hata oluştu." });
  }
});

// Kullanıcıya e-posta gönder (SMTP ile)
router.post('/users/:id/mail', authenticateToken, adminAuth, async (req, res) => {
  const userId = req.params.id;
  const { subject, message } = req.body;

  if (!subject || !message) 
    return res.status(400).json({ error: "Eksik veri" });

  try {
    // Kullanıcı bilgisi
    const [[user]] = await db.promise().query(
      "SELECT email, username FROM users WHERE id = ?", [userId]
    );
    if (!user) return res.status(404).json({ error: "Kullanıcı bulunamadı" });

    // Nodemailer transporter (şifremi unuttumda kullandığın ile aynı)
    const nodemailer = require("nodemailer");
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // Mail şablonu — özelleştirilebilir!
    await transporter.sendMail({
      from: '"Temurok Forum" <smhsmh351@gmail.com>',
      to: user.email,
      subject: subject,
      html: `
        <div style="max-width:430px;margin:32px auto;padding:24px 28px;background:#f8faff;border-radius:16px;box-shadow:0 2px 16px #081f3720;font-family:Segoe UI,Arial,sans-serif;">
          <div style="text-align:center;margin-bottom:18px;">
            <img src="https://i.imgur.com/6Vi3RC1.png" alt="TForum Logo" style="width:100px;border-radius:50%;background:#ddeeff;"/>
          </div>
          <h2 style="color:#1760bf;font-weight:700;font-size:1.15rem;margin-bottom:9px;text-align:center;">
            ${subject}
          </h2>
          <div style="margin:12px 0 19px 0;color:#35506f;text-align:center;font-size:1.08rem;">
            Merhaba <b>${user.username}</b>,
            <br/><br/>
            ${message.replace(/\n/g, "<br>")}
          </div>
          <div style="margin-top:30px;font-size:1.07rem;color:#1760bf;text-align:center;">
            Temurok Forum Destek Ekibi
          </div>
        </div>
      `
    });

    // Kısa gecikme (kullanıcıya deneyim için, zorunlu değil)
    await new Promise(resolve => setTimeout(resolve, 350));

    res.json({ success: true, message: "E-posta gönderildi" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "E-posta gönderilemedi!" });
  }
});

// Kullanıcıyı yasakla veya yasağı kaldır (toggle)
router.put('/users/:id/ban-toggle', authenticateToken, adminAuth, async (req, res) => {
  const userId = req.params.id;
  try {
    // Mevcut status'u bul
    const [[user]] = await db.promise().query(
      'SELECT status FROM users WHERE id = ?', [userId]
    );
    if (!user) return res.status(404).json({ error: "Kullanıcı bulunamadı" });

    const newStatus = user.status === "banned" ? "active" : "banned";
    await db.promise().query(
      "UPDATE users SET status=? WHERE id=?",
      [newStatus, userId]
    );
    res.json({ success: true, status: newStatus });
  } catch (err) {
    res.status(500).json({ error: "İşlem başarısız" });
  }
});

// AYARLARI GETİR
router.get('/settings', authenticateToken, adminAuth, async (req, res) => {
  try {
    const [rows] = await db.promise().query('SELECT skey, svalue FROM settings');
    const settings = {};
    rows.forEach(r => {
      let val = r.svalue;
      if (val === "1" || val === "0") val = Number(val);
      if (val === "true" || val === "false") val = val === "true";
      settings[r.skey] = val;
    });
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: "Ayarlar çekilemedi" });
  }
});

// AYARLARI GÜNCELLE
router.put('/settings', authenticateToken, adminAuth, async (req, res) => {
  try {
    const updates = req.body;
    for (const [key, value] of Object.entries(updates)) {
      await db.promise().query(
        'UPDATE settings SET svalue=? WHERE skey=?',
        [String(value), key]
      );
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Ayarlar kaydedilemedi" });
  }
});

module.exports = router;