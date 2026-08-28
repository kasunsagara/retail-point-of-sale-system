const mongoose = require('mongoose');

const priceHistorySchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  oldSellingPrice: {
    type: Number,
    required: true,
  },
  newSellingPrice: {
    type: Number,
    required: true,
  },
  oldPurchasePrice: {
    type: Number,
  },
  newPurchasePrice: {
    type: Number,
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true
});

const PriceHistory = mongoose.model('PriceHistory', priceHistorySchema);

module.exports = PriceHistory;
