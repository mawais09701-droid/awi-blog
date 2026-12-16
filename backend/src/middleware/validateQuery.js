const { checkExact, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

function validateQuery(chains) {
  const checkAllowedFields = checkExact(chains, { locations: ['query'] });

  function handleValidationErrors(req, res, next) {
    const errors = validationResult(req).array({ onlyFirstError: true });

    if (errors.length === 0) {
      return next();
    }

    const details = errors.map((error) => ({
      ...(error.location ? { location: error.location } : {}),
      ...(error.path ? { path: error.path } : {}),
      ...(error.fields
        ? {
            fields: error.fields.map(({ location, path }) => ({
              location,
              path,
            })),
          }
        : {}),
      message: error.msg,
    }));

    return next(
      new AppError(400, 'VALIDATION_ERROR', 'Request validation failed.', details),
    );
  }

  return [checkAllowedFields, handleValidationErrors];
}

module.exports = validateQuery;
