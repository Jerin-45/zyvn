import { toLocalDateKey, toMonthKey } from "./money";

export const EXPENSE_CATEGORIES = [
  "Shop rent",
  "Employee salary",
  "Electricity",
  "Transportation",
  "Packaging",
  "Marketing",
  "Website and hosting",
  "Maintenance",
  "Other expenses",
];

export const SALES_CHANNELS = [
  "Store 1",
  "Store 2",
  "WhatsApp Order",
  "Other",
];

export const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Other"];

export const DATE_FILTER_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last_7_days", label: "Last 7 Days" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_year", label: "This Year" },
  { value: "custom", label: "Custom Date Range" },
];

export const CHANNEL_FILTER_OPTIONS = [
  { value: "all", label: "All Sales Channels" },
  { value: "store-1", label: "Store 1" },
  { value: "store-2", label: "Store 2" },
  { value: "WhatsApp Order", label: "WhatsApp Orders" },
];

export function resolveDateBounds(preset, customStart = "", customEnd = "", now = new Date()) {
  const todayKey = toLocalDateKey(now);

  if (preset === "today") {
    return { startKey: todayKey, endKey: todayKey, label: "Today" };
  }

  if (preset === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const yKey = toLocalDateKey(y);
    return { startKey: yKey, endKey: yKey, label: "Yesterday" };
  }

  if (preset === "last_7_days") {
    const s = new Date(now);
    s.setDate(s.getDate() - 6);
    return { startKey: toLocalDateKey(s), endKey: todayKey, label: "Last 7 Days" };
  }

  if (preset === "this_month") {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startKey: toLocalDateKey(first), endKey: todayKey, label: "This Month" };
  }

  if (preset === "last_month") {
    const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const last = new Date(now.getFullYear(), now.getMonth(), 0);
    return { startKey: toLocalDateKey(first), endKey: toLocalDateKey(last), label: "Last Month" };
  }

  if (preset === "this_year") {
    const first = new Date(now.getFullYear(), 0, 1);
    return { startKey: toLocalDateKey(first), endKey: todayKey, label: "This Year" };
  }

  const startKey = customStart || todayKey;
  const endKey = customEnd || todayKey;
  return {
    startKey: startKey <= endKey ? startKey : endKey,
    endKey: startKey <= endKey ? endKey : startKey,
    label: `${startKey} to ${endKey}`,
  };
}

export function isDateInRange(dateKey, bounds) {
  if (!dateKey || !bounds) return false;
  if (bounds.startKey && dateKey < bounds.startKey) return false;
  if (bounds.endKey && dateKey > bounds.endKey) return false;
  return true;
}

export function matchesChannelFilter(sale, channelFilter = "all") {
  if (!channelFilter || channelFilter === "all") return true;
  if (channelFilter === "WhatsApp Order") {
    return sale.salesChannel === "WhatsApp Order";
  }
  return sale.storeId === channelFilter;
}

export function matchesExpenseStoreFilter(expense, channelFilter = "all") {
  if (!channelFilter || channelFilter === "all" || channelFilter === "WhatsApp Order") {
    return true;
  }
  return expense.storeId === channelFilter;
}

export function computeBusinessAnalytics({
  sales = [],
  expenses = [],
  products = [],
  movements = [],
  datePreset = "this_month",
  customStart = "",
  customEnd = "",
  channelFilter = "all",
  lowStockThreshold = 3,
  now = new Date(),
}) {
  const bounds = resolveDateBounds(datePreset, customStart, customEnd, now);
  const todayKey = toLocalDateKey(now);
  const currentMonthKey = toMonthKey(now);

  const channelSales = sales.filter((s) => matchesChannelFilter(s, channelFilter));
  const filteredSales = channelSales.filter((s) => isDateInRange(s.dateKey, bounds));
  const filteredExpenses = expenses.filter(
    (e) => isDateInRange(e.dateKey, bounds) && matchesExpenseStoreFilter(e, channelFilter)
  );
  const filteredMovements = movements.filter((m) => isDateInRange(m.dateKey, bounds));

  let totalProductsSold = 0;
  let totalCompletedOrders = 0;
  let salesRevenuePaise = 0;
  let cogsPaise = 0;
  let cashReceivedPaise = 0;
  let pendingPaymentsPaise = 0;
  let refundsPaise = 0;

  const productPerfMap = new Map();
  const dailyMap = new Map();
  const weeklyMap = new Map();
  const monthlyMap = new Map();
  const storeMap = new Map([
    ["store-1", { storeId: "store-1", label: "Store 1", revenuePaise: 0, profitPaise: 0, orders: 0 }],
    ["store-2", { storeId: "store-2", label: "Store 2", revenuePaise: 0, profitPaise: 0, orders: 0 }],
  ]);
  const channelMap = new Map();

  for (const sale of filteredSales) {
    const isCancelled = sale.saleStatus === "Cancelled";
    const netRev = Math.round(Number(sale.netRevenuePaise) || 0);
    const netCost = Math.round(Number(sale.netCostPaise) || 0);
    const netProfit = netRev - netCost;
    const returnedRev = Math.round(Number(sale.returnedRevenuePaise) || 0);

    if (isCancelled) {
      if (sale.paymentStatus === "Refunded") {
        refundsPaise += Math.round(Number(sale.cashReceivedPaise) || 0);
      }
      continue;
    }

    if (returnedRev > 0) {
      refundsPaise += returnedRev;
    }

    const items = Array.isArray(sale.items) ? sale.items : [];
    const saleNetUnits = items.reduce(
      (sum, item) => sum + Math.max(0, Number(item.netQuantity ?? item.quantity) || 0),
      0
    );

    if (sale.saleStatus === "Completed" || sale.saleStatus === "Partially Returned") {
      totalCompletedOrders += 1;
    }

    totalProductsSold += saleNetUnits;
    salesRevenuePaise += netRev;
    cogsPaise += netCost;

    const collected = Math.min(netRev, Math.max(0, Math.round(Number(sale.cashReceivedPaise) || 0)));
    if (sale.paymentStatus === "Paid") {
      cashReceivedPaise += netRev;
    } else if (sale.paymentStatus === "Partial" || sale.paymentStatus === "Pending") {
      cashReceivedPaise += collected;
      pendingPaymentsPaise += Math.max(0, netRev - collected);
    }

    // Aggregate per product for Best Sellers
    for (const item of items) {
      const qty = Math.max(0, Number(item.netQuantity ?? item.quantity) || 0);
      if (qty <= 0) continue;
      const existing = productPerfMap.get(item.productId) || {
        productId: item.productId,
        name: item.productName || "Product",
        sku: item.sku || "",
        unitsSold: 0,
        revenuePaise: 0,
        costPaise: 0,
        profitPaise: 0,
      };
      const itemNetRev = Math.round(
        Number(item.netRevenuePaise ?? item.lineRevenuePaise) || 0
      );
      const itemNetCost = Math.round(
        Number(item.netCostPaise ?? item.lineCostPaise) || 0
      );
      existing.unitsSold += qty;
      existing.revenuePaise += itemNetRev;
      existing.costPaise += itemNetCost;
      existing.profitPaise += itemNetRev - itemNetCost;
      productPerfMap.set(item.productId, existing);
    }

    // Daily trend
    if (sale.dateKey) {
      const dEntry = dailyMap.get(sale.dateKey) || {
        dateKey: sale.dateKey,
        label: sale.dateKey.slice(5),
        revenuePaise: 0,
        cogsPaise: 0,
        grossProfitPaise: 0,
        expensesPaise: 0,
        netProfitPaise: 0,
        orders: 0,
      };
      dEntry.revenuePaise += netRev;
      dEntry.cogsPaise += netCost;
      dEntry.grossProfitPaise += netProfit;
      dEntry.orders += 1;
      dailyMap.set(sale.dateKey, dEntry);
    }

    // Weekly bucket (ISO week start Monday)
    if (sale.dateKey) {
      const dt = new Date(`${sale.dateKey}T00:00:00`);
      const day = dt.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      dt.setDate(dt.getDate() + diffToMonday);
      const weekKey = toLocalDateKey(dt);
      const wEntry = weeklyMap.get(weekKey) || {
        weekKey,
        label: `Wk ${weekKey.slice(5)}`,
        revenuePaise: 0,
        grossProfitPaise: 0,
        orders: 0,
      };
      wEntry.revenuePaise += netRev;
      wEntry.grossProfitPaise += netProfit;
      wEntry.orders += 1;
      weeklyMap.set(weekKey, wEntry);
    }

    // Monthly comparison
    const mKey = sale.monthKey || toMonthKey(sale.dateKey);
    if (mKey) {
      const mEntry = monthlyMap.get(mKey) || {
        monthKey: mKey,
        label: mKey,
        revenuePaise: 0,
        cogsPaise: 0,
        grossProfitPaise: 0,
        expensesPaise: 0,
        netProfitPaise: 0,
      };
      mEntry.revenuePaise += netRev;
      mEntry.cogsPaise += netCost;
      mEntry.grossProfitPaise += netProfit;
      monthlyMap.set(mKey, mEntry);
    }

    // Store comparison
    const sKey = sale.storeId || "store-1";
    const storeEntry = storeMap.get(sKey) || {
      storeId: sKey,
      label: sale.storeName || (sKey === "store-2" ? "Store 2" : "Store 1"),
      revenuePaise: 0,
      profitPaise: 0,
      orders: 0,
    };
    storeEntry.revenuePaise += netRev;
    storeEntry.profitPaise += netProfit;
    storeEntry.orders += 1;
    storeMap.set(sKey, storeEntry);

    // Channel distribution
    const chKey = sale.salesChannel || "Store 1";
    const chEntry = channelMap.get(chKey) || {
      channel: chKey,
      revenuePaise: 0,
      orders: 0,
    };
    chEntry.revenuePaise += netRev;
    chEntry.orders += 1;
    channelMap.set(chKey, chEntry);
  }

  // Expenses aggregation (never includes product purchase costs)
  let totalExpensesPaise = 0;
  const expenseCatMap = new Map();

  for (const exp of filteredExpenses) {
    const amt = Math.max(0, Math.round(Number(exp.amountPaise) || 0));
    totalExpensesPaise += amt;

    const cat = exp.category || "Other expenses";
    expenseCatMap.set(cat, (expenseCatMap.get(cat) || 0) + amt);

    if (exp.dateKey && dailyMap.has(exp.dateKey)) {
      dailyMap.get(exp.dateKey).expensesPaise += amt;
    } else if (exp.dateKey) {
      dailyMap.set(exp.dateKey, {
        dateKey: exp.dateKey,
        label: exp.dateKey.slice(5),
        revenuePaise: 0,
        cogsPaise: 0,
        grossProfitPaise: 0,
        expensesPaise: amt,
        netProfitPaise: -amt,
        orders: 0,
      });
    }

    const expMonth = exp.monthKey || toMonthKey(exp.dateKey);
    if (expMonth) {
      const mEntry = monthlyMap.get(expMonth) || {
        monthKey: expMonth,
        label: expMonth,
        revenuePaise: 0,
        cogsPaise: 0,
        grossProfitPaise: 0,
        expensesPaise: 0,
        netProfitPaise: 0,
      };
      mEntry.expensesPaise += amt;
      monthlyMap.set(expMonth, mEntry);
    }
  }

  // Finalize net profit per daily/monthly point
  for (const d of dailyMap.values()) {
    d.netProfitPaise = d.grossProfitPaise - d.expensesPaise;
  }
  for (const m of monthlyMap.values()) {
    m.netProfitPaise = m.grossProfitPaise - m.expensesPaise;
  }

  const grossProfitPaise = salesRevenuePaise - cogsPaise;
  const netProfitPaise = grossProfitPaise - totalExpensesPaise;
  const profitMarginPct =
    salesRevenuePaise > 0
      ? Math.round((grossProfitPaise / salesRevenuePaise) * 10000) / 100
      : 0;

  // Today's Sales & Monthly Sales (using current wall-clock date/month + channel filter)
  const todaySalesPaise = channelSales
    .filter((s) => s.saleStatus !== "Cancelled" && s.dateKey === todayKey)
    .reduce((sum, s) => sum + Math.round(Number(s.netRevenuePaise) || 0), 0);

  const monthlySalesPaise = channelSales
    .filter((s) => s.saleStatus !== "Cancelled" && (s.monthKey || toMonthKey(s.dateKey)) === currentMonthKey)
    .reduce((sum, s) => sum + Math.round(Number(s.netRevenuePaise) || 0), 0);

  // Inventory status across current catalogue
  const availableStock = products.reduce(
    (sum, p) => sum + Math.max(0, Number(p.totalStock) || 0),
    0
  );
  const lowStockProducts = products.filter(
    (p) => (p.totalStock || 0) > 0 && (p.totalStock || 0) <= lowStockThreshold
  );
  const outOfStockProducts = products.filter((p) => (p.totalStock || 0) <= 0);

  const bestSellingProducts = Array.from(productPerfMap.values())
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenuePaise - a.revenuePaise)
    .slice(0, 8);

  // Stock movement chart aggregation
  const movementTypeMap = new Map([
    ["addition", { type: "Stock Added", units: 0 }],
    ["deduction", { type: "Manual Deducted", units: 0 }],
    ["transfer", { type: "Transferred", units: 0 }],
    ["sale", { type: "Sold", units: 0 }],
    ["sale_return", { type: "Returned", units: 0 }],
    ["sale_cancel", { type: "Cancelled Restock", units: 0 }],
  ]);

  for (const mv of filteredMovements) {
    const bucket = movementTypeMap.get(mv.type);
    if (bucket) {
      bucket.units += Math.abs(Number(mv.absQuantity ?? mv.quantityDelta) || 0);
    }
  }

  return {
    bounds,
    kpis: {
      totalProductsSold,
      totalCompletedOrders,
      todaySalesPaise,
      monthlySalesPaise,
      salesRevenuePaise,
      cogsPaise,
      grossProfitPaise,
      totalExpensesPaise,
      netProfitPaise,
      profitMarginPct,
      availableStock,
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length,
      lowStockProducts,
      outOfStockProducts,
      bestSellingProducts,
      cashReceivedPaise,
      pendingPaymentsPaise,
      refundsPaise,
    },
    charts: {
      dailySeries: Array.from(dailyMap.values()).sort((a, b) =>
        a.dateKey.localeCompare(b.dateKey)
      ),
      weeklySeries: Array.from(weeklyMap.values()).sort((a, b) =>
        a.weekKey.localeCompare(b.weekKey)
      ),
      monthlySeries: Array.from(monthlyMap.values()).sort((a, b) =>
        a.monthKey.localeCompare(b.monthKey)
      ),
      storeSeries: Array.from(storeMap.values()),
      channelSeries: Array.from(channelMap.values()),
      bestSellerSeries: bestSellingProducts,
      expenseCategorySeries: Array.from(expenseCatMap.entries())
        .map(([category, amountPaise]) => ({ category, amountPaise }))
        .sort((a, b) => b.amountPaise - a.amountPaise),
      stockMovementSeries: Array.from(movementTypeMap.values()),
      profitTrendSeries: Array.from(dailyMap.values()).sort((a, b) =>
        a.dateKey.localeCompare(b.dateKey)
      ),
    },
    filteredSales,
    filteredExpenses,
  };
}
