const userService = require('./userService');
const createToken = require('../utils/createToken');

async function register(input) {
  const user = await userService.register(input);
  return { token: createToken(user.id), user };
}

async function login(input) {
  const user = await userService.login(input);
  return { token: createToken(user.id), user };
}

module.exports = { register, login };
