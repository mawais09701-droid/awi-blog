const { body, query } = require('express-validator');
const validateBody = require('../middleware/validateBody');
const validateQuery = require('../middleware/validateQuery');

const createComment = validateBody([
  body('content')
    .isString()
    .withMessage('Comment must be a non-empty string of 5000 characters or fewer.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Comment must be a non-empty string of 5000 characters or fewer.')
    .bail()
    .isLength({ max: 5000 })
    .withMessage('Comment must be a non-empty string of 5000 characters or fewer.'),
]);

const listComments = validateQuery([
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

module.exports = { createComment, listComments };
