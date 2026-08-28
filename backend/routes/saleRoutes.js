const express = require('express');
const router = express.Router();
const {
  createSale,
  getSales,
  getSaleById,
  cancelSale,
} = require('../controllers/saleController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createSale)
  .get(protect, getSales);

router.route('/:id')
  .get(protect, getSaleById);

router.post('/:id/cancel', protect, admin, cancelSale);

module.exports = router;
