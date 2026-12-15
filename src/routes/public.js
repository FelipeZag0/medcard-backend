const { Router } = require('express');
const publicController = require('../controllers/publicController');
const { publicProfileLimiter } = require('../middlewares/rateLimit');

const router = Router();

// Rota pública — não requer JWT (RF06). Limitada contra força bruta na senha pública.
router.post('/:slug', publicProfileLimiter, publicController.getPublicProfile);

module.exports = router;
