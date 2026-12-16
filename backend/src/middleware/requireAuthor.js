const AppError = require('../utils/AppError');

function requireAuthor(req, res, next) {
  if (req.user?.role !== 'AUTHOR') {
    return next(new AppError(403, 'FORBIDDEN', 'Author access is required.'));
  }

  return next();
}

module.exports = requireAuthor;
