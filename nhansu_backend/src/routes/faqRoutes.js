const express = require('express');
const router = express.Router();
const faqCtrl = require('../controllers/faqController');
const { verifyToken, verifyAnyRole } = require('../middlewares/authMiddleware');

// FAQ search: yêu cầu đăng nhập (EMPLOYEE/MANAGER/ADMIN)
router.get(
  '/search',
  verifyToken,
  verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'),
  faqCtrl.search
);

module.exports = router;





