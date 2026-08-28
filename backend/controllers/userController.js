const User = require('../models/User');
const Role = require('../models/Role');

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res) => {
  try {
    const users = await User.find().populate('role', 'name').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create new user (cashier/admin)
// @route   POST /api/users
// @access  Private/Admin
const createUser = async (req, res) => {
  try {
    const { name, username, password, roleName } = req.body;

    const userExists = await User.findOne({ username });
    if (userExists) {
      return res.status(400).json({ message: 'Username already taken' });
    }

    let role = await Role.findOne({ name: roleName || 'cashier' });
    if (!role) {
      role = await Role.create({ name: roleName || 'cashier' });
    }

    const user = await User.create({
      name,
      username,
      password,
      role: role._id,
      isActive: true,
    });

    const populatedUser = await User.findById(user._id).populate('role', 'name');
    res.status(201).json(populatedUser);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user status / password
// @route   PUT /api/users/:id
// @access  Private/Admin
const updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, password, roleName, isActive } = req.body;

    if (name) user.name = name;
    if (password) user.password = password;
    if (isActive !== undefined) user.isActive = isActive;

    if (roleName) {
      const role = await Role.findOne({ name: roleName });
      if (role) user.role = role._id;
    }

    await user.save();
    const updatedUser = await User.findById(user._id).populate('role', 'name');

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
};
