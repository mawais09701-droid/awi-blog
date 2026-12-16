const { body, query } = require('express-validator');
const validateBody = require('../middleware/validateBody');
const validateQuery = require('../middleware/validateQuery');

const title = body('title')
  .isString()
  .withMessage('Title must be a non-empty string.')
  .bail()
  .trim()
  .notEmpty()
  .withMessage('Title must be a non-empty string.');

const content = body('content')
  .isString()
  .withMessage('Content must be a non-empty string.')
  .bail()
  .custom((value) => value.trim().length > 0)
  .withMessage('Content must be a non-empty string.');

const published = body('published')
  .optional({ values: 'undefined' })
  .custom((value) => typeof value === 'boolean')
  .withMessage('Published must be a boolean.');

const list = validateQuery([
  query('q')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Search query must be a string.')
    .bail()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Search query must be 200 characters or fewer.')
    .toLowerCase(),
  query('author')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Author filter must be a string.')
    .bail()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Author filter must contain 1 to 100 characters.')
    .toLowerCase(),
  query('sort')
    .optional({ values: 'undefined' })
    .isIn(['newest', 'oldest'])
    .withMessage('Sort must be newest or oldest.'),
  query('limit')
    .optional({ values: 'undefined' })
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100.')
    .toInt(),
  query('offset')
    .optional({ values: 'undefined' })
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer.')
    .toInt(),
]);

const create = validateBody([title, content, published]);

const update = validateBody([
  body('title')
    .custom((value, { req }) => Object.keys(req.body || {}).length > 0)
    .withMessage('At least one article field is required.'),
  body('title')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Title must be a non-empty string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Title must be a non-empty string.'),
  body('content')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Content must be a non-empty string.')
    .bail()
    .custom((value) => value.trim().length > 0)
    .withMessage('Content must be a non-empty string.'),
  published,
]);

module.exports = { list, create, update };
