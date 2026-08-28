const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Models
const Role = require('./models/Role');
const User = require('./models/User');
const Category = require('./models/Category');
const Brand = require('./models/Brand');
const Supplier = require('./models/Supplier');
const Customer = require('./models/Customer');
const Product = require('./models/Product');
const ShopSetting = require('./models/ShopSetting');

dotenv.config();
connectDB();

const seedData = async () => {
  try {
    // Clear existing data
    await Role.deleteMany();
    await User.deleteMany();
    await Category.deleteMany();
    await Brand.deleteMany();
    await Supplier.deleteMany();
    await Customer.deleteMany();
    await Product.deleteMany();
    await ShopSetting.deleteMany();

    console.log('Cleared existing data...');

    // 1. Roles
    const adminRole = await Role.create({
      name: 'admin',
      permissions: ['all']
    });

    const cashierRole = await Role.create({
      name: 'cashier',
      permissions: ['pos', 'sales_view']
    });

    console.log('Roles created...');

    // 2. Users
    const adminUser = await User.create({
      name: 'System Admin',
      username: 'admin',
      password: 'adminpassword123',
      role: adminRole._id,
      isActive: true,
    });

    const cashierUser = await User.create({
      name: 'Sarah Cashier',
      username: 'cashier',
      password: 'cashierpassword123',
      role: cashierRole._id,
      isActive: true,
    });

    console.log('Users created...');

    // 3. Categories
    const categoriesData = [
      { name: 'Beverages', description: 'Soft drinks, juices, and hot beverages' },
      { name: 'Grocery', description: 'Staple foods, rice, flour, oil, spices' },
      { name: 'Dairy', description: 'Milk, cheese, butter, yogurt' },
      { name: 'Snacks', description: 'Chips, biscuits, confectioneries' },
      { name: 'Household', description: 'Cleaning supplies, detergents' },
      { name: 'Personal Care', description: 'Soaps, shampoos, oral care' },
      { name: 'Stationery', description: 'Pens, notebooks, paper' },
    ];
    const categories = await Category.insertMany(categoriesData);
    console.log('Categories created...');

    // 4. Brands
    const brandsData = [
      { name: 'Coca-Cola', description: 'Global beverage brand' },
      { name: 'Nestle', description: 'Food and beverage company' },
      { name: 'Unilever', description: 'Consumer goods company' },
      { name: 'Anchor', description: 'Dairy products' },
      { name: 'Maliban', description: 'Biscuits & Bakery' },
    ];
    const brands = await Brand.insertMany(brandsData);
    console.log('Brands created...');

    // 5. Suppliers
    const suppliersData = [
      { name: 'Global Distributors Ltd', companyName: 'Global Dist', phone: '+1122334455', email: 'sales@globaldist.com', address: 'Industrial Zone A' },
      { name: 'Ceylon Food Suppliers', companyName: 'Ceylon Foods', phone: '+9988776655', email: 'orders@ceylonfood.com', address: 'Market Road, Colombo' },
    ];
    const suppliers = await Supplier.insertMany(suppliersData);
    console.log('Suppliers created...');

    // 6. Customers
    const customersData = [
      { name: 'John Doe', phone: '0771234567', email: 'john@example.com', address: '12 Main Rd' },
      { name: 'Alice Smith', phone: '0719876543', email: 'alice@example.com', address: '45 Park Ave' },
    ];
    const customers = await Customer.insertMany(customersData);
    console.log('Customers created...');

    // 7. Products (20+ sample products)
    const bevCat = categories.find(c => c.name === 'Beverages')._id;
    const grocCat = categories.find(c => c.name === 'Grocery')._id;
    const dairyCat = categories.find(c => c.name === 'Dairy')._id;
    const snackCat = categories.find(c => c.name === 'Snacks')._id;
    const houseCat = categories.find(c => c.name === 'Household')._id;
    const persCat = categories.find(c => c.name === 'Personal Care')._id;

    const cocaBrand = brands.find(b => b.name === 'Coca-Cola')._id;
    const nestleBrand = brands.find(b => b.name === 'Nestle')._id;
    const unileverBrand = brands.find(b => b.name === 'Unilever')._id;
    const anchorBrand = brands.find(b => b.name === 'Anchor')._id;
    const malibanBrand = brands.find(b => b.name === 'Maliban')._id;

    const productsData = [
      { sku: 'BEV-001', barcode: '8901234567890', name: 'Coca-Cola 1.5L', category: bevCat, brand: cocaBrand, unit: 'bottle', purchasePrice: 300, sellingPrice: 380, discountPrice: 360, stockQuantity: 45, minStockLevel: 10, maxStockLevel: 100 },
      { sku: 'BEV-002', barcode: '8901234567891', name: 'Sprite 1.5L', category: bevCat, brand: cocaBrand, unit: 'bottle', purchasePrice: 300, sellingPrice: 380, stockQuantity: 30, minStockLevel: 10, maxStockLevel: 100 },
      { sku: 'BEV-003', barcode: '8901234567892', name: 'Nescafé Classic 100g', category: bevCat, brand: nestleBrand, unit: 'jar', purchasePrice: 1100, sellingPrice: 1450, stockQuantity: 15, minStockLevel: 5, maxStockLevel: 50 },
      { sku: 'DAI-001', barcode: '8901234567893', name: 'Anchor Milk Powder 400g', category: dairyCat, brand: anchorBrand, unit: 'pack', purchasePrice: 950, sellingPrice: 1200, stockQuantity: 25, minStockLevel: 8, maxStockLevel: 60 },
      { sku: 'DAI-002', barcode: '8901234567894', name: 'Anchor Butter 200g', category: dairyCat, brand: anchorBrand, unit: 'pack', purchasePrice: 650, sellingPrice: 820, stockQuantity: 4, minStockLevel: 10, maxStockLevel: 40 }, // Low stock sample
      { sku: 'SNK-001', barcode: '8901234567895', name: 'Maliban Cream Crackers 190g', category: snackCat, brand: malibanBrand, unit: 'pack', purchasePrice: 180, sellingPrice: 240, stockQuantity: 60, minStockLevel: 15, maxStockLevel: 120 },
      { sku: 'SNK-002', barcode: '8901234567896', name: 'Maliban Chocolate Biscuits 200g', category: snackCat, brand: malibanBrand, unit: 'pack', purchasePrice: 220, sellingPrice: 290, stockQuantity: 50, minStockLevel: 15, maxStockLevel: 100 },
      { sku: 'GRO-001', barcode: '8901234567897', name: 'White Sugar 1kg', category: grocCat, unit: 'kg', purchasePrice: 230, sellingPrice: 280, stockQuantity: 150, minStockLevel: 30, maxStockLevel: 300 },
      { sku: 'GRO-002', barcode: '8901234567898', name: 'Samba Rice 5kg', category: grocCat, unit: 'bag', purchasePrice: 1100, sellingPrice: 1350, stockQuantity: 40, minStockLevel: 10, maxStockLevel: 100 },
      { sku: 'GRO-003', barcode: '8901234567899', name: 'Wheat Flour 1kg', category: grocCat, unit: 'kg', purchasePrice: 190, sellingPrice: 240, stockQuantity: 0, minStockLevel: 20, maxStockLevel: 200 }, // Out of stock sample
      { sku: 'HOU-001', barcode: '8901234567900', name: 'Vim Dishwash Liquid 500ml', category: houseCat, brand: unileverBrand, unit: 'bottle', purchasePrice: 320, sellingPrice: 420, stockQuantity: 28, minStockLevel: 8, maxStockLevel: 50 },
      { sku: 'PER-001', barcode: '8901234567901', name: 'Lifebuoy Soap 100g', category: persCat, brand: unileverBrand, unit: 'bar', purchasePrice: 110, sellingPrice: 150, stockQuantity: 80, minStockLevel: 20, maxStockLevel: 150 },
      { sku: 'PER-002', barcode: '8901234567902', name: 'Signal Toothpaste 120g', category: persCat, brand: unileverBrand, unit: 'tube', purchasePrice: 190, sellingPrice: 260, stockQuantity: 35, minStockLevel: 10, maxStockLevel: 80 },
      { sku: 'BEV-004', barcode: '8901234567903', name: 'Milo Powder 400g', category: bevCat, brand: nestleBrand, unit: 'pack', purchasePrice: 850, sellingPrice: 1100, stockQuantity: 22, minStockLevel: 8, maxStockLevel: 50 },
      { sku: 'SNK-003', barcode: '8901234567904', name: 'Maggi Noodles 4-Pack', category: snackCat, brand: nestleBrand, unit: 'pack', purchasePrice: 310, sellingPrice: 400, stockQuantity: 45, minStockLevel: 12, maxStockLevel: 90 },
      { sku: 'GRO-004', barcode: '8901234567905', name: 'Red Dhal 1kg', category: grocCat, unit: 'kg', purchasePrice: 320, sellingPrice: 410, stockQuantity: 70, minStockLevel: 15, maxStockLevel: 150 },
      { sku: 'GRO-005', barcode: '8901234567906', name: 'Coconut Oil 1L', category: grocCat, unit: 'bottle', purchasePrice: 620, sellingPrice: 790, stockQuantity: 18, minStockLevel: 5, maxStockLevel: 40 },
      { sku: 'PER-003', barcode: '8901234567907', name: 'Sunsilk Shampoo 180ml', category: persCat, brand: unileverBrand, unit: 'bottle', purchasePrice: 380, sellingPrice: 490, stockQuantity: 24, minStockLevel: 8, maxStockLevel: 60 },
      { sku: 'HOU-002', barcode: '8901234567908', name: 'Rin Washing Powder 1kg', category: houseCat, brand: unileverBrand, unit: 'pack', purchasePrice: 410, sellingPrice: 530, stockQuantity: 32, minStockLevel: 10, maxStockLevel: 70 },
      { sku: 'BEV-005', barcode: '8901234567909', name: 'Fanta Orange 1.5L', category: bevCat, brand: cocaBrand, unit: 'bottle', purchasePrice: 300, sellingPrice: 380, stockQuantity: 28, minStockLevel: 10, maxStockLevel: 100 },
    ];
    await Product.insertMany(productsData);
    console.log('Products created...');

    // 8. Shop Settings
    await ShopSetting.create({
      shopName: 'Apex Retail POS Store',
      address: 'No. 45, Commercial Avenue, Tech City',
      phone: '+94 11 234 5678',
      email: 'contact@apexretail.com',
      currency: 'Rs.',
      receiptFooter: 'Thank you for shopping with us! Please come again.',
      enableTax: true,
      taxRate: 5,
    });

    console.log('Shop settings created...');

    console.log('\n--- SEED DATA POPULATED SUCCESSFULLY ---');
    console.log('Default Admin Login: username: "admin" | password: "adminpassword123"');
    console.log('Default Cashier Login: username: "cashier" | password: "cashierpassword123"');

    process.exit();
  } catch (error) {
    console.error(`Seeding error: ${error.message}`);
    process.exit(1);
  }
};

seedData();
