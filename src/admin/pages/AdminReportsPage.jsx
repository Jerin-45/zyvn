import { useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { subscribeAllProducts } from "../../services/productService";
import { subscribeSales } from "../../services/salesService";
import { subscribeExpenses } from "../../services/expenseService";
import { subscribeInventoryMovements } from "../../services/inventoryService";
import { subscribeAdminSettings } from "../../services/settingsService";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import {
  CHANNEL_FILTER_OPTIONS,
  computeBusinessAnalytics,
  DATE_FILTER_OPTIONS,
} from "../../utils/analytics";
import {
  buildReportDataset,
  downloadReportCsv,
  downloadReportPdf,
  REPORT_TYPES,
} from "../../utils/reportExport";
import { toLocalDateKey } from "../../utils/money";

export function AdminReportsPage() {
  useDocumentTitle("Business Reports", "Export branded PDF and CSV financial and inventory reports.");

  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [movements, setMovements] = useState([]);
  const [lowStockThreshold, setLowStockThreshold] = useState(3);
  const [loading, setLoading] = useState(true);

  const [reportType, setReportType] = useState("daily_sales");
  const [datePreset, setDatePreset] = useState("this_month");
  const [customStart, setCustomStart] = useState(toLocalDateKey());
  const [customEnd, setCustomEnd] = useState(toLocalDateKey());
  const [channelFilter, setChannelFilter] = useState("all");
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    const unsubP = subscribeAllProducts((list) => {
      setProducts(list);
      setLoading(false);
    }, () => setLoading(false));
    const unsubS = subscribeSales((list) => setSales(list), () => {});
    const unsubE = subscribeExpenses((list) => setExpenses(list), () => {});
    const unsubM = subscribeInventoryMovements((list) => setMovements(list), () => {});
    const unsubA = subscribeAdminSettings(
      (s) => setLowStockThreshold(s.lowStockThreshold ?? 3),
      () => {}
    );
    return () => {
      unsubP();
      unsubS();
      unsubE();
      unsubM();
      unsubA();
    };
  }, []);

  const analytics = useMemo(
    () =>
      computeBusinessAnalytics({
        sales,
        expenses,
        products,
        movements,
        datePreset,
        customStart,
        customEnd,
        channelFilter,
        lowStockThreshold,
      }),
    [
      sales,
      expenses,
      products,
      movements,
      datePreset,
      customStart,
      customEnd,
      channelFilter,
      lowStockThreshold,
    ]
  );

  const dataset = useMemo(
    () => buildReportDataset(reportType, analytics, products, expenses),
    [reportType, analytics, products, expenses]
  );

  async function handleExportPdf() {
    if (exportingPdf) return;
    try {
      setExportingPdf(true);
      await downloadReportPdf(dataset, `zyvn-${reportType}`);
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <div className="space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Financial Statements & Exports
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Business Reports
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => downloadReportCsv(dataset, `zyvn-${reportType}`)}
            className="zyvn-btn inline-flex min-h-[44px] items-center gap-2 border border-[#111111] bg-white px-4 py-2.5 text-xs tracking-[0.16em] text-[#111111] uppercase hover:bg-[#EFEFEF]"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleExportPdf}
            className="zyvn-btn inline-flex min-h-[44px] items-center gap-2 border border-[#111111] bg-[#111111] px-5 py-2.5 text-xs font-medium tracking-[0.16em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50"
          >
            {exportingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            <span>{exportingPdf ? "Generating PDF..." : "Download PDF"}</span>
          </button>
        </div>
      </div>

      {/* Report Configuration Controls */}
      <div className="grid grid-cols-1 gap-4 border border-[#E2E2E2] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
            Report Type
          </label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
          >
            {REPORT_TYPES.map((rt) => (
              <option key={rt.value} value={rt.value}>
                {rt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
            Date Period
          </label>
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
          >
            {DATE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
            Channel / Store Filter
          </label>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
          >
            {CHANNEL_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {datePreset === "custom" ? (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
                From
              </label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-2.5 py-2 text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
                To
              </label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-2.5 py-2 text-xs text-[#111111]"
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-center border border-[#E2E2E2] bg-[#FAFAFA] px-4 py-2 text-xs">
            <span className="text-[10px] tracking-[0.14em] text-[#666666] uppercase">
              Active Window
            </span>
            <span className="mt-0.5 font-medium text-[#111111]">
              {dataset.dateRangeLabel}
            </span>
          </div>
        )}
      </div>

      {/* Report Summary Totals */}
      {dataset.totals?.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {dataset.totals.map(([label, valObj]) => (
            <div key={label} className="border border-[#E2E2E2] bg-white p-4">
              <p className="text-[10px] tracking-[0.16em] text-[#666666] uppercase">
                {label}
              </p>
              <p className="mt-2 font-serif text-2xl text-[#111111]">
                {typeof valObj === "string" ? valObj : valObj.ui}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Report Data Preview */}
      <div className="border border-[#E2E2E2] bg-white">
        <div className="flex items-center justify-between border-b border-[#ECECEC] px-5 py-4">
          <div>
            <h2 className="font-serif text-2xl text-[#111111]">{dataset.title}</h2>
            <p className="text-xs text-[#666666]">{dataset.dateRangeLabel}</p>
          </div>
          <Download className="h-4 w-4 text-[#666666]" />
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
          </div>
        ) : dataset.rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-serif text-2xl text-[#111111]">
              No transactions for selected period
            </p>
            <p className="mt-2 text-sm text-[#666666]">
              Adjust your date filter above or record confirmed sales/expenses first.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[#E2E2E2] bg-[#FAFAFA] text-[10px] tracking-[0.16em] text-[#555555] uppercase">
                <tr>
                  {dataset.headers.map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {dataset.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#FAFAFA]">
                    {row.cells.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-3 text-[#111111]">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
