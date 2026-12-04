import { formatInrFromPaise, formatPdfInrFromPaise, toLocalDateKey } from "./money";

export const REPORT_TYPES = [
  { value: "daily_sales", label: "Daily Sales Report" },
  { value: "monthly_sales", label: "Monthly Sales Report" },
  { value: "annual_sales", label: "Annual Sales Report" },
  { value: "product_sales", label: "Product-Wise Sales Report" },
  { value: "store_sales", label: "Store-Wise Sales Report" },
  { value: "inventory", label: "Inventory & Store Stock Report" },
  { value: "expenses", label: "Operating Expenses Report" },
  { value: "gross_profit", label: "Gross Profit Statement" },
  { value: "net_profit", label: "Net Profit Statement" },
];

function moneyPair(paise) {
  return {
    ui: formatInrFromPaise(paise),
    pdf: formatPdfInrFromPaise(paise),
  };
}

export function buildReportDataset(reportType, analytics, products = [], expenses = []) {
  const { charts, kpis, bounds, filteredSales } = analytics;
  const activeSales = filteredSales.filter((s) => s.saleStatus !== "Cancelled");

  if (reportType === "daily_sales") {
    const rows = charts.dailySeries.map((d) => ({
      cells: [
        d.dateKey,
        String(d.orders),
        moneyPair(d.revenuePaise).ui,
        moneyPair(d.cogsPaise).ui,
        moneyPair(d.grossProfitPaise).ui,
      ],
      pdfCells: [
        d.dateKey,
        String(d.orders),
        moneyPair(d.revenuePaise).pdf,
        moneyPair(d.cogsPaise).pdf,
        moneyPair(d.grossProfitPaise).pdf,
      ],
    }));
    return {
      title: "Daily Sales Report",
      dateRangeLabel: bounds.label,
      headers: ["Date", "Orders", "Revenue", "COGS", "Gross Profit"],
      rows,
      totals: [
        ["Total Orders", String(kpis.totalCompletedOrders)],
        ["Sales Revenue", moneyPair(kpis.salesRevenuePaise)],
        ["Cost of Goods Sold", moneyPair(kpis.cogsPaise)],
        ["Gross Profit", moneyPair(kpis.grossProfitPaise)],
      ],
    };
  }

  if (reportType === "monthly_sales") {
    const rows = charts.monthlySeries.map((m) => ({
      cells: [
        m.monthKey,
        moneyPair(m.revenuePaise).ui,
        moneyPair(m.cogsPaise).ui,
        moneyPair(m.grossProfitPaise).ui,
        moneyPair(m.expensesPaise).ui,
        moneyPair(m.netProfitPaise).ui,
      ],
      pdfCells: [
        m.monthKey,
        moneyPair(m.revenuePaise).pdf,
        moneyPair(m.cogsPaise).pdf,
        moneyPair(m.grossProfitPaise).pdf,
        moneyPair(m.expensesPaise).pdf,
        moneyPair(m.netProfitPaise).pdf,
      ],
    }));
    return {
      title: "Monthly Sales & Profit Report",
      dateRangeLabel: bounds.label,
      headers: ["Month", "Revenue", "COGS", "Gross Profit", "Expenses", "Net Profit"],
      rows,
      totals: [
        ["Sales Revenue", moneyPair(kpis.salesRevenuePaise)],
        ["Gross Profit", moneyPair(kpis.grossProfitPaise)],
        ["Operating Expenses", moneyPair(kpis.totalExpensesPaise)],
        ["Net Profit", moneyPair(kpis.netProfitPaise)],
      ],
    };
  }

  if (reportType === "annual_sales") {
    const yearMap = new Map();
    for (const s of activeSales) {
      const y = (s.dateKey || "").slice(0, 4) || "Unknown";
      const cur = yearMap.get(y) || { year: y, orders: 0, rev: 0, cost: 0 };
      cur.orders += 1;
      cur.rev += Math.round(Number(s.netRevenuePaise) || 0);
      cur.cost += Math.round(Number(s.netCostPaise) || 0);
      yearMap.set(y, cur);
    }
    const expYearMap = new Map();
    for (const e of expenses) {
      const y = (e.dateKey || "").slice(0, 4) || "Unknown";
      expYearMap.set(y, (expYearMap.get(y) || 0) + Math.round(Number(e.amountPaise) || 0));
    }
    const years = Array.from(new Set([...yearMap.keys(), ...expYearMap.keys()])).sort();
    const rows = years.map((y) => {
      const item = yearMap.get(y) || { orders: 0, rev: 0, cost: 0 };
      const exp = expYearMap.get(y) || 0;
      const gp = item.rev - item.cost;
      const np = gp - exp;
      return {
        cells: [
          y,
          String(item.orders),
          moneyPair(item.rev).ui,
          moneyPair(item.cost).ui,
          moneyPair(gp).ui,
          moneyPair(exp).ui,
          moneyPair(np).ui,
        ],
        pdfCells: [
          y,
          String(item.orders),
          moneyPair(item.rev).pdf,
          moneyPair(item.cost).pdf,
          moneyPair(gp).pdf,
          moneyPair(exp).pdf,
          moneyPair(np).pdf,
        ],
      };
    });
    return {
      title: "Annual Sales Report",
      dateRangeLabel: bounds.label,
      headers: ["Year", "Orders", "Revenue", "COGS", "Gross Profit", "Expenses", "Net Profit"],
      rows,
      totals: [
        ["Sales Revenue", moneyPair(kpis.salesRevenuePaise)],
        ["Gross Profit", moneyPair(kpis.grossProfitPaise)],
        ["Net Profit", moneyPair(kpis.netProfitPaise)],
      ],
    };
  }

  if (reportType === "product_sales") {
    const map = new Map();
    for (const sale of activeSales) {
      for (const item of sale.items || []) {
        const netQty = Math.max(0, Number(item.netQuantity ?? item.quantity) || 0);
        if (netQty <= 0) continue;
        const cur = map.get(item.productId) || {
          name: item.productName || "Product",
          sku: item.sku || "-",
          units: 0,
          rev: 0,
          cost: 0,
        };
        cur.units += netQty;
        cur.rev += Math.round(Number(item.netRevenuePaise ?? item.lineRevenuePaise) || 0);
        cur.cost += Math.round(Number(item.netCostPaise ?? item.lineCostPaise) || 0);
        map.set(item.productId, cur);
      }
    }
    const sorted = Array.from(map.values()).sort((a, b) => b.rev - a.rev);
    const rows = sorted.map((p) => {
      const gp = p.rev - p.cost;
      return {
        cells: [
          p.name,
          p.sku,
          String(p.units),
          moneyPair(p.rev).ui,
          moneyPair(p.cost).ui,
          moneyPair(gp).ui,
        ],
        pdfCells: [
          p.name,
          p.sku,
          String(p.units),
          moneyPair(p.rev).pdf,
          moneyPair(p.cost).pdf,
          moneyPair(gp).pdf,
        ],
      };
    });
    return {
      title: "Product-Wise Sales Report",
      dateRangeLabel: bounds.label,
      headers: ["Product", "SKU", "Units Sold", "Revenue", "COGS", "Gross Profit"],
      rows,
      totals: [
        ["Total Units Sold", String(kpis.totalProductsSold)],
        ["Sales Revenue", moneyPair(kpis.salesRevenuePaise)],
        ["Gross Profit", moneyPair(kpis.grossProfitPaise)],
      ],
    };
  }

  if (reportType === "store_sales") {
    const rows = charts.storeSeries.map((s) => ({
      cells: [
        s.label,
        String(s.orders),
        moneyPair(s.revenuePaise).ui,
        moneyPair(s.profitPaise).ui,
      ],
      pdfCells: [
        s.label,
        String(s.orders),
        moneyPair(s.revenuePaise).pdf,
        moneyPair(s.profitPaise).pdf,
      ],
    }));
    return {
      title: "Store-Wise Sales Report",
      dateRangeLabel: bounds.label,
      headers: ["Store", "Orders", "Sales Revenue", "Gross Profit"],
      rows,
      totals: [
        ["Total Orders", String(kpis.totalCompletedOrders)],
        ["Total Revenue", moneyPair(kpis.salesRevenuePaise)],
        ["Gross Profit", moneyPair(kpis.grossProfitPaise)],
      ],
    };
  }

  if (reportType === "inventory") {
    const rows = products.map((p) => {
      const s1 = p.storeStockSummary?.["store-1"] ?? 0;
      const s2 = p.storeStockSummary?.["store-2"] ?? 0;
      const sizeSummary = (p.sizes || [])
        .map((sz) => `${sz.label}:${sz.stock}`)
        .join(" | ");
      return {
        cells: [
          p.name,
          p.sku || "-",
          p.category,
          String(s1),
          String(s2),
          String(p.totalStock || 0),
          sizeSummary || "None",
          p.status,
        ],
        pdfCells: [
          p.name,
          p.sku || "-",
          p.category,
          String(s1),
          String(s2),
          String(p.totalStock || 0),
          sizeSummary || "None",
          p.status,
        ],
      };
    });
    return {
      title: "ZYVN Inventory & Store Stock Report",
      dateRangeLabel: `Snapshot as of ${toLocalDateKey()}`,
      headers: ["Product", "SKU", "Category", "Store 1", "Store 2", "Total Stock", "Sizes", "Status"],
      rows,
      totals: [
        ["Total Products", String(products.length)],
        ["Total Available Pairs", String(kpis.availableStock)],
        ["Low-Stock Products", String(kpis.lowStockCount)],
        ["Out-of-Stock Products", String(kpis.outOfStockCount)],
      ],
    };
  }

  if (reportType === "expenses") {
    const rows = analytics.filteredExpenses.map((e) => ({
      cells: [
        e.dateKey,
        e.category,
        e.storeName || (e.storeId === "all" ? "All Stores" : e.storeId),
        e.description || "-",
        moneyPair(e.amountPaise).ui,
      ],
      pdfCells: [
        e.dateKey,
        e.category,
        e.storeName || (e.storeId === "all" ? "All Stores" : e.storeId),
        e.description || "-",
        moneyPair(e.amountPaise).pdf,
      ],
    }));
    return {
      title: "Operating Expenses Report",
      dateRangeLabel: bounds.label,
      headers: ["Date", "Category", "Store", "Description", "Amount"],
      rows,
      totals: [
        ["Expense Entries", String(rows.length)],
        ["Total Business Expenses", moneyPair(kpis.totalExpensesPaise)],
      ],
    };
  }

  if (reportType === "gross_profit") {
    const rows = [
      {
        cells: ["Total Sales Revenue (Net of Returns)", moneyPair(kpis.salesRevenuePaise).ui],
        pdfCells: ["Total Sales Revenue (Net of Returns)", moneyPair(kpis.salesRevenuePaise).pdf],
      },
      {
        cells: ["Less: Cost of Goods Sold (COGS)", moneyPair(kpis.cogsPaise).ui],
        pdfCells: ["Less: Cost of Goods Sold (COGS)", moneyPair(kpis.cogsPaise).pdf],
      },
      {
        cells: ["Gross Profit", moneyPair(kpis.grossProfitPaise).ui],
        pdfCells: ["Gross Profit", moneyPair(kpis.grossProfitPaise).pdf],
      },
      {
        cells: ["Gross Profit Margin (%)", `${kpis.profitMarginPct}%`],
        pdfCells: ["Gross Profit Margin (%)", `${kpis.profitMarginPct}%`],
      },
    ];
    return {
      title: "Gross Profit Statement",
      dateRangeLabel: bounds.label,
      headers: ["Metric", "Amount / Value"],
      rows,
      totals: [
        ["Gross Profit", moneyPair(kpis.grossProfitPaise)],
        ["Gross Margin", `${kpis.profitMarginPct}%`],
      ],
    };
  }

  // net_profit
  const rows = [
    {
      cells: ["Sales Revenue", moneyPair(kpis.salesRevenuePaise).ui],
      pdfCells: ["Sales Revenue", moneyPair(kpis.salesRevenuePaise).pdf],
    },
    {
      cells: ["Cost of Goods Sold (COGS)", moneyPair(kpis.cogsPaise).ui],
      pdfCells: ["Cost of Goods Sold (COGS)", moneyPair(kpis.cogsPaise).pdf],
    },
    {
      cells: ["Gross Profit", moneyPair(kpis.grossProfitPaise).ui],
      pdfCells: ["Gross Profit", moneyPair(kpis.grossProfitPaise).pdf],
    },
    {
      cells: ["Total Operating Expenses", moneyPair(kpis.totalExpensesPaise).ui],
      pdfCells: ["Total Operating Expenses", moneyPair(kpis.totalExpensesPaise).pdf],
    },
    {
      cells: ["Net Profit", moneyPair(kpis.netProfitPaise).ui],
      pdfCells: ["Net Profit", moneyPair(kpis.netProfitPaise).pdf],
    },
    {
      cells: ["Actual Cash Collected", moneyPair(kpis.cashReceivedPaise).ui],
      pdfCells: ["Actual Cash Collected", moneyPair(kpis.cashReceivedPaise).pdf],
    },
    {
      cells: ["Pending Receivables", moneyPair(kpis.pendingPaymentsPaise).ui],
      pdfCells: ["Pending Receivables", moneyPair(kpis.pendingPaymentsPaise).pdf],
    },
    {
      cells: ["Refunds / Returns", moneyPair(kpis.refundsPaise).ui],
      pdfCells: ["Refunds / Returns", moneyPair(kpis.refundsPaise).pdf],
    },
  ];

  return {
    title: "Net Profit Statement",
    dateRangeLabel: bounds.label,
    headers: ["Statement Line Item", "Amount"],
    rows,
    totals: [
      ["Gross Profit", moneyPair(kpis.grossProfitPaise)],
      ["Operating Expenses", moneyPair(kpis.totalExpensesPaise)],
      ["Net Profit", moneyPair(kpis.netProfitPaise)],
    ],
  };
}

function escapeCsvCell(val) {
  const str = String(val ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadReportCsv(dataset, fileBase = "zyvn-report") {
  const lines = [];
  lines.push(`"ZYVN FOOTWEAR — ${dataset.title}"`);
  lines.push(`"Period","${escapeCsvCell(dataset.dateRangeLabel)}"`);
  lines.push(`"Generated","${toLocalDateKey()}"`);
  lines.push("");
  lines.push(dataset.headers.map(escapeCsvCell).join(","));
  for (const row of dataset.rows) {
    lines.push(row.cells.map(escapeCsvCell).join(","));
  }
  if (dataset.totals?.length) {
    lines.push("");
    lines.push('"SUMMARY TOTALS"');
    for (const [label, valObj] of dataset.totals) {
      const valueText = typeof valObj === "string" ? valObj : valObj.ui;
      lines.push(`${escapeCsvCell(label)},${escapeCsvCell(valueText)}`);
    }
  }

  const blob = new Blob([`\uFEFF${lines.join("\n")}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileBase}-${toLocalDateKey()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function downloadReportPdf(dataset, fileBase = "zyvn-report") {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({
    orientation: dataset.headers.length > 6 ? "landscape" : "portrait",
    unit: "pt",
    format: "a4",
  });

  // Branded black header bar
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(8, 8, 8);
  doc.rect(0, 0, pageWidth, 68, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("ZYVN", 36, 32);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(197, 197, 197);
  doc.text(dataset.title.toUpperCase(), 36, 50);

  doc.setFontSize(9);
  doc.text(`Period: ${dataset.dateRangeLabel}`, pageWidth - 36, 32, { align: "right" });
  doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, pageWidth - 36, 48, {
    align: "right",
  });

  autoTable(doc, {
    startY: 88,
    head: [dataset.headers],
    body: dataset.rows.map((r) => r.pdfCells),
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [17, 17, 17],
      lineColor: [226, 226, 226],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [17, 17, 17],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [248, 248, 248],
    },
    margin: { left: 36, right: 36 },
  });

  if (dataset.totals?.length) {
    const finalY = (doc.lastAutoTable?.finalY || 120) + 20;
    autoTable(doc, {
      startY: finalY,
      head: [["Summary Metric", "Total"]],
      body: dataset.totals.map(([label, valObj]) => [
        label,
        typeof valObj === "string" ? valObj : valObj.pdf,
      ]),
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 9,
        cellPadding: 6,
        textColor: [17, 17, 17],
      },
      headStyles: {
        fillColor: [38, 38, 38],
        textColor: [255, 255, 255],
      },
      tableWidth: 280,
      margin: { left: 36 },
    });
  }

  doc.save(`${fileBase}-${toLocalDateKey()}.pdf`);
}
