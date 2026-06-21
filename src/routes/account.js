const { Router } = require('express');
const accountController = require('../controllers/accountController');
const authMiddleware = require('../middlewares/auth');

const router = Router();

router.delete('/', authMiddleware, accountController.deleteAccount);

module.exports = router;
