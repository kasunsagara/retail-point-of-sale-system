const mongoose = require('mongoose');
const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const InventoryMovement = require('../models/InventoryMovement');
const AuditLog = require('../models/AuditLog');

const generatePurchaseNumber = async () => {
  const count = await Purchase.countDocuments();
  return `PO-${(count + 1).toString().padStart(6, '0')}`;
};

// @desc    Get all purchases
// @route   GET /api/purchases
// @access  Private/Admin
const getPurchases = async (req, res) => {
  try {
    const purchases = await Purchase.find()
      .populate('supplier', 'name companyName')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    res.json(purchases);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create new purchase and update stock
// @route   POST /api/purchases
// @access  Private/Admin
const createPurchase = async (req, res) => {
  const { supplier, status, items, notes } = req.body;

  let session = null;
  let useTransaction = false; // Disabled for local standalone MongoDB

  try {
    session = await mongoose.startSession();
    session.startTransaction();
  } catch (err) {
    useTransaction = false;
    session = null;
  }

  try {
    const opts = useTransaction && session ? { session } : {};

    if (!items || items.length === 0) {
      if (useTransaction && session) await session.abortTransaction();
      if (session) session.endSession();
      return res.status(400).json({ message: 'No items in purchase order' });
    }

    let totalAmount = 0;
    const purchaseItems = [];

    for (const item of items) {
      const itemTotal = item.quantity * item.unitCost;
      totalAmount += itemTotal;

      purchaseItems.push({
        product: item.product,
        quantity: item.quantity,
        unitCost: item.unitCost,
        totalCost: itemTotal,
      });

      // If status is Received, increase stock
      if (status === 'Received' || !status) {
        const product = await Product.findById(item.product, null, opts);
        if (product) {
          const previousStock = product.stockQuantity;
          product.stockQuantity += item.quantity;

          // Optionally update purchase price
          product.purchasePrice = item.unitCost;

          await product.save(opts);

          const invData = {
            product: product._id,
            type: 'Purchase',
            quantityChange: item.quantity,
            previousStock,
            newStock: product.stockQuantity,
            createdBy: req.user._id,
            notes: `Purchase order received`,
          };

          if (useTransaction && session) {
            await InventoryMovement.create([invData], opts);
          } else {
            await InventoryMovement.create(invData);
          }
        }
      }
    }

    const purchaseNumber = await generatePurchaseNumber();

    const purchase = new Purchase({
      purchaseNumber,
      supplier,
      status: status || 'Received',
      totalAmount,
      items: purchaseItems,
      notes: notes || '',
      createdBy: req.user._id,
    });

    const createdPurchase = await purchase.save(opts);

    const auditData = {
      user: req.user._id,
      action: 'PURCHASE_CREATE',
      entity: 'Purchase',
      entityId: createdPurchase._id,
      newValue: { purchaseNumber, totalAmount },
    };

    if (useTransaction && session) {
      await AuditLog.create([auditData], opts);
      await session.commitTransaction();
      session.endSession();
    } else {
      await AuditLog.create(auditData);
    }

    res.status(201).json(createdPurchase);
  } catch (error) {
    if (useTransaction && session) {
      try {
        await session.abortTransaction();
        session.endSession();
      } catch (e) {}
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getPurchases,
  createPurchase,
};
