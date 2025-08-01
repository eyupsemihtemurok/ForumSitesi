function errorHandler(err, req, res, next) {
  console.error(err.stack);
    res.status(err.status || 500).json({
      message: err.message || 'Bilinmeyen bir hata oluştu',
      stack: process.env.NODE_ENV === 'production' ? 'Gizli' : err.stack,
    });
}

module.exports = errorHandler;