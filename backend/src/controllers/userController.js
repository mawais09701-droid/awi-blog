const userService = require('../services/userService');

async function getMe(req, res) {
  const user = await userService.getById(req.userId);
  res.status(200).json({ success: true, data: { user } });
}

async function updateMe(req, res) {
  const user = await userService.updateById(req.userId, req.body);
  res.status(200).json({ success: true, data: { user } });
}

async function changePassword(req, res) {
  await userService.changePassword(req.userId, req.body);
  res.status(200).json({ success: true, data: { message: 'Password changed.' } });
}

module.exports = { getMe, updateMe, changePassword };
