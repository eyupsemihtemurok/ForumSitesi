const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const app = express();

app.set('trust proxy', 1);

app.use(cors({
  origin: [
    "http://localhost:5173",         // kendi lokal React için
    "https://fa84c1615746.ngrok-free.app"  // NGROK adresin
  ],
  credentials: true
}));
app.use(express.json());

/*
const generalLimiter = rateLimit({
  windowMs: 30 * 60 * 1000, // 30 dakika
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Çok fazla istek yaptınız, lütfen biraz yavaşlayın.' }
});

app.use('/api/', generalLimiter);
*/

// ROUTES
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/likes', require('./routes/likes'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api', require('./routes/stats'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/search', require('./routes/search'));
app.use('/api/members', require('./routes/members'));
app.use('/api/admin', require('./routes/admin'));

// ERROR HANDLER (routes sonrası, static öncesi)
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// STATIC REACT BUILD
app.use(express.static(path.join(__dirname, 'public')));

// app.get('/*', (req, res) => {
app.get(/^\/(?!api\/).*$/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});