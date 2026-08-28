const express = require('express');
const router = express.Router();
const { getDashboardStats, getSalesReport } = require('../controllers/reportController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/dashboard', protect, admin, getDashboardStats);
router.get('/sales', protect, admin, getSalesReport);

module.exports = router;
