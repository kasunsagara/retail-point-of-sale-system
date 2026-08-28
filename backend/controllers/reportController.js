const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Expense = require('../models/Expense');

// @desc    Get dashboard metrics & analytics
// @route   GET /api/reports/dashboard
// @access  Private/Admin
const getDashboardStats = async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    // 1. Today's Sales & Transactions
    const todaySales = await Sale.find({
      createdAt: { $gte: startOfToday, $lte: endOfToday },
      status: 'Completed',
    }).populate('items.product', 'purchasePrice sellingPrice');

    let todayTotalSales = 0;
    let todayDiscounts = 0;
    let todayProfit = 0;

    todaySales.forEach(sale => {
      todayTotalSales += sale.grandTotal;
      todayDiscounts += sale.discount || 0;

      sale.items.forEach(item => {
        const purchaseCost = (item.product?.purchasePrice || 0) * item.quantity;
        const sellingRev = item.totalPrice;
        todayProfit += (sellingRev - purchaseCost);
      });
    });

    // 2. Today's Expenses
    const todayExpensesList = await Expense.find({
      date: { $gte: startOfToday, $lte: endOfToday },
    });
    const todayExpenses = todayExpensesList.reduce((acc, curr) => acc + curr.amount, 0);

    // Net Profit = Gross Profit - Expenses
    const todayNetProfit = todayProfit - todayExpenses;

    // 3. Inventory Stats
    const totalProducts = await Product.countDocuments({ isActive: true });
    const allProducts = await Product.find({ isActive: true });

    let totalInventoryValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    const lowStockProducts = [];
    const outOfStockProducts = [];

    allProducts.forEach(prod => {
      totalInventoryValue += (prod.purchasePrice * prod.stockQuantity);
      if (prod.stockQuantity === 0) {
        outOfStockCount++;
        outOfStockProducts.push(prod);
      } else if (prod.stockQuantity <= prod.minStockLevel) {
        lowStockCount++;
        lowStockProducts.push(prod);
      }
    });

    // 4. Recent Transactions
    const recentTransactions = await Sale.find({ status: 'Completed' })
      .populate('cashier', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    // 5. Sales by Payment Method
    const paymentMethodStats = await Sale.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: '$paymentMethod', total: { $sum: '$grandTotal' }, count: { $sum: 1 } } }
    ]);

    // 6. Top Selling Products
    const topSellingProducts = await Sale.aggregate([
      { $match: { status: 'Completed' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.totalPrice' },
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 5 }
    ]);

    // 7. Last 7 Days Sales Trend
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const salesTrend = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
          status: 'Completed',
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalSales: { $sum: '$grandTotal' },
          count: { $sum: 1 },
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      todayTotalSales,
      todayTransactionCount: todaySales.length,
      todayProfit: todayNetProfit,
      todayGrossProfit: todayProfit,
      todayExpenses,
      todayDiscounts,
      totalProducts,
      totalInventoryValue,
      lowStockCount,
      outOfStockCount,
      lowStockProducts,
      outOfStockProducts,
      recentTransactions,
      paymentMethodStats,
      topSellingProducts,
      salesTrend,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Detailed Sales Report
// @route   GET /api/reports/sales
// @access  Private/Admin
const getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const filter = { status: 'Completed' };

    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(new Date(endDate).setHours(23, 59, 59)),
      };
    }

    const sales = await Sale.find(filter)
      .populate('cashier', 'name')
      .populate('customer', 'name')
      .sort({ createdAt: -1 });

    let totalRevenue = 0;
    let totalDiscount = 0;

    sales.forEach(sale => {
      totalRevenue += sale.grandTotal;
      totalDiscount += sale.discount || 0;
    });

    res.json({
      totalSalesCount: sales.length,
      totalRevenue,
      totalDiscount,
      sales,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getSalesReport,
};
