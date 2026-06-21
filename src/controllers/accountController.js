const accountService = require('../services/accountService');

async function deleteAccount(req, res, next) {
  try {
    await accountService.deleteAccount(req.user.id);
    res.json({ message: 'Conta excluída com sucesso.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { deleteAccount };
