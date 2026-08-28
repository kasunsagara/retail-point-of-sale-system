const Customer = require('../models/Customer');

// @desc    Get customers
// @route   GET /api/customers
// @access  Private
const getCustomers = async (req, res) => {
  try {
    const search = req.query.search
      ? {
          $or: [
            { name: { $regex: req.query.search, $options: 'i' } },
            { phone: { $regex: req.query.search, $options: 'i' } },
          ],
        }
      : {};
    const customers = await Customer.find(search).sort({ createdAt: -1 });
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create customer
// @route   POST /api/customers
// @access  Private
const createCustomer = async (req, res) => {
  try {
    const { name, phone, email, address, notes } = req.body;
    const customer = await Customer.create({ name, phone, email, address, notes });
    res.status(201).json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update customer
// @route   PUT /api/customers/:id
// @access  Private
const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (customer) {
      const { name, phone, email, address, notes } = req.body;
      customer.name = name || customer.name;
      customer.phone = phone !== undefined ? phone : customer.phone;
      customer.email = email !== undefined ? email : customer.email;
      customer.address = address !== undefined ? address : customer.address;
      customer.notes = notes !== undefined ? notes : customer.notes;

      const updatedCustomer = await customer.save();
      res.json(updatedCustomer);
    } else {
      res.status(404).json({ message: 'Customer not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getCustomers,
  createCustomer,
  updateCustomer,
};
