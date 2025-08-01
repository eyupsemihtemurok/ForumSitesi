const express = require('express');
const router = express.Router();
const db = require('../db');
const jwt = require('jsonwebtoken');

// === JWT token doğrulama middleware'i ===
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Token bulunamadı' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Token geçersiz' });
        }
        req.user = user;
        next();
    });
}

// === Rapor nedenlerini (sebep listesi) döndürür. Giriş yapmış herkes erişebilir. ===
router.get('/reasons', authenticateToken, async (req, res, next) => {
    try {
        const [reasons] = await db.promise().query('SELECT id, name FROM report_reasons');
        res.json(reasons);
    } catch (err) {
        next(err);
    }
});

// === Tüm yorum raporlarını getirir. Sadece admin erişebilir. ===
router.get('/comments', authenticateToken, async (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Yetkiniz yok.' });
    }
    try {
        const [reports] = await db.promise().query(`
            SELECT comment_reports.id, comment_reports.comment_id, comment_reports.user_id, comment_reports.reason_id, 
                   comment_reports.detail, comment_reports.created_at,
                   users.username, comments.content AS comment_content, report_reasons.name AS reason_name
            FROM comment_reports
            JOIN users ON comment_reports.user_id = users.id
            JOIN comments ON comment_reports.comment_id = comments.id
            JOIN report_reasons ON comment_reports.reason_id = report_reasons.id
            ORDER BY comment_reports.created_at DESC
        `);
        res.json(reports);
    } catch (err) {
        next(err);
    }
});

// === Tüm profil mesajı raporlarını getirir. Sadece admin erişebilir. ===
router.get('/profile-messages', authenticateToken, async (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Yetkiniz yok.' });
    }
    try {
        const [reports] = await db.promise().query(`
            SELECT pmr.id, pmr.profile_message_id, pmr.user_id, pmr.reason_id, pmr.detail, pmr.created_at,
                   users.username, profile_messages.text AS message_text, report_reasons.name AS reason_name
            FROM profile_message_reports pmr
            JOIN users ON pmr.user_id = users.id
            JOIN profile_messages ON pmr.profile_message_id = profile_messages.id
            JOIN report_reasons ON pmr.reason_id = report_reasons.id
            ORDER BY pmr.created_at DESC
        `);
        res.json(reports);
    } catch (err) {
        next(err);
    }
});

// === Belirli bir yoruma ait raporları getirir. Sadece admin erişebilir. ===
router.get('/comments/:commentId', authenticateToken, async (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Yetkiniz yok.' });
    }
    const commentId = req.params.commentId;
    try {
        const [reports] = await db.promise().query(`
            SELECT comment_reports.id, comment_reports.detail, comment_reports.created_at,
                   users.username, report_reasons.name AS reason_name, comments.comment AS comment_comment
            FROM comment_reports
            JOIN users ON comment_reports.user_id = users.id
            JOIN comments ON comment_reports.comment_id = comments.id
            JOIN report_reasons ON comment_reports.reason_id = report_reasons.id
            WHERE comment_reports.comment_id = ?
            ORDER BY comment_reports.created_at DESC
        `, [commentId]);
        res.json(reports);
    } catch (err) {
        next(err);
    }
});

// === Belirli bir profil mesajına ait raporları getirir. Sadece admin erişebilir. ===
router.get('/profile-messages/:messageId', authenticateToken, async (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Yetkiniz yok.' });
    }
    const messageId = req.params.messageId;
    try {
        const [reports] = await db.promise().query(`
            SELECT pmr.id, pmr.detail, pmr.created_at,
                   users.username, report_reasons.name AS reason_name, profile_messages.text AS message_text
            FROM profile_message_reports pmr
            JOIN users ON pmr.user_id = users.id
            JOIN profile_messages ON pmr.profile_message_id = profile_messages.id
            JOIN report_reasons ON pmr.reason_id = report_reasons.id
            WHERE pmr.profile_message_id = ?
            ORDER BY pmr.created_at DESC
        `, [messageId]);
        res.json(reports);
    } catch (err) {
        next(err);
    }
});

// === Belirli bir posta (konuya) ait raporları getirir. Sadece admin erişebilir. ===
router.get('/:postId', authenticateToken, async (req, res, next) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Yetkiniz yok.' });
        }
        const postId = req.params.postId;
        const [reports] = await db.promise().query(`
            SELECT reports.id, reports.detail, reports.created_at, users.username, report_reasons.name AS reason_name
            FROM reports
            JOIN users ON reports.user_id = users.id
            JOIN report_reasons ON reports.reason_id = report_reasons.id
            WHERE reports.post_id = ?
            ORDER BY reports.created_at DESC
        `, [postId]);
        res.json(reports);
    } catch (err) {
        next(err);
    }
});

// === Bir yorumu raporlar (yeni kayıt oluşturur). Giriş yapmış herkes erişebilir. ===
router.post('/comments/:commentId', authenticateToken, async (req, res, next) => {
    const user_id = req.user.id;
    const comment_id = req.params.commentId;
    const { reason_id, detail } = req.body;
    if (!reason_id) {
        return res.status(400).json({ message: 'Rapor nedeni seçilmelidir.' });
    }
    try {
        const [existing] = await db.promise().query(
            'SELECT * FROM comment_reports WHERE user_id = ? AND comment_id = ?',
            [user_id, comment_id]
        );
        if (existing.length > 0) {
            return res.status(409).json({ message: 'Bu yorumu zaten raporladınız.' });
        }
        await db.promise().query(
            'INSERT INTO comment_reports (user_id, comment_id, reason_id, detail) VALUES (?, ?, ?, ?)',
            [user_id, comment_id, reason_id, detail || null]
        );
        res.status(201).json({ message: 'Yorum başarıyla raporlandı.' });
    } catch (err) {
        next(err);
    }
});

// === Bir profil mesajını raporlar (yeni kayıt oluşturur). Giriş yapmış herkes erişebilir. ===
router.post('/profile-messages/:messageId', authenticateToken, async (req, res, next) => {
    const user_id = req.user.id;
    const message_id = req.params.messageId;
    const { reason_id, detail } = req.body;
    if (!reason_id) {
        return res.status(400).json({ message: 'Rapor nedeni seçilmelidir.' });
    }
    try {
        const [existing] = await db.promise().query(
            'SELECT * FROM profile_message_reports WHERE user_id = ? AND profile_message_id = ?',
            [user_id, message_id]
        );
        if (existing.length > 0) {
            return res.status(409).json({ message: 'Bu mesajı zaten raporladınız.' });
        }
        await db.promise().query(
            'INSERT INTO profile_message_reports (user_id, profile_message_id, reason_id, detail) VALUES (?, ?, ?, ?)',
            [user_id, message_id, reason_id, detail || null]
        );
        res.status(201).json({ message: 'Mesaj başarıyla raporlandı.' });
    } catch (err) {
        next(err);
    }
});

// === Bir postu (konuyu) raporlar (yeni kayıt oluşturur). Giriş yapmış herkes erişebilir. ===
router.post('/:postId', authenticateToken, async (req, res, next) => {
    const user_id = req.user.id;
    const post_id = req.params.postId;
    const { reason_id, detail } = req.body;
    if (!reason_id) {
        return res.status(400).json({ message: 'Rapor nedeni seçilmelidir.' });
    }
    try {
        const [existing] = await db.promise().query(
            'SELECT * FROM reports WHERE user_id = ? AND post_id = ?',
            [user_id, post_id]
        );
        if (existing.length > 0) {
            return res.status(409).json({ message: 'Bu postu zaten raporladınız.' });
        }
        await db.promise().query(
            'INSERT INTO reports (user_id, post_id, reason_id, detail) VALUES (?, ?, ?, ?)',
            [user_id, post_id, reason_id, detail || null]
        );
        res.status(201).json({ message: 'Rapor başarıyla eklendi.' });
    } catch (err) {
        next(err);
    }
});

// === Tüm post raporlarını getirir. Sadece admin erişebilir. ===
router.get('/', authenticateToken, async (req, res, next) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Yetkiniz yok.' });
        }
        const [reports] = await db.promise().query(`
            SELECT reports.id, reports.post_id, reports.user_id, reports.report_reason_id, reports.detail, reports.created_at,
                   posts.title AS post_title, users.username, report_reasons.name AS reason_name
            FROM reports
            JOIN posts ON reports.post_id = posts.id
            JOIN users ON reports.user_id = users.id
            JOIN report_reasons ON reports.report_reason_id = report_reasons.id
            ORDER BY reports.created_at DESC
        `);
        res.json(reports);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
