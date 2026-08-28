const InventoryMovement = require('../models/InventoryMovement');
const Product = require('../models/Product');
const AuditLog = require('../models/AuditLog');

// @desc    Get all inventory movements
// @route   GET /api/inventory/movements
// @access  Private/Admin
const getInventoryMovements = async (req, res) => {
  try {
    const page = Number(req.query.pageNumber) || 1;
    const pageSize = Number(req.query.pageSize) || 30;

    const query = {};
    if (req.query.product) query.product = req.query.product;
    if (req.query.type) query.type = req.query.type;

    const count = await InventoryMovement.countDocuments(query);
    const movements = await InventoryMovement.find(query)
      .populate('product', 'name sku barcode')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    res.json({
      movements,
      page,
      pages: Math.ceil(count / pageSize),
      total: count,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Adjust inventory stock (Manual / Damage)
// @route   POST /api/inventory/adjust
// @access  Private/Admin
const adjustStock = async (req, res) => {
  try {
    const { productId, type, quantityChange, notes } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const previousStock = product.stockQuantity;
    const newStock = previousStock + Number(quantityChange);

    if (newStock < 0) {
      return res.status(400).json({ message: 'Resulting stock cannot be negative' });
    }

    product.stockQuantity = newStock;
    await product.save();

    const movement = await InventoryMovement.create({
      product: product._id,
      type: type || 'Adjustment',
      quantityChange: Number(quantityChange),
      previousStock,
      newStock,
      notes: notes || 'Manual adjustment',
      createdBy: req.user._id,
    });

    await AuditLog.create({
      user: req.user._id,
      action: 'STOCK_ADJUST',
      entity: 'Product',
      entityId: product._id,
      oldValue: { stockQuantity: previousStock },
      newValue: { stockQuantity: newStock },
    });

    res.status(201).json({ message: 'Stock adjusted successfully', product, movement });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getInventoryMovements,
  adjustStock,
};
