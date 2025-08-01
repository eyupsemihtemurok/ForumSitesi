const express = require('express');                    // Express framework'ü içe aktarılır
const router = express.Router();                       // Yeni bir router oluşturulur
const bcrypt = require('bcrypt');                      // Şifreleri hashlemek için bcrypt modülü
const jwt = require('jsonwebtoken');                   // JWT (JSON Web Token) ile token üretme
const rateLimit = require('express-rate-limit');       // Rate limiting için
const db = require('../db');                           // Veritabanı bağlantısı
const crypto = require("crypto");
const nodemailer = require("nodemailer");
require('dotenv').config();                            // .env dosyasından ortam değişkenlerini okur
const axios = require('axios');

// Kayıt için rate limiter (örneğin 5 dakikada max 10 kayıt isteği)
const registerLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 dakika
    max: 10, // maksimum 10 istek
    message: { message: 'Çok fazla kayıt denemesi, lütfen 5 dakika sonra tekrar deneyin.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Login için rate limiter
const loginLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 dakika
    max: 5, // max 5 istek
    message: { message: 'Çok fazla giriş denemesi, lütfen 5 dakika sonra tekrar deneyin.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Şifremi unuttum için limiter
const forgotLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 dakika (300.000 ms)
  max: 5,
  message: { message: "Çok fazla istek! Lütfen sonra tekrar deneyin." }
});

// Kayıt ol endpoint'i (rate limiter middleware olarak eklendi)
router.post('/register', registerLimiter, async (req, res, next) => {
  const { username, email, password, captcha } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Tüm alanlar zorunlu.' });
  }

  // reCAPTCHA kontrolü
  if (process.env.ENABLE_CAPTCHA === "true") {
    if (!captcha) return res.status(400).json({ message: "Captcha doğrulanmadı." });

    try {
      const verifyURL = `https://www.google.com/recaptcha/api/siteverify`;
      const params = new URLSearchParams();
      params.append("secret", process.env.RECAPTCHA_SECRET);
      params.append("response", captcha);

      const { data } = await axios.post(verifyURL, params);

      if (!data.success) {
        return res.status(400).json({ message: "Captcha doğrulanamadı." });
      }
    } catch (e) {
      return res.status(500).json({ message: "Captcha servisine erişilemedi." });
    }
  }

  try {
    // Email ve kullanıcı adı kontrolü
    const [rows] = await db.promise().query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length > 0) {
      return res.status(400).json({ message: 'Bu email zaten kayıtlı.' });
    }

    const [usernameRows] = await db.promise().query('SELECT * FROM users WHERE username = ?', [username]);
    if (usernameRows.length > 0) {
      return res.status(400).json({ message: 'Bu kullanıcı adı zaten alınmış.' });
    }

    // Şifreyi hashle
    const hashedPassword = await bcrypt.hash(password, 10);

    // Kullanıcıyı ekle (sadece username, email, password)
    await db.promise().query(
      `INSERT INTO users (username, email, password) VALUES (?, ?, ?)`,
      [username, email, hashedPassword]
    );

    res.status(201).json({ message: 'Kayıt başarılı!' });

  } catch (err) {
    console.error("Kayıt sırasında hata:", err);
    next(err);
  }
});

// Giriş endpoint'i (rate limiter middleware eklendi)
router.post('/login', async (req, res, next) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Kullanıcı adı ve şifre zorunlu.' });
  }

  try {
    const [rows] = await db.promise().query('SELECT * FROM users WHERE username = ?', [username]);
    if (rows.length === 0) {
      return res.status(400).json({ message: 'Kullanıcı bulunamadı.' });
    }

    const user = rows[0];

    if (user.status === 'banned') {
      return res.status(403).json({ message: 'Bu hesap yasaklandı. Giriş yapamazsınız.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(400).json({ message: 'Şifre yanlış.' });
    }

    const accessToken = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );
    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    await db.promise().query(
      'UPDATE users SET refreshToken = ? WHERE id = ?',
      [refreshToken, user.id]
    );
    await db.promise().query(
      "UPDATE users SET last_active = NOW() WHERE id = ?",
      [user.id]
    );

    res.json({
      message: 'Giriş başarılı!',
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        profile_image: user.profile_image
      }
    });

  } catch (err) {
    next(err);
  }
});

// Refresh token ile yeni access token alma
router.post('/refresh', async (req, res, next) => {
    const { refreshToken } = req.body;

    // Refresh token gönderilmiş mi?
    if (!refreshToken) {
        return res.status(400).json({ message: 'Refresh token gerekli.' });
    }

    try {
        // Refresh token veritabanında kayıtlı mı?
        const [rows] = await db.promise().query('SELECT * FROM users WHERE refreshToken = ?', [refreshToken]);
        if (rows.length === 0) {
            return res.status(403).json({ message: 'Geçersiz refresh token.' });
        }

        const user = rows[0];

        // Refresh token geçerli mi? (JWT doğrulama)
        jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, decoded) => {
            if (err || decoded.id !== user.id) {
                return res.status(403).json({ message: 'Geçersiz veya süresi dolmuş refresh token.' });
            }

            // Yeni access token oluştur
            const newAccessToken = jwt.sign(
                { id: user.id, username: user.username, role: user.role },
                process.env.JWT_SECRET,
                { expiresIn: '1d' }
            );

            res.json({ accessToken: newAccessToken });
        });

    } catch (err) {
        next(err);
    }
});

// Logout endpoint'i — refresh token'ı siler
router.post('/logout', async (req, res, next) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(400).json({ message: 'Refresh token gerekli.' });
    }

    try {
        // Refresh token veritabanında var mı kontrol et
        const [rows] = await db.promise().query('SELECT * FROM users WHERE refreshToken = ?', [refreshToken]);
        if (rows.length === 0) {
            return res.status(204).json({ message: 'Kullanıcı zaten çıkış yapmış.' });
        }

        // Refresh token'ı sil
        await db.promise().query('UPDATE users SET refreshToken = NULL WHERE refreshToken = ?', [refreshToken]);

        res.status(200).json({ message: 'Çıkış başarılı.' });

    } catch (err) {
        next(err);
    }
});

// Şifremi unuttum isteği
router.post('/forgot-password', forgotLimiter, async (req, res) => {
    const { email } = req.body;
    const [users] = await db.promise().query('SELECT * FROM users WHERE email = ?', [email]);
    // Güvenlik için her zaman aynı mesajı dön
    if (users.length === 0)
        return res.json({ message: "Şifre sıfırlama kodu e-posta adresinize gönderildi." });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expire = new Date(Date.now() + 1000 * 60 * 10);

    const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: true,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
    });

    await db.promise().query(
        'UPDATE users SET reset_token=?, reset_token_expire=? WHERE email=?',
        [code, expire, email]
    );

    try {
        await transporter.sendMail({
            from: '"Temurok Forum" <smhsmh351@gmail.com>',
            to: email,
            subject: "Şifre Sıfırlama Kodu",
            html: `
                <div style="max-width:430px;margin:32px auto;padding:24px 28px;background:#f8faff;border-radius:16px;box-shadow:0 2px 16px #081f3720;font-family:Segoe UI,Arial,sans-serif;">
                <div style="text-align:center;margin-bottom:18px;">
                    <img src="https://i.imgur.com/6Vi3RC1.png" alt="TForum Logo" style="width:100px;border-radius:50%;background:#ddeeff;"/>
                </div>
                <h2 style="color:#1760bf;font-weight:700;font-size:1.28rem;margin-bottom:6px;text-align:center;">Şifre Sıfırlama Kodu</h2>
                <div style="margin:12px 0 19px 0;color:#35506f;text-align:center;font-size:1.08rem;">
                    Merhaba,<br>
                    Şifrenizi sıfırlamak için aşağıdaki 6 haneli kodu kullanın:
                </div>
                <div style="background:#e8f0fd;border-radius:10px;padding:15px;text-align:center;font-size:1.6rem;letter-spacing:0.15em;color:#0742F2;font-weight:700;box-shadow:0 1px 7px #2974fa14;">
                    ${code}
                </div>
                <div style="margin:22px 0 10px 0;text-align:center;color:#888;font-size:1.04rem;">
                    <b>Kod yalnızca 10 dakika geçerlidir.</b>
                </div>
                <div style="margin-top:28px;font-size:0.97rem;color:#abb8c7;text-align:center;">
                    Eğer bu isteği siz yapmadıysanız, bu e-postayı dikkate almayın.
                </div>
                <div style="margin-top:22px;font-size:1.1rem;color:#1760bf;text-align:center;">
                    Temurok Forum Destek Ekibi
                </div>
                </div>
            `
        });
        await new Promise(resolve => setTimeout(resolve, 500));
        res.json({ message: "Şifre sıfırlama kodu e-posta adresinize gönderildi." });
    } catch (err) {
        res.status(500).json({ message: "Mail gönderilemedi!" });
    }
});

// Şifreyi Değiştirme
router.post("/reset-password", async (req, res) => {
  const { email, code, password } = req.body;

  const [users] = await db.promise().query(
    "SELECT * FROM users WHERE email=? AND reset_token=? AND reset_token_expire > NOW()",
    [email, code]
  );
  if (users.length === 0)
    return res.status(400).json({ message: "Kod yanlış veya süresi dolmuş." });

  // Şifre hashle
  const bcrypt = require("bcrypt");
  const hashed = await bcrypt.hash(password, 10);

  await db.promise().query(
    "UPDATE users SET password=?, reset_token=NULL, reset_token_expire=NULL WHERE id=?",
    [hashed, users[0].id]
  );

  res.json({ message: "Şifre güncellendi." });
});

// Herkese açık ayarları getir
router.get('/settings/public', async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      "SELECT skey, svalue FROM settings WHERE skey IN ('register_enabled', 'enable_captcha', 'email_verify')"
    );
    const settings = {};
    rows.forEach(r => {
      let val = r.svalue;
      if (val === "1" || val === "true") val = true;
      else if (val === "0" || val === "false") val = false;
      settings[r.skey] = val;
    });
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: "Ayarlar çekilemedi" });
  }
});

module.exports = router;
