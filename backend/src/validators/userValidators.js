const { body } = require('express-validator');
const validateBody = require('../middleware/validateBody');

const updateMe = validateBody([
  body('name')
    .isString()
    .withMessage('Name must be a string of 100 characters or fewer.')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Name must be a string of 100 characters or fewer.'),
]);

const changePassword = validateBody([
  body('currentPassword')
    .isString()
    .withMessage('Current password is required.')
    .bail()
    .notEmpty()
    .withMessage('Current password is required.'),
  body('newPassword')
    .isString()
    .withMessage('New password must be at least 8 characters.')
    .bail()
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters.')
    .bail()
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('New password must be different from the current password.'),
]);

module.exports = { updateMe, changePassword };
