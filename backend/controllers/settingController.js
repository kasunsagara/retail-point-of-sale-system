const ShopSetting = require('../models/ShopSetting');

// @desc    Get shop settings
// @route   GET /api/settings
// @access  Private
const getSettings = async (req, res) => {
  try {
    let settings = await ShopSetting.findOne();
    if (!settings) {
      settings = await ShopSetting.create({});
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update shop settings
// @route   PUT /api/settings
// @access  Private/Admin
const updateSettings = async (req, res) => {
  try {
    let settings = await ShopSetting.findOne();
    if (!settings) {
      settings = new ShopSetting();
    }

    const {
      shopName,
      address,
      phone,
      email,
      logo,
      currency,
      receiptFooter,
      taxRate,
      enableTax,
      lowStockThreshold,
    } = req.body;

    settings.shopName = shopName || settings.shopName;
    settings.address = address !== undefined ? address : settings.address;
    settings.phone = phone !== undefined ? phone : settings.phone;
    settings.email = email !== undefined ? email : settings.email;
    settings.logo = logo !== undefined ? logo : settings.logo;
    settings.currency = currency || settings.currency;
    settings.receiptFooter = receiptFooter !== undefined ? receiptFooter : settings.receiptFooter;
    settings.taxRate = taxRate !== undefined ? taxRate : settings.taxRate;
    settings.enableTax = enableTax !== undefined ? enableTax : settings.enableTax;
    settings.lowStockThreshold = lowStockThreshold !== undefined ? lowStockThreshold : settings.lowStockThreshold;

    const updated = await settings.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getSettings,
  updateSettings,
};
