const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise'); // dikkat! /promise ile import
require('dotenv').config();

// Her sorguda yeni bağlantı açma (stat endpointi için yeterli)
async function getPromiseConnection() {
  return await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });
}

router.get('/stats', async (req, res) => {
  let connection;
  try {
    connection = await getPromiseConnection();

    // Toplam kullanıcı
    const [userRows] = await connection.query("SELECT COUNT(*) as total_users FROM users");
    // Toplam post
    const [postRows] = await connection.query("SELECT COUNT(*) as total_posts FROM posts");
    // Toplam yorum
    const [commentRows] = await connection.query("SELECT COUNT(*) as total_comments FROM comments");
    // Son Üye
    const [lastUserRows] = await connection.query('SELECT id, username, created_at FROM users ORDER BY created_at DESC LIMIT 1');
    const last_user = lastUserRows[0] || null;

    res.json({
      total_users: userRows[0].total_users,
      total_posts: postRows[0].total_posts,
      total_comments: commentRows[0].total_comments,
      last_user
    });
  } catch (err) {
    console.error("İstatistik çekme hatası:", err);
    res.status(500).json({ error: "İstatistik alınamadı." });
  } finally {
    if (connection) await connection.end();
  }
});

module.exports = router;
