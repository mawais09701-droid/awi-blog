const { body } = require('express-validator');
const validateBody = require('../middleware/validateBody');

const register = validateBody([
  body('email')
    .isString()
    .withMessage('A valid email is required.')
    .bail()
    .trim()
    .isEmail()
    .withMessage('A valid email is required.')
    .bail()
    .toLowerCase(),
  body('password')
    .isString()
    .withMessage('Password must be a string.')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.'),
  body('name')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Name must be a string of 100 characters or fewer.')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Name must be a string of 100 characters or fewer.'),
]);

const login = validateBody([
  body('email')
    .isString()
    .withMessage('A valid email is required.')
    .bail()
    .trim()
    .isEmail()
    .withMessage('A valid email is required.')
    .bail()
    .toLowerCase(),
  body('password')
    .isString()
    .withMessage('Password must be a string.')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.'),
]);

module.exports = { register, login };
