function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Yetkilendirme yapılmamış.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Bu işlemi yapmaya yetkiniz yok.' });
    }
    next();
  };
}

module.exports = authorizeRoles;