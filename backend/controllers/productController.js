const Product = require('../models/Product');
const PriceHistory = require('../models/PriceHistory');
const AuditLog = require('../models/AuditLog');

// @desc    Get all products with pagination, search, filter
// @route   GET /api/products
// @access  Private
const getProducts = async (req, res) => {
  try {
    const page = Number(req.query.pageNumber) || 1;
    const pageSize = Number(req.query.pageSize) || 50;
    
    const search = req.query.search
      ? {
          $or: [
            { name: { $regex: req.query.search, $options: 'i' } },
            { sku: { $regex: req.query.search, $options: 'i' } },
            { barcode: { $regex: req.query.search, $options: 'i' } },
          ],
        }
      : {};

    const category = req.query.category ? { category: req.query.category } : {};
    const brand = req.query.brand ? { brand: req.query.brand } : {};
    const status = req.query.status !== undefined ? { isActive: req.query.status === 'true' } : {};
    const lowStock = req.query.lowStock === 'true' ? { $expr: { $lte: ['$stockQuantity', '$minStockLevel'] } } : {};

    const filter = { ...search, ...category, ...brand, ...status, ...lowStock };

    const count = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate('category', 'name')
      .populate('brand', 'name')
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    res.json({
      products,
      page,
      pages: Math.ceil(count / pageSize),
      totalProducts: count,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get product by Barcode
// @route   GET /api/products/barcode/:barcode
// @access  Private
const getProductByBarcode = async (req, res) => {
  try {
    const product = await Product.findOne({ barcode: req.params.barcode, isActive: true })
      .populate('category', 'name')
      .populate('brand', 'name');

    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found with this barcode' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Private
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name')
      .populate('brand', 'name');

    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a product
// @route   POST /api/products
// @access  Private/Admin
const createProduct = async (req, res) => {
  try {
    const {
      sku,
      barcode,
      name,
      category,
      brand,
      unit,
      purchasePrice,
      sellingPrice,
      discountPrice,
      stockQuantity,
      minStockLevel,
      maxStockLevel,
      image,
      description,
    } = req.body;

    const skuExists = await Product.findOne({ sku });
    if (skuExists) {
      return res.status(400).json({ message: 'Product SKU already exists' });
    }

    if (barcode) {
      const barcodeExists = await Product.findOne({ barcode });
      if (barcodeExists) {
        return res.status(400).json({ message: 'Barcode already exists' });
      }
    }

    const product = new Product({
      sku,
      barcode: barcode || undefined,
      name,
      category,
      brand: brand || undefined,
      unit: unit || 'pcs',
      purchasePrice,
      sellingPrice,
      discountPrice: discountPrice || 0,
      stockQuantity: stockQuantity || 0,
      minStockLevel: minStockLevel || 5,
      maxStockLevel: maxStockLevel || 100,
      image: image || '',
      description: description || '',
    });

    const createdProduct = await product.save();

    // Log audit
    await AuditLog.create({
      user: req.user._id,
      action: 'CREATE',
      entity: 'Product',
      entityId: createdProduct._id,
      newValue: createdProduct,
    });

    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const {
      sku,
      barcode,
      name,
      category,
      brand,
      unit,
      purchasePrice,
      sellingPrice,
      discountPrice,
      stockQuantity,
      minStockLevel,
      maxStockLevel,
      image,
      description,
      isActive,
    } = req.body;

    // Price history tracking
    if (sellingPrice !== undefined && sellingPrice !== product.sellingPrice ||
        purchasePrice !== undefined && purchasePrice !== product.purchasePrice) {
      await PriceHistory.create({
        product: product._id,
        oldSellingPrice: product.sellingPrice,
        newSellingPrice: sellingPrice ?? product.sellingPrice,
        oldPurchasePrice: product.purchasePrice,
        newPurchasePrice: purchasePrice ?? product.purchasePrice,
        changedBy: req.user._id,
      });
    }

    product.sku = sku || product.sku;
    product.barcode = barcode !== undefined ? (barcode || undefined) : product.barcode;
    product.name = name || product.name;
    product.category = category || product.category;
    product.brand = brand || product.brand;
    product.unit = unit || product.unit;
    product.purchasePrice = purchasePrice ?? product.purchasePrice;
    product.sellingPrice = sellingPrice ?? product.sellingPrice;
    product.discountPrice = discountPrice ?? product.discountPrice;
    product.stockQuantity = stockQuantity ?? product.stockQuantity;
    product.minStockLevel = minStockLevel ?? product.minStockLevel;
    product.maxStockLevel = maxStockLevel ?? product.maxStockLevel;
    product.image = image !== undefined ? image : product.image;
    product.description = description !== undefined ? description : product.description;
    product.isActive = isActive ?? product.isActive;

    const updatedProduct = await product.save();

    await AuditLog.create({
      user: req.user._id,
      action: 'UPDATE',
      entity: 'Product',
      entityId: updatedProduct._id,
      newValue: updatedProduct,
    });

    res.json(updatedProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Deactivate / Soft Delete product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (product) {
      product.isActive = false;
      await product.save();

      await AuditLog.create({
        user: req.user._id,
        action: 'DEACTIVATE',
        entity: 'Product',
        entityId: product._id,
      });

      res.json({ message: 'Product deactivated successfully' });
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getProducts,
  getProductByBarcode,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
