const express = require('express');
const authenticateToken = require('../middleware/authenticateToken');
const userController = require('../controllers/userController');
const userValidators = require('../validators/userValidators');

const router = express.Router();

router.use(authenticateToken);
router.get('/me', userController.getMe);
router.patch('/me', ...userValidators.updateMe, userController.updateMe);
router.put('/me/password', ...userValidators.changePassword, userController.changePassword);

module.exports = router;
