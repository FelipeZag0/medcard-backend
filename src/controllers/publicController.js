const clinicalService = require('../services/clinicalService');

async function getPublicProfile(req, res, next) {
  try {
    const { slug } = req.params;
    const { password } = req.body;
    const profile = await clinicalService.getPublicProfile(slug, password);
    res.json(profile);
  } catch (err) {
    next(err);
  }
}

module.exports = { getPublicProfile };
