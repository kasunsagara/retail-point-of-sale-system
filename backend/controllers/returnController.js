const mongoose = require('mongoose');
const Return = require('../models/Return');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const InventoryMovement = require('../models/InventoryMovement');
const AuditLog = require('../models/AuditLog');

const generateReturnNumber = async () => {
  const count = await Return.countDocuments();
  return `RET-${(count + 1).toString().padStart(6, '0')}`;
};

// @desc    Process a sale return
// @route   POST /api/returns
// @access  Private/Admin
const processReturn = async (req, res) => {
  const { saleId, items, reason } = req.body;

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
    const sale = await Sale.findById(saleId, null, opts);
    
    if (!sale) {
      if (useTransaction && session) await session.abortTransaction();
      if (session) session.endSession();
      return res.status(404).json({ message: 'Sale transaction not found' });
    }

    if (!items || items.length === 0) {
      if (useTransaction && session) await session.abortTransaction();
      if (session) session.endSession();
      return res.status(400).json({ message: 'No items selected for return' });
    }

    let refundAmount = 0;
    const returnItems = [];

    for (const item of items) {
      const originalItem = sale.items.find(i => i.product.toString() === item.product);

      if (!originalItem) {
        if (useTransaction && session) await session.abortTransaction();
        if (session) session.endSession();
        return res.status(400).json({ message: `Item was not part of original sale` });
      }

      if (item.quantity > originalItem.quantity) {
        if (useTransaction && session) await session.abortTransaction();
        if (session) session.endSession();
        return res.status(400).json({
          message: `Cannot return more quantity than originally sold. Max allowed: ${originalItem.quantity}`,
        });
      }

      const itemRefund = item.quantity * originalItem.unitPrice;
      refundAmount += itemRefund;

      returnItems.push({
        product: originalItem.product,
        quantity: item.quantity,
        unitPrice: originalItem.unitPrice,
        totalRefund: itemRefund,
      });

      // Restore product stock
      const product = await Product.findById(originalItem.product, null, opts);
      if (product) {
        const previousStock = product.stockQuantity;
        product.stockQuantity += item.quantity;
        await product.save(opts);

        const invData = {
          product: product._id,
          type: 'Return',
          quantityChange: item.quantity,
          previousStock,
          newStock: product.stockQuantity,
          referenceId: sale.receiptNumber,
          createdBy: req.user._id,
          notes: `Customer return from ${sale.receiptNumber}`,
        };

        if (useTransaction && session) {
          await InventoryMovement.create([invData], opts);
        } else {
          await InventoryMovement.create(invData);
        }
      }
    }

    const returnNumber = await generateReturnNumber();

    const returnRecord = new Return({
      returnNumber,
      sale: sale._id,
      refundAmount,
      items: returnItems,
      reason: reason || '',
      processedBy: req.user._id,
    });

    const savedReturn = await returnRecord.save(opts);

    const auditData = {
      user: req.user._id,
      action: 'SALE_RETURN',
      entity: 'Return',
      entityId: savedReturn._id,
      newValue: { returnNumber, refundAmount },
    };

    if (useTransaction && session) {
      await AuditLog.create([auditData], opts);
      await session.commitTransaction();
      session.endSession();
    } else {
      await AuditLog.create(auditData);
    }

    res.status(201).json(savedReturn);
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

// @desc    Get all returns
// @route   GET /api/returns
// @access  Private/Admin
const getReturns = async (req, res) => {
  try {
    const returns = await Return.find()
      .populate('sale', 'receiptNumber')
      .populate('processedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(returns);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  processReturn,
  getReturns,
};
