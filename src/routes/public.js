const { Router } = require('express');
const publicController = require('../controllers/publicController');

const router = Router();

// Rota pública — não requer JWT (RF06)
router.post('/:slug', publicController.getPublicProfile);

module.exports = router;
