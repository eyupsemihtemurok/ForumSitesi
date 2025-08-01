const jwt = require('jsonwebtoken');          // JWT işlemleri için jsonwebtoken modülü
require('dotenv').config();                   // .env dosyasından ortam değişkenlerini yükle

function authenticateToken(req, res, next) {
    // İstek başlığından Authorization kısmını al
    const authHeader = req.headers['authorization'];

    // Header varsa ve 'Bearer TOKEN' formatındaysa, TOKEN kısmını al
    const token = authHeader && authHeader.split(' ')[1];

    // Eğer token yoksa kullanıcı yetkisiz demektir → 401 Unauthorized
    if (!token) {
        return res.status(401).json({ message: 'Token bulunamadı.' });
    }

    // Token varsa doğrulama yapılır
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
        // Token geçersiz ya da süresi dolmuşsa → 403 Forbidden
        return res.status(403).json({ message: 'Token geçersiz.' });
        }

        // Token geçerliyse kullanıcı bilgileri çözülür ve req nesnesine eklenir
        req.user = user;

        // Sonraki middleware ya da route handler'a geç
        next();
    });
}

module.exports = authenticateToken;  // Diğer dosyalarda kullanabilmek için fonksiyonu dışa aktar