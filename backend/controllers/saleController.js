const mongoose = require('mongoose');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const InventoryMovement = require('../models/InventoryMovement');
const Customer = require('../models/Customer');
const AuditLog = require('../models/AuditLog');

// Generate unique receipt number
const generateReceiptNumber = async () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const count = await Sale.countDocuments();
  const nextNum = (count + 1).toString().padStart(6, '0');
  return `INV-${dateStr}-${nextNum}`;
};

// @desc    Create new sale transaction (POS Checkout)
// @route   POST /api/sales
// @access  Private
const createSale = async (req, res) => {
  const { customerId, items, subtotal, discount, tax, grandTotal, paymentMethod, cashReceived } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: 'No items in cart' });
  }

  if (paymentMethod === 'Cash' && cashReceived < grandTotal) {
    return res.status(400).json({ message: 'Insufficient cash received' });
  }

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

    // 1. Verify stock availability and build sale items
    const saleItems = [];
    for (const item of items) {
      const product = await Product.findById(item.product, null, opts);

      if (!product || !product.isActive) {
        if (useTransaction && session) await session.abortTransaction();
        if (session) session.endSession();
        return res.status(400).json({ message: `Product ${item.name || item.product} not found or inactive` });
      }

      if (product.stockQuantity < item.quantity) {
        if (useTransaction && session) await session.abortTransaction();
        if (session) session.endSession();
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}. Available: ${product.stockQuantity}, Requested: ${item.quantity}`,
        });
      }

      // Deduct stock
      const previousStock = product.stockQuantity;
      product.stockQuantity -= item.quantity;
      await product.save(opts);

      saleItems.push({
        product: product._id,
        name: product.name,
        sku: product.sku,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        discount: item.discount || 0,
        totalPrice: item.totalPrice,
      });

      // Record inventory movement
      const invData = {
        product: product._id,
        type: 'Sale',
        quantityChange: -item.quantity,
        previousStock,
        newStock: product.stockQuantity,
        createdBy: req.user._id,
        notes: `Sale checkout`,
      };

      if (useTransaction && session) {
        await InventoryMovement.create([invData], opts);
      } else {
        await InventoryMovement.create(invData);
      }
    }

    const receiptNumber = await generateReceiptNumber();
    const changeGiven = paymentMethod === 'Cash' ? Math.max(0, cashReceived - grandTotal) : 0;

    // 2. Create Sale Record
    const sale = new Sale({
      receiptNumber,
      cashier: req.user._id,
      customer: customerId || null,
      subtotal,
      discount: discount || 0,
      tax: tax || 0,
      grandTotal,
      paymentMethod,
      cashReceived: paymentMethod === 'Cash' ? cashReceived : grandTotal,
      changeGiven,
      items: saleItems,
      status: 'Completed',
    });

    const createdSale = await sale.save(opts);

    // Update customer total purchases if customer attached
    if (customerId) {
      const customer = await Customer.findById(customerId, null, opts);
      if (customer) {
        customer.totalPurchases += grandTotal;
        await customer.save(opts);
      }
    }

    const auditData = {
      user: req.user._id,
      action: 'SALE_CREATE',
      entity: 'Sale',
      entityId: createdSale._id,
      newValue: { receiptNumber, grandTotal },
    };

    if (useTransaction && session) {
      await AuditLog.create([auditData], opts);
      await session.commitTransaction();
      session.endSession();
    } else {
      await AuditLog.create(auditData);
    }

    const populatedSale = await Sale.findById(createdSale._id)
      .populate('cashier', 'name')
      .populate('customer', 'name phone');

    res.status(201).json(populatedSale);
  } catch (error) {
    if (useTransaction && session) {
      try {
        await session.abortTransaction();
        session.endSession();
      } catch (e) {}
    }
    res.status(500).json({ message: error.message || 'Sale creation failed' });
  }
};

// @desc    Get all sales (history) with filters & pagination
// @route   GET /api/sales
// @access  Private
const getSales = async (req, res) => {
  try {
    const page = Number(req.query.pageNumber) || 1;
    const pageSize = Number(req.query.pageSize) || 20;

    const query = {};

    if (req.query.search) {
      query.receiptNumber = { $regex: req.query.search, $options: 'i' };
    }

    if (req.query.cashier) {
      query.cashier = req.query.cashier;
    }

    if (req.query.paymentMethod) {
      query.paymentMethod = req.query.paymentMethod;
    }

    if (req.query.startDate && req.query.endDate) {
      query.createdAt = {
        $gte: new Date(req.query.startDate),
        $lte: new Date(new Date(req.query.endDate).setHours(23, 59, 59)),
      };
    }

    const count = await Sale.countDocuments(query);
    const sales = await Sale.find(query)
      .populate('cashier', 'name')
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    res.json({
      sales,
      page,
      pages: Math.ceil(count / pageSize),
      totalSales: count,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get sale details by ID or Receipt Number
// @route   GET /api/sales/:id
// @access  Private
const getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('cashier', 'name')
      .populate('customer', 'name phone address')
      .populate('items.product', 'name sku unit');

    if (sale) {
      res.json(sale);
    } else {
      res.status(404).json({ message: 'Sale not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel a sale and restore stock
// @route   POST /api/sales/:id/cancel
// @access  Private/Admin
const cancelSale = async (req, res) => {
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
    const sale = await Sale.findById(req.params.id, null, opts);

    if (!sale) {
      if (useTransaction && session) await session.abortTransaction();
      if (session) session.endSession();
      return res.status(404).json({ message: 'Sale not found' });
    }

    if (sale.status === 'Cancelled') {
      if (useTransaction && session) await session.abortTransaction();
      if (session) session.endSession();
      return res.status(400).json({ message: 'Sale is already cancelled' });
    }

    // Restore stock for all items
    for (const item of sale.items) {
      const product = await Product.findById(item.product, null, opts);
      if (product) {
        const previousStock = product.stockQuantity;
        product.stockQuantity += item.quantity;
        await product.save(opts);

        const invData = {
          product: product._id,
          type: 'Adjustment',
          quantityChange: item.quantity,
          previousStock,
          newStock: product.stockQuantity,
          referenceId: sale.receiptNumber,
          createdBy: req.user._id,
          notes: `Restored from cancelled sale ${sale.receiptNumber}`,
        };

        if (useTransaction && session) {
          await InventoryMovement.create([invData], opts);
        } else {
          await InventoryMovement.create(invData);
        }
      }
    }

    sale.status = 'Cancelled';
    await sale.save(opts);

    const auditData = {
      user: req.user._id,
      action: 'SALE_CANCEL',
      entity: 'Sale',
      entityId: sale._id,
      oldValue: { status: 'Completed' },
      newValue: { status: 'Cancelled' },
    };

    if (useTransaction && session) {
      await AuditLog.create([auditData], opts);
      await session.commitTransaction();
      session.endSession();
    } else {
      await AuditLog.create(auditData);
    }

    res.json({ message: 'Sale cancelled and stock restored successfully', sale });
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
  createSale,
  getSales,
  getSaleById,
  cancelSale,
};
