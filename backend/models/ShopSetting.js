const mongoose = require('mongoose');

const shopSettingSchema = new mongoose.Schema({
  shopName: {
    type: String,
    default: 'Retail POS Supermarket',
  },
  address: {
    type: String,
    default: '123 Main Street, City',
  },
  phone: {
    type: String,
    default: '+123 456 7890',
  },
  email: {
    type: String,
    default: 'info@retailpos.com',
  },
  logo: {
    type: String,
    default: '',
  },
  currency: {
    type: String,
    default: 'Rs.',
  },
  receiptFooter: {
    type: String,
    default: 'Thank You! Please Come Again.',
  },
  taxRate: {
    type: Number,
    default: 0,
  },
  enableTax: {
    type: Boolean,
    default: false,
  },
  lowStockThreshold: {
    type: Number,
    default: 5,
  },
}, {
  timestamps: true
});

const ShopSetting = mongoose.model('ShopSetting', shopSettingSchema);

module.exports = ShopSetting;
