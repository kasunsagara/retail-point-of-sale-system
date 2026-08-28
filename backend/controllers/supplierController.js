const Supplier = require('../models/Supplier');

// @desc    Get suppliers
// @route   GET /api/suppliers
// @access  Private/Admin
const getSuppliers = async (req, res) => {
  try {
    const search = req.query.search
      ? {
          $or: [
            { name: { $regex: req.query.search, $options: 'i' } },
            { companyName: { $regex: req.query.search, $options: 'i' } },
          ],
        }
      : {};
    const suppliers = await Supplier.find({ isActive: true, ...search }).sort({ createdAt: -1 });
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create supplier
// @route   POST /api/suppliers
// @access  Private/Admin
const createSupplier = async (req, res) => {
  try {
    const { name, companyName, phone, email, address, notes } = req.body;
    const supplier = await Supplier.create({ name, companyName, phone, email, address, notes });
    res.status(201).json(supplier);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update supplier
// @route   PUT /api/suppliers/:id
// @access  Private/Admin
const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (supplier) {
      const { name, companyName, phone, email, address, notes } = req.body;
      supplier.name = name || supplier.name;
      supplier.companyName = companyName !== undefined ? companyName : supplier.companyName;
      supplier.phone = phone !== undefined ? phone : supplier.phone;
      supplier.email = email !== undefined ? email : supplier.email;
      supplier.address = address !== undefined ? address : supplier.address;
      supplier.notes = notes !== undefined ? notes : supplier.notes;

      const updatedSupplier = await supplier.save();
      res.json(updatedSupplier);
    } else {
      res.status(404).json({ message: 'Supplier not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete supplier
// @route   DELETE /api/suppliers/:id
// @access  Private/Admin
const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (supplier) {
      supplier.isActive = false;
      await supplier.save();
      res.json({ message: 'Supplier deactivated' });
    } else {
      res.status(404).json({ message: 'Supplier not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};
