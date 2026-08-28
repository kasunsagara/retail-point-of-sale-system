const express = require('express');
const router = express.Router();
const { processReturn, getReturns } = require('../controllers/returnController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, admin, getReturns)
  .post(protect, admin, processReturn);

module.exports = router;
