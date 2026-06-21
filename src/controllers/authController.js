const authService = require('../services/authService');

async function register(req, res, next) {
  try {
    const user = await authService.register(req.body);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const data = await authService.login(req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

function logout(req, res) {
  // JWT é stateless: o token é descartado pelo cliente
  res.json({ message: 'Logout realizado com sucesso.' });
}

module.exports = { register, login, logout };
