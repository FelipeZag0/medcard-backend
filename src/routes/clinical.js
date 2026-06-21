const { Router } = require('express');
const clinicalController = require('../controllers/clinicalController');
const authMiddleware = require('../middlewares/auth');

const router = Router();

router.use(authMiddleware);

router.post('/', clinicalController.create);
router.get('/', clinicalController.get);
router.put('/', clinicalController.update);
router.get('/qrcode', clinicalController.getQRCode);
router.put('/public-password', clinicalController.updatePublicPassword);

module.exports = router;
