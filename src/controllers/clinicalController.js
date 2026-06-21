const clinicalService = require('../services/clinicalService');

async function create(req, res, next) {
  try {
    const profile = await clinicalService.createProfile(req.user.id, req.body);
    res.status(201).json(profile);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const profile = await clinicalService.updateProfile(req.user.id, req.body);
    res.json(profile);
  } catch (err) {
    next(err);
  }
}

async function get(req, res, next) {
  try {
    const profile = await clinicalService.getProfile(req.user.id);
    res.json(profile);
  } catch (err) {
    next(err);
  }
}

async function getQRCode(req, res, next) {
  try {
    const data = await clinicalService.getQRCode(req.user.id);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function updatePublicPassword(req, res, next) {
  try {
    await clinicalService.updatePublicPassword(req.user.id, req.body);
    res.json({ message: 'Senha pública atualizada com sucesso.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, update, get, getQRCode, updatePublicPassword };
