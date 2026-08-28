import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Barcode,
  Plus,
  Minus,
  Trash2,
  CheckCircle,
  CreditCard,
  Banknote,
  QrCode,
  Building2,
  Printer,
  UserCheck,
  AlertTriangle,
  RefreshCw,
  ShoppingBag,
  Percent,
  X
} from 'lucide-react';

const POSPage = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Cart State
  const [cart, setCart] = useState([]);
  const [cartDiscount, setCartDiscount] = useState(0);
  const [cartDiscountType, setCartDiscountType] = useState('amount'); // 'amount' or 'percentage'
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [customers, setCustomers] = useState([]);
  const [shopSettings, setShopSettings] = useState(null);

  // Payment Modal State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [cashReceived, setCashReceived] = useState('');
  const [processingSale, setProcessingSale] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Receipt Modal State
  const [completedSale, setCompletedSale] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  const searchInputRef = useRef(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [searchQuery, selectedCategory]);

  // Keyboard Shortcuts (F2: Search, F4: Clear Cart, F9: Checkout)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        setCart([]);
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0) setShowPaymentModal(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]);

  const fetchInitialData = async () => {
    try {
      const [catRes, custRes, setRes] = await Promise.all([
        api.get('/categories'),
        api.get('/customers'),
        api.get('/settings'),
      ]);
      setCategories(catRes.data);
      setCustomers(custRes.data);
      setShopSettings(setRes.data);
    } catch (err) {
      console.error('Error loading POS metadata:', err);
    }
  };

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      let url = `/products?status=true&pageSize=100`;
      if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;
      if (selectedCategory !== 'all') url += `&category=${selectedCategory}`;

      const res = await api.get(url);
      setProducts(res.data.products);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Barcode quick scan submit
  const handleBarcodeSearchSubmit = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;

    try {
      const res = await api.get(`/products/barcode/${searchQuery.trim()}`);
      if (res.data) {
        addToCart(res.data);
        setSearchQuery('');
      }
    } catch (err) {
      // Fall back to normal search filter if exact barcode match not found directly
      fetchProducts();
    }
  };

  // Add item to cart
  const addToCart = (product) => {
    if (product.stockQuantity <= 0) {
      alert(`${product.name} is OUT OF STOCK!`);
      return;
    }

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.product === product._id);
      if (existingIndex > -1) {
        const existingItem = prevCart[existingIndex];
        if (existingItem.quantity >= product.stockQuantity) {
          alert(`Cannot add more. Only ${product.stockQuantity} available in stock.`);
          return prevCart;
        }

        const updated = [...prevCart];
        const newQty = existingItem.quantity + 1;
        const unitPrice = product.discountPrice > 0 ? product.discountPrice : product.sellingPrice;

        updated[existingIndex] = {
          ...existingItem,
          quantity: newQty,
          totalPrice: newQty * unitPrice,
        };
        return updated;
      } else {
        const unitPrice = product.discountPrice > 0 ? product.discountPrice : product.sellingPrice;
        return [
          ...prevCart,
          {
            product: product._id,
            name: product.name,
            sku: product.sku,
            unitPrice: unitPrice,
            quantity: 1,
            maxStock: product.stockQuantity,
            discount: 0,
            totalPrice: unitPrice,
          },
        ];
      }
    });
  };

  // Update item quantity
  const updateQuantity = (productId, delta) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.product === productId) {
            const newQty = item.quantity + delta;
            if (newQty > item.maxStock) {
              alert(`Max available stock is ${item.maxStock}`);
              return item;
            }
            if (newQty <= 0) return null;
            return {
              ...item,
              quantity: newQty,
              totalPrice: newQty * item.unitPrice,
            };
          }
          return item;
        })
        .filter(Boolean);
    });
  };

  // Set manual quantity
  const setManualQuantity = (productId, qty) => {
    const numQty = parseInt(qty) || 1;
    setCart((prevCart) => {
      return prevCart.map((item) => {
        if (item.product === productId) {
          const finalQty = Math.min(Math.max(1, numQty), item.maxStock);
          return {
            ...item,
            quantity: finalQty,
            totalPrice: finalQty * item.unitPrice,
          };
        }
        return item;
      });
    });
  };

  // Remove item from cart
  const removeFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => item.product !== productId));
  };

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + item.totalPrice, 0);
  const calculatedCartDiscount =
    cartDiscountType === 'percentage'
      ? (subtotal * (Number(cartDiscount) || 0)) / 100
      : Number(cartDiscount) || 0;

  const taxAmount = shopSettings?.enableTax ? ((subtotal - calculatedCartDiscount) * (shopSettings.taxRate || 0)) / 100 : 0;
  const grandTotal = Math.max(0, subtotal - calculatedCartDiscount + taxAmount);
  const currency = shopSettings?.currency || 'Rs.';

  const numCashReceived = parseFloat(cashReceived) || 0;
  const changeAmount = paymentMethod === 'Cash' ? Math.max(0, numCashReceived - grandTotal) : 0;

  // Complete Sale
  const handleCheckoutSubmit = async () => {
    setErrorMsg('');
    if (cart.length === 0) return;

    if (paymentMethod === 'Cash' && numCashReceived < grandTotal) {
      setErrorMsg(`Cash received (${currency} ${numCashReceived}) is less than total amount (${currency} ${grandTotal})`);
      return;
    }

    setProcessingSale(true);
    try {
      const payload = {
        customerId: selectedCustomer || null,
        items: cart,
        subtotal,
        discount: calculatedCartDiscount,
        tax: taxAmount,
        grandTotal,
        paymentMethod,
        cashReceived: paymentMethod === 'Cash' ? numCashReceived : grandTotal,
      };

      const res = await api.post('/sales', payload);
      setCompletedSale(res.data);
      setShowPaymentModal(false);
      setShowReceiptModal(true);

      // Reset Cart & inputs
      setCart([]);
      setCartDiscount(0);
      setCashReceived('');
      setSelectedCustomer('');

      // Refresh products stock
      fetchProducts();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Transaction failed. Stock or validation error.');
    } finally {
      setProcessingSale(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col md:flex-row gap-4 overflow-hidden">
      {/* LEFT PORTION: PRODUCT SEARCH & GRID */}
      <div className="flex-1 flex flex-col glass-panel rounded-2xl p-4 overflow-hidden border border-slate-800">
        {/* Search & Category Filter Header */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <form onSubmit={handleBarcodeSearchSubmit} className="flex-1 relative">
            <Search className="w-5 h-5 absolute left-3.5 top-3 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search by name, SKU or scan Barcode (F2)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 pl-11 pr-10 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
            <Barcode className="w-5 h-5 absolute right-3.5 top-3 text-slate-400" />
          </form>

          {/* Quick Shortcuts Hint */}
          <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-400 px-3 py-1 bg-slate-900 rounded-xl border border-slate-800">
            <span className="bg-slate-800 text-slate-200 px-1.5 py-0.5 rounded border border-slate-700 font-mono">F2</span> Search
            <span className="bg-slate-800 text-slate-200 px-1.5 py-0.5 rounded border border-slate-700 font-mono">F4</span> Clear
            <span className="bg-slate-800 text-slate-200 px-1.5 py-0.5 rounded border border-slate-700 font-mono">F9</span> Pay
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-3 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            All Products
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              onClick={() => setSelectedCategory(cat._id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedCategory === cat._id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {loadingProducts ? (
            <div className="h-full flex items-center justify-center text-slate-400 gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-indigo-500" /> Loading Catalog...
            </div>
          ) : products.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500">
              <ShoppingBag className="w-12 h-12 mb-2 stroke-1" />
              <p className="text-sm font-medium">No products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {products.map((product) => {
                const isOutOfStock = product.stockQuantity <= 0;
                const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= product.minStockLevel;

                return (
                  <button
                    key={product._id}
                    disabled={isOutOfStock}
                    onClick={() => addToCart(product)}
                    className={`glass-panel p-3 rounded-xl text-left border flex flex-col justify-between transition-all group ${
                      isOutOfStock
                        ? 'opacity-40 border-slate-800 cursor-not-allowed bg-slate-900/40'
                        : 'border-slate-800 hover:border-indigo-500/50 hover:scale-[1.02] cursor-pointer'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase truncate">
                          {product.category?.name || 'General'}
                        </span>
                        {isOutOfStock ? (
                          <span className="text-[10px] bg-rose-950 text-rose-400 px-1.5 py-0.5 rounded font-semibold border border-rose-800/50">
                            Out
                          </span>
                        ) : isLowStock ? (
                          <span className="text-[10px] bg-amber-950 text-amber-400 px-1.5 py-0.5 rounded font-semibold border border-amber-800/50">
                            Low: {product.stockQuantity}
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-400 font-medium">
                            Stock: {product.stockQuantity}
                          </span>
                        )}
                      </div>
                      <h4 className="font-semibold text-sm text-slate-100 line-clamp-2 leading-tight group-hover:text-indigo-300">
                        {product.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-mono">SKU: {product.sku}</p>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between border-t border-slate-800/60 pt-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-bold text-white">
                          {currency} {product.discountPrice > 0 ? product.discountPrice : product.sellingPrice}
                        </span>
                        {product.discountPrice > 0 && (
                          <span className="text-[10px] text-slate-500 line-through">
                            {product.sellingPrice}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] bg-indigo-950 text-indigo-300 px-1.5 py-0.5 rounded font-medium border border-indigo-800/40">
                        +{product.unit}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PORTION: CART & BILLING PANEL */}
      <div className="w-full md:w-[420px] glass-panel rounded-2xl p-4 flex flex-col border border-slate-800 shadow-xl">
        {/* Cart Header & Customer Selector */}
        <div className="pb-3 border-b border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-indigo-400" />
              Current Order
            </h3>
            <button
              onClick={() => setCart([])}
              disabled={cart.length === 0}
              className="text-xs text-rose-400 hover:text-rose-300 disabled:opacity-30 font-medium transition"
            >
              Clear Cart (F4)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-1.5 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">Walk-in Customer (Guest)</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.phone || 'No Phone'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-2">
              <ShoppingBag className="w-10 h-10 stroke-1" />
              <p className="text-xs font-medium">Cart is empty. Click a product or scan barcode to add.</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product}
                className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-xl flex items-center justify-between gap-2"
              >
                <div className="flex-1 min-w-0">
                  <h5 className="text-xs font-semibold text-white truncate">{item.name}</h5>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {currency} {item.unitPrice} / {item.unit || 'pc'}
                  </p>
                </div>

                {/* Quantity Controller */}
                <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                  <button
                    onClick={() => updateQuantity(item.product, -1)}
                    className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 transition"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={item.maxStock}
                    value={item.quantity}
                    onChange={(e) => setManualQuantity(item.product, e.target.value)}
                    className="w-8 text-center text-xs font-bold bg-transparent text-white focus:outline-none"
                  />
                  <button
                    onClick={() => updateQuantity(item.product, 1)}
                    className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 transition"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                <div className="text-right min-w-[70px]">
                  <div className="text-xs font-bold text-indigo-300">
                    {currency} {item.totalPrice}
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product)}
                    className="text-slate-500 hover:text-rose-400 p-0.5 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Calculations Summary */}
        <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
          <div className="flex justify-between text-slate-400">
            <span>Subtotal</span>
            <span className="font-semibold text-slate-200">{currency} {subtotal.toFixed(2)}</span>
          </div>

          {/* Discount input */}
          <div className="flex items-center justify-between gap-2 bg-slate-900/60 p-2 rounded-xl border border-slate-800">
            <span className="text-slate-400 flex items-center gap-1">
              <Percent className="w-3 h-3" /> Discount
            </span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                value={cartDiscount}
                onChange={(e) => setCartDiscount(e.target.value)}
                placeholder="0"
                className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => setCartDiscountType(cartDiscountType === 'amount' ? 'percentage' : 'amount')}
                className="px-2 py-1 bg-slate-800 text-slate-300 rounded-lg font-bold hover:bg-slate-700 text-[10px]"
              >
                {cartDiscountType === 'amount' ? currency : '%'}
              </button>
            </div>
          </div>

          {shopSettings?.enableTax && (
            <div className="flex justify-between text-slate-400">
              <span>Tax ({shopSettings.taxRate}%)</span>
              <span className="font-semibold text-slate-200">{currency} {taxAmount.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between items-baseline pt-2 border-t border-slate-800 text-base">
            <span className="font-bold text-white">Grand Total</span>
            <span className="font-extrabold text-xl text-emerald-400">{currency} {grandTotal.toFixed(2)}</span>
          </div>

          <button
            disabled={cart.length === 0}
            onClick={() => setShowPaymentModal(true)}
            className="w-full mt-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-emerald-900/40 transition flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Banknote className="w-5 h-5" />
            Proceed to Payment (F9)
          </button>
        </div>
      </div>

      {/* PAYMENT PROCESSING MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="glass-panel w-full max-w-md rounded-2xl p-6 border border-slate-800 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="font-bold text-lg text-white">Complete Sale</h3>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                {errorMsg}
              </div>
            )}

            <div className="py-4 space-y-4">
              <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium">Total Amount Due</span>
                <div className="text-3xl font-black text-emerald-400 mt-1">
                  {currency} {grandTotal.toFixed(2)}
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Select Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { name: 'Cash', icon: Banknote },
                    { name: 'Card', icon: CreditCard },
                    { name: 'Bank Transfer', icon: Building2 },
                    { name: 'QR / Digital', icon: QrCode },
                  ].map((m) => {
                    const Icon = m.icon;
                    const isSelected = paymentMethod === m.name;
                    return (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => setPaymentMethod(m.name)}
                        className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs font-semibold transition ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cash Received & Change Calculation */}
              {paymentMethod === 'Cash' && (
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                      Cash Received ({currency})
                    </label>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 px-4 text-lg font-bold text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* Quick Cash Buttons */}
                  <div className="flex gap-2">
                    {[grandTotal, 1000, 2000, 5000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setCashReceived(amt.toString())}
                        className="flex-1 py-1.5 bg-slate-900 border border-slate-800 hover:border-indigo-500 text-slate-300 rounded-lg text-xs font-semibold transition"
                      >
                        {currency} {amt}
                      </button>
                    ))}
                  </div>

                  <div className="flex justify-between items-center bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    <span className="text-xs font-medium text-slate-400">Change to Return</span>
                    <span className={`text-lg font-bold ${changeAmount > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                      {currency} {changeAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 flex gap-3">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-800 text-slate-300 hover:bg-slate-900 font-semibold text-xs transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processingSale}
                onClick={handleCheckoutSubmit}
                className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-2.5 rounded-xl shadow-lg shadow-emerald-900/40 transition text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {processingSale ? 'Processing...' : 'Confirm Sale & Print'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RECEIPT MODAL (Thermal Printer Ready) */}
      {showReceiptModal && completedSale && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="glass-panel w-full max-w-sm rounded-2xl p-6 border border-slate-800 shadow-2xl relative max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                Sale Completed Successfully
              </h3>
              <button
                onClick={() => setShowReceiptModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Printable Receipt Content */}
            <div className="flex-1 overflow-y-auto my-4 p-4 bg-white text-black rounded-xl text-xs font-mono" id="printable-receipt">
              <div className="text-center pb-3 border-b border-gray-300">
                <h2 className="font-bold text-sm uppercase tracking-wide">{shopSettings?.shopName || 'RETAIL POS STORE'}</h2>
                <p className="text-[10px] text-gray-600">{shopSettings?.address}</p>
                <p className="text-[10px] text-gray-600">Tel: {shopSettings?.phone}</p>
              </div>

              <div className="py-2 border-b border-gray-300 text-[10px] space-y-0.5">
                <div className="flex justify-between">
                  <span>Receipt No:</span>
                  <span className="font-bold">{completedSale.receiptNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date:</span>
                  <span>{new Date(completedSale.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cashier:</span>
                  <span>{completedSale.cashier?.name || user?.name}</span>
                </div>
                {completedSale.customer && (
                  <div className="flex justify-between">
                    <span>Customer:</span>
                    <span>{completedSale.customer.name}</span>
                  </div>
                )}
              </div>

              {/* Items List */}
              <div className="py-2 border-b border-gray-300">
                <div className="flex justify-between font-bold pb-1 border-b border-gray-200 text-[10px]">
                  <span>Item</span>
                  <span>Qty x Price</span>
                  <span>Amt</span>
                </div>
                {completedSale.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between py-1 text-[10px]">
                    <span className="truncate max-w-[120px]">{item.name}</span>
                    <span>{item.quantity} x {item.unitPrice}</span>
                    <span className="font-semibold">{item.totalPrice.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* Calculations */}
              <div className="py-2 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{completedSale.subtotal.toFixed(2)}</span>
                </div>
                {completedSale.discount > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>Discount:</span>
                    <span>-{completedSale.discount.toFixed(2)}</span>
                  </div>
                )}
                {completedSale.tax > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>Tax:</span>
                    <span>+{completedSale.tax.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm pt-1 border-t border-gray-300">
                  <span>TOTAL:</span>
                  <span>{shopSettings?.currency || 'Rs.'} {completedSale.grandTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[10px] pt-1">
                  <span>Payment Method:</span>
                  <span className="uppercase font-semibold">{completedSale.paymentMethod}</span>
                </div>
                {completedSale.paymentMethod === 'Cash' && (
                  <>
                    <div className="flex justify-between text-[10px]">
                      <span>Cash Received:</span>
                      <span>{completedSale.cashReceived.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span>Change:</span>
                      <span>{completedSale.changeGiven.toFixed(2)}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="text-center pt-3 border-t border-gray-300 text-[10px] text-gray-600">
                <p>{shopSettings?.receiptFooter || 'Thank You! Please Come Again.'}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handlePrintReceipt}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl shadow-lg transition text-xs flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" /> Print Receipt
              </button>
              <button
                onClick={() => setShowReceiptModal(false)}
                className="py-2.5 px-4 rounded-xl border border-slate-800 text-slate-300 hover:bg-slate-900 font-semibold text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default POSPage;
