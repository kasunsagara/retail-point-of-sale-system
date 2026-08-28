const express = require('express');
const router = express.Router();
const { getInventoryMovements, adjustStock } = require('../controllers/inventoryController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/movements', protect, getInventoryMovements);
router.post('/adjust', protect, admin, adjustStock);

module.exports = router;
