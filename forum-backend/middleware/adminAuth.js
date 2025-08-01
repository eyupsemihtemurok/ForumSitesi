module.exports = function adminAuth(req, res, next) {
  // JWT ile gelen kullanıcı objesinde rolü kontrol et
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: "Bu sayfaya erişim yetkiniz yok!" });
  }
  next();
};