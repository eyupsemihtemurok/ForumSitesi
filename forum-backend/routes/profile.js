const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET;
const multer = require('multer');
const path = require('path');

// --- /api/online-users ---
router.get('/online-users', async (req, res, next) => {
  try {
    const [users] = await db.promise().query(`
      SELECT id, username, profile_image
      FROM users
      WHERE online_until > NOW()
      ORDER BY username ASC
    `);
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// --- /api/profile/:username GET ---
router.get('/:username', async (req, res, next) => {
  const username = req.params.username;
  try {
    const [users] = await db.promise().query(
      `SELECT
        id, username, email, profile_image, role, bio, created_at, last_active, online_until,
        twitter, github, instagram, discord,
        fullname, location, about, categories, birthdate, showBirthDay, showBirthYear, cover_image, newsAndUpdates
      FROM users WHERE username = ?`,
      [username]
    );

    if (!users.length) {
      return res.status(404).json({ error: "Kullanıcı bulunamadı." });
    }
    const user = users[0];

    const isOnline = user.online_until && new Date(user.online_until) > new Date();

    // İstatistikler
    const [statsArr] = await db.promise().query(`
      SELECT 
        (SELECT COUNT(*) FROM posts WHERE user_id = ?) AS topics,
        (SELECT COUNT(*) FROM comments WHERE user_id = ?) AS posts,
        (SELECT COUNT(*) FROM likes WHERE user_id = ?) AS likes
    `, [user.id, user.id, user.id]);

    const stats = statsArr[0];

    // Son 2 konu
    const [topicRows] = await db.promise().query(
      `SELECT title FROM posts WHERE user_id = ? ORDER BY created_at DESC LIMIT 2`,
      [user.id]
    );

    const [followersCountRows] = await db.promise().query(
      'SELECT COUNT(*) AS followers FROM follows WHERE followed_id = ?',
      [user.id]
    );
    const followersCount = followersCountRows[0]?.followers || 0;

    res.json({
      username: user.username,
      email: user.email,
      avatar: user.profile_image,
      role: user.role,
      bio: user.bio,
      joinDate: user.created_at,
      lastActive: user.last_active,
      isOnline,
      stats: {
        topics: stats.topics,
        posts: stats.posts,
        likes: stats.likes,
        followers: followersCount,
      },
      socials: {
        twitter: user.twitter,
        github: user.github,
        instagram: user.instagram,
        discord: user.discord,
      },
      fullname: user.fullname,
      location: user.location,
      about: user.about,
      categories: user.categories,
      birthdate: user.birthdate,
      showBirthDay: !!user.showBirthDay,
      showBirthYear: !!user.showBirthYear,
      cover_image: user.cover_image,
      newsAndUpdates: !!user.newsAndUpdates,
      recentTopics: topicRows.map(row => row.title),
      email_updates: !!user.email_updates,
      marketing_emails: !!user.marketing_emails,
      weekly_digest: !!user.weekly_digest,
      browser_push: !!user.browser_push,
      mobile_push: !!user.mobile_push,
    });

  } catch (err) {
    next(err);
  }
});

// /api/profile/change-password
router.put('/change-password', authMiddleware, async (req, res) => {
  const userId = req.user.id;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Lütfen mevcut ve yeni şifrenizi girin." });
  }

  // Kullanıcının mevcut şifresini bul
  const [users] = await db.promise().query("SELECT password FROM users WHERE id=?", [userId]);
  if (!users.length) return res.status(404).json({ message: "Kullanıcı bulunamadı." });

  const isMatch = await bcrypt.compare(currentPassword, users[0].password);
  if (!isMatch) return res.status(401).json({ message: "Mevcut şifreniz yanlış." });

  // Yeni şifreyi hashle ve kaydet
  const hash = await bcrypt.hash(newPassword, 10);
  await db.promise().query("UPDATE users SET password=? WHERE id=?", [hash, userId]);

  res.json({ message: "Şifreniz başarıyla değiştirildi." });
});

// --- Profil güncelleme endpoint ---
router.put('/:username', authMiddleware, async (req, res) => {
  const { username } = req.params;
  const {
    username: newUsername,
    email,
    bio,
    twitter,
    github,
    instagram,
    discord,
    profile_image,
    fullname,
    location,
    about,
    categories,
    birthdate,
    showBirthDay,
    showBirthYear,
    cover_image,
    newsAndUpdates,
    email_updates,
    marketing_emails,
    weekly_digest,
    browser_push,
    mobile_push,
    currentPassword
  } = req.body;

  if (username !== req.user.username) {
    return res.status(403).json({ message: 'Sadece kendi profilinizi düzenleyebilirsiniz.' });
  }

  try {
    if (!currentPassword) {
      return res.status(400).json({ message: "Lütfen mevcut şifrenizi girin." });
    }
    
    // Profil fotoğrafı ve şifre birlikte çekilecek!
    const [users] = await db.promise().query("SELECT password, profile_image FROM users WHERE username=?", [username]);
    if (!users.length) return res.status(404).json({ message: "Kullanıcı bulunamadı." });

    const hash = users[0].password;
    const isMatch = await bcrypt.compare(currentPassword, hash);
    if (!isMatch) {
      return res.status(401).json({ message: "Şifre hatalı, işlem yapılamadı." });
    }

    // Kullanıcı adı ve email benzersiz mi kontrol et
    if (newUsername && newUsername !== username) {
      const [userRows] = await db.promise().query(
        "SELECT id FROM users WHERE username=? AND username!=?",
        [newUsername, username]
      );
      if (userRows.length > 0) {
        return res.status(400).json({ message: "Bu kullanıcı adı zaten kullanılıyor." });
      }
    }
    if (email) {
      const [mailRows] = await db.promise().query(
        "SELECT id FROM users WHERE email=? AND username!=?",
        [email, username]
      );
      if (mailRows.length > 0) {
        return res.status(400).json({ message: "Bu e-posta zaten kayıtlı." });
      }
    }

    // Profil fotoğrafı değişmemişse, eskisini kullan
    let finalProfileImage = profile_image;
    if (finalProfileImage === undefined || finalProfileImage === null || finalProfileImage === "") {
      finalProfileImage = users[0].profile_image;
    }

    // Dinamik alan güncelle
    const fields = [];
    const values = [];
    if (newUsername)        { fields.push("username=?"); values.push(newUsername); }
    if (email)              { fields.push("email=?");    values.push(email); }
    if (bio !== undefined)        { fields.push("bio=?");      values.push(bio); }
    if (twitter !== undefined)    { fields.push("twitter=?");  values.push(twitter); }
    if (github !== undefined)     { fields.push("github=?");   values.push(github); }
    if (instagram !== undefined)  { fields.push("instagram=?");values.push(instagram); }
    if (discord !== undefined)    { fields.push("discord=?");  values.push(discord); }
    if (finalProfileImage !== undefined) { fields.push("profile_image=?"); values.push(finalProfileImage); }
    if (fullname !== undefined)    { fields.push("fullname=?"); values.push(fullname); }
    if (location !== undefined)    { fields.push("location=?"); values.push(location); }
    if (about !== undefined)       { fields.push("about=?"); values.push(about); }
    if (categories !== undefined)  { fields.push("categories=?"); values.push(categories); }
    if (birthdate !== undefined)   { fields.push("birthdate=?"); values.push(birthdate); }
    if (showBirthDay !== undefined){ fields.push("showBirthDay=?"); values.push(showBirthDay); }
    if (showBirthYear !== undefined){ fields.push("showBirthYear=?"); values.push(showBirthYear); }
    if (cover_image !== undefined) { fields.push("cover_image=?"); values.push(cover_image); }
    if (newsAndUpdates !== undefined) { fields.push("newsAndUpdates=?"); values.push(newsAndUpdates); }
    if (email_updates !== undefined) { fields.push("email_updates=?"); values.push(email_updates); }
    if (marketing_emails !== undefined) { fields.push("marketing_emails=?"); values.push(marketing_emails); }
    if (weekly_digest !== undefined) { fields.push("weekly_digest=?"); values.push(weekly_digest); }
    if (browser_push !== undefined) { fields.push("browser_push=?"); values.push(browser_push); }
    if (mobile_push !== undefined) { fields.push("mobile_push=?"); values.push(mobile_push); }

    if (fields.length === 0) {
      return res.json({ message: "Güncellenecek bilgi yok." });
    }
    values.push(username);

    await db.promise().query(
      `UPDATE users SET ${fields.join(', ')} WHERE username=?`,
      values
    );

    // Yeni token vs için tekrar user çek
    const updatedUsername = newUsername || username;
    const [userRows] = await db.promise().query("SELECT * FROM users WHERE username=?", [updatedUsername]);
    if (!userRows.length) {
      return res.status(500).json({ message: "Kullanıcı güncellendi ama tekrar çekilemedi! Bir sorun oluştu." });
    }
    const updatedUser = userRows[0];
    const userPayload = {
      id: updatedUser.id,
      username: updatedUser.username,
      email: updatedUser.email,
      role: updatedUser.role,
      profile_image: updatedUser.profile_image
    };
    const newAccessToken = jwt.sign(userPayload, process.env.JWT_SECRET, { expiresIn: '2h' });

    res.json({
      message: "Profil başarıyla güncellendi.",
      accessToken: newAccessToken,
      user: userPayload
    });

  } catch (err) {
    console.error("Profil güncelleme hatası:", err);
    res.status(500).json({ message: "Bir hata oluştu.", error: err.message });
  }
});

// --- Çevrimiçi güncelleme ---
router.post('/:username/online', async (req, res, next) => {
  const username = req.params.username;
  try {
    const expires = new Date(Date.now() + 30 * 1000);
    await db.promise().query(
      'UPDATE users SET online_until = ? WHERE username = ?',
      [expires, username]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Fotoğrafları 'uploads/profile_images' Klasörüne Atma ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/profile_images');
  },
  filename: function (req, file, cb) {
    // Dosya ismi: username_timestamp.ext
    const ext = path.extname(file.originalname);
    cb(null, req.params.username + '_' + Date.now() + ext);
  }
});
const upload = multer({ storage: storage });

// --- Profil Fotoğrafı Yükleme ---
router.post('/:username/upload-avatar', authMiddleware, upload.single('profile_image'), async (req, res) => {
  const { username } = req.params;

  if (!req.file) {
    return res.status(400).json({ message: 'Dosya gönderilmedi.' });
  }

  // Sadece kendi profilini değiştirsin
  if (username !== req.user.username) {
    return res.status(403).json({ message: 'Sadece kendi profilinizi güncelleyebilirsiniz.' });
  }

  // Dosya yolu (frontend'de /uploads/profile_images/... olarak kullanılabilir)
  const filePath = `uploads/profile_images/${req.file.filename}`;

  // DB'de güncelle
  try {
    await db.promise().query(
      "UPDATE users SET profile_image=? WHERE username=?",
      [filePath, username]
    );
    res.json({ message: 'Profil fotoğrafı yüklendi.', path: filePath });
  } catch (err) {
    res.status(500).json({ message: 'DB güncellenemedi.', error: err.message });
  }
});

// Mesajları Listele
router.get('/:username/profile-messages', async (req, res, next) => {
  const { username } = req.params;
  try {
    // Önce username'den user_id bulalım
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }
    const userId = users[0].id;

    // Mesajları user_id ve author_id ile çekelim, author bilgileri için join yapalım
    const [messages] = await db.promise().query(
      `SELECT 
          pm.id,
          pm.text,
          pm.created_at,
          a.username AS author,
          a.profile_image AS avatar
       FROM profile_messages pm
       LEFT JOIN users a ON pm.author_id = a.id
       WHERE pm.user_id = ?
       ORDER BY pm.created_at DESC
       LIMIT 20`,
      [userId]
    );
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

// Mesaj Yaz
router.post('/:username/profile-messages', authMiddleware, async (req, res, next) => {
  const { username } = req.params;
  const { text } = req.body;
  const authorId = req.user.id;

  if (!text || !text.trim()) {
    return res.status(400).json({ message: "Mesaj boş olamaz." });
  }

  try {
    // user_id için username'den id bul
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: "Profil bulunamadı." });
    }
    const userId = users[0].id;

    // Mesajı ekle
    await db.promise().query(
      `INSERT INTO profile_messages (user_id, author_id, text) VALUES (?, ?, ?)`,
      [userId, authorId, text]
    );

    // Son eklenen mesajı çek (author bilgisiyle)
    const [rows] = await db.promise().query(
      `SELECT 
         pm.id, 
         pm.text, 
         pm.created_at, 
         a.username AS author, 
         a.profile_image AS avatar
       FROM profile_messages pm
       LEFT JOIN users a ON pm.author_id = a.id
       WHERE pm.user_id = ?
       ORDER BY pm.created_at DESC
       LIMIT 1`,
      [userId]
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// Profil aktiviteleri (postlar ve yorumlar birleştiriliyor)
router.get('/:username/activities', async (req, res, next) => {
  try {
    // Doğru alanları seçiyoruz
    const [users] = await db.promise().query(
      'SELECT id, username, profile_image FROM users WHERE username = ?',
      [req.params.username]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: "Kullanıcı bulunamadı." });
    }
    const user = users[0];

    // Post aktiviteleri
    const [posts] = await db.promise().query(
      `SELECT
          'post' AS type,
          p.id AS post_id,
          NULL AS comment_id,
          p.title AS post_title,
          LEFT(p.content, 160) AS post_excerpt,
          c.name AS category,
          p.created_at
        FROM posts p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.user_id = ?
      `,
      [user.id]
    );

    // Yorum aktiviteleri
    const [comments] = await db.promise().query(
      `SELECT
          'comment' AS type,
          p.id AS post_id,
          cm.id AS comment_id,
          p.title AS post_title,
          LEFT(cm.comment, 160) AS comment_text,
          c.name AS category,
          cm.created_at
        FROM comments cm
        JOIN posts p ON cm.post_id = p.id
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE cm.user_id = ?
      `,
      [user.id]
    );

    // Birleştir, tarihe göre sırala
    const activities = [...posts, ...comments]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(a => ({
        ...a,
        username: user.username,
        user_avatar: user.profile_image, // DÜZELTİLDİ!
      }));

    res.json(activities);
  } catch (err) {
    console.error('DB error:', err);
    next(err);
  }
});

// Kullanıcının yazdığı tüm postlar ve yorumlar
router.get('/:username/messages', async (req, res, next) => {
  try {
    // 1. Username'den user_id bul
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?',
      [req.params.username]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }
    const userId = users[0].id;

    // 2. Postlarını ve yorumlarını çek
    const [posts] = await db.promise().query(
      `SELECT 'post' AS type, p.id, p.title, p.content, p.created_at, c.name AS category
       FROM posts p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`,
      [userId]
    );

    const [comments] = await db.promise().query(
      `SELECT 'comment' AS type, cm.id, cm.comment AS content, cm.created_at, p.title AS post_title, c.name AS category
       FROM comments cm
       JOIN posts p ON cm.post_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE cm.user_id = ?
       ORDER BY cm.created_at DESC`,
      [userId]
    );

    // 3. Postlar ve yorumları birleştir, tarihe göre sırala
    const allMessages = [...posts, ...comments].sort((a, b) =>
      new Date(b.created_at) - new Date(a.created_at)
    );

    res.json(allMessages);

  } catch (err) {
    console.error("DB error:", err);
    next(err);
  }
});

// Profil mesaj kategorileri
router.get('/:username/message-categories', async (req, res, next) => {
  try {
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?', 
      [req.params.username]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }
    const userId = users[0].id;

    const [rows] = await db.promise().query(
      `SELECT 
         c.name AS forum,
         COUNT(DISTINCT p.id) AS topics,
         COUNT(cm.id) AS messages
       FROM posts p
       JOIN categories c ON p.category_id = c.id
       LEFT JOIN comments cm ON cm.post_id = p.id
       WHERE p.user_id = ?
       GROUP BY c.name
       ORDER BY topics DESC`,
      [userId]
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Profil mesajı silme endpoint'i
router.delete('/:username/profile-messages/:id', authMiddleware, async (req, res) => {
  const { username, id } = req.params;
  const authUser = req.user;

  try {
    // Önce user_id bul
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: "Kullanıcı bulunamadı." });
    }
    const userId = users[0].id;

    // Mesajı bul (user_id ve mesaj id ile)
    const [rows] = await db.promise().query(
      'SELECT * FROM profile_messages WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Profil mesajı bulunamadı." });
    }

    const message = rows[0];

    // Sadece mesajın sahibi (author_id) silebilir
    if (message.author_id !== authUser.id) {
      return res.status(403).json({ message: "Bu mesajı silme yetkiniz yok." });
    }

    await db.promise().query('DELETE FROM profile_messages WHERE id = ?', [id]);
    res.json({ message: "Profil mesajı başarıyla silindi." });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Sunucu hatası." });
  }
});

// Mesaj güncelleme (edit)
router.put('/:username/profile-messages/:id', authMiddleware, async (req, res) => {
  const { username, id } = req.params;
  const { text } = req.body;
  const authUser = req.user;

  if (!text || !text.trim()) {
    return res.status(400).json({ message: "Mesaj boş olamaz." });
  }

  try {
    // user_id’yi bul
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: "Kullanıcı bulunamadı." });
    }
    const userId = users[0].id;

    // Mesajı bul
    const [rows] = await db.promise().query(
      'SELECT * FROM profile_messages WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Profil mesajı bulunamadı." });
    }

    const message = rows[0];
    // Sadece author_id (mesajı yazan kişi) güncelleyebilir
    if (message.author_id !== authUser.id) {
      return res.status(403).json({ message: "Bu mesajı düzenleme yetkiniz yok." });
    }

    await db.promise().query(
      'UPDATE profile_messages SET text = ? WHERE id = ?',
      [text, id]
    );

    res.json({ message: "Profil mesajı başarıyla güncellendi." });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Sunucu hatası." });
  }
});

// TAKİP ET
router.post('/:username/follow', authMiddleware, async (req, res, next) => {
  const follower_id = req.user.id;
  const followed_username = req.params.username;

  // Takip edilen kişinin id'sini bul
  const [users] = await db.promise().query('SELECT id FROM users WHERE username = ?', [followed_username]);
  if (!users.length) return res.status(404).json({ message: "Takip edilecek kullanıcı bulunamadı." });

  const followed_id = users[0].id;
  if (follower_id == followed_id) return res.status(400).json({ message: "Kendini takip edemezsin." });

  // Daha önce takip etmiş mi kontrol et
  const [rows] = await db.promise().query(
    'SELECT * FROM follows WHERE follower_id = ? AND followed_id = ?', [follower_id, followed_id]
  );
  if (rows.length) return res.status(409).json({ message: "Zaten takiptesin." });

  await db.promise().query(
    'INSERT INTO follows (follower_id, followed_id) VALUES (?, ?)', [follower_id, followed_id]
  );
  res.status(201).json({ message: "Takip edildi." });
});

// TAKİPTEN ÇIK
router.delete('/:username/unfollow', authMiddleware, async (req, res, next) => {
  const follower_id = req.user.id;
  const followed_username = req.params.username;

  const [users] = await db.promise().query('SELECT id FROM users WHERE username = ?', [followed_username]);
  if (!users.length) return res.status(404).json({ message: "Kullanıcı bulunamadı." });

  const followed_id = users[0].id;

  const [result] = await db.promise().query(
    'DELETE FROM follows WHERE follower_id = ? AND followed_id = ?', [follower_id, followed_id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ message: "Takip kaydı bulunamadı." });

  res.json({ message: "Takipten çıkıldı." });
});

// TAKİP EDİYOR MUSUN?
router.get('/:username/is-following', authMiddleware, async (req, res, next) => {
  const follower_id = req.user.id;
  const followed_username = req.params.username;

  const [users] = await db.promise().query('SELECT id FROM users WHERE username = ?', [followed_username]);
  if (!users.length) return res.status(404).json({ message: "Kullanıcı bulunamadı." });

  const followed_id = users[0].id;
  const [rows] = await db.promise().query(
    'SELECT 1 FROM follows WHERE follower_id = ? AND followed_id = ?', [follower_id, followed_id]
  );
  res.json({ following: rows.length > 0 });
});

// Ben onu engelledim mi?
router.get('/:username/is-blocked', authMiddleware, async (req, res) => {
  try {
    const myId = req.user.id; // Giriş yapan kişinin id'si (ben)
    const targetUsername = req.params.username; // Kontrol edilen username (o)

    // Username'den id bul
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?',
      [targetUsername]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: "Kullanıcı bulunamadı." });
    }
    const targetId = users[0].id;

    // Ben onu engellemiş miyim?
    const [rows] = await db.promise().query(
      'SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?',
      [myId, targetId]
    );

    res.json({ blocked: rows.length > 0 });
  } catch (err) {
    res.status(500).json({ message: "Sunucu hatası." });
  }
});

// O beni engelledi mi?
router.get('/:username/has-blocked-me', authMiddleware, async (req, res) => {
  try {
    const myId = req.user.id; // Giriş yapan kişinin id'si (ben)
    const targetUsername = req.params.username; // Kontrol edilen username (o)

    // Username'den id bul
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?',
      [targetUsername]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: "Kullanıcı bulunamadı." });
    }
    const targetId = users[0].id;

    // O beni engellemiş mi?
    const [rows] = await db.promise().query(
      'SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?',
      [targetId, myId]
    );

    res.json({ hasBlockedMe: rows.length > 0 });
  } catch (err) {
    res.status(500).json({ message: "Sunucu hatası." });
  }
});

// ENGELİ KALDIR (UNBLOCK)
router.delete('/:username/unblock', authMiddleware, async (req, res) => {
  try {
    const blockerId = req.user.id;
    const blockedUsername = req.params.username;

    // Engellenen kişinin ID'sini bul
    const [users] = await db.promise().query(
      'SELECT id FROM users WHERE username = ?',
      [blockedUsername]
    );
    if (!users.length) {
      return res.status(404).json({ message: "Kullanıcı bulunamadı." });
    }
    const blockedId = users[0].id;

    // Engeli kaldır
    const [result] = await db.promise().query(
      'DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?',
      [blockerId, blockedId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Engel kaydı bulunamadı." });
    }

    return res.json({ message: "Engel başarıyla kaldırıldı." });
  } catch (err) {
    console.error("Unblock Hatası:", err);
    return res.status(500).json({ message: "Sunucu hatası." });
  }
});

// ENGELLE
router.post('/:username/block', authMiddleware, async (req, res, next) => {
  const blocker_id = req.user.id;
  const blocked_username = req.params.username;

  const [users] = await db.promise().query('SELECT id FROM users WHERE username = ?', [blocked_username]);
  if (!users.length) return res.status(404).json({ message: "Engellenecek kullanıcı bulunamadı." });

  const blocked_id = users[0].id;
  if (blocker_id == blocked_id) return res.status(400).json({ message: "Kendini engelleyemezsin." });

  // Daha önce engellemiş mi?
  const [rows] = await db.promise().query(
    'SELECT * FROM blocks WHERE blocker_id = ? AND blocked_id = ?', [blocker_id, blocked_id]
  );
  if (rows.length) return res.status(409).json({ message: "Zaten engellenmiş." });

  await db.promise().query(
    'INSERT INTO blocks (blocker_id, blocked_id) VALUES (?, ?)', [blocker_id, blocked_id]
  );
  res.status(201).json({ message: "Kullanıcı engellendi." });
});

module.exports = router;