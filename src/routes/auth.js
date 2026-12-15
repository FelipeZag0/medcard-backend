const { Router } = require('express');
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/auth');
const { loginLimiter } = require('../middlewares/rateLimit');

const router = Router();

router.post('/register', authController.register);
router.post('/login', loginLimiter, authController.login);
router.post('/logout', authMiddleware, authController.logout);

module.exports = router;
