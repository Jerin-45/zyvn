import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatInrFromPaise, fromPaise } from "../../utils/money";

const MONOCHROME_PIE_COLORS = ["#111111", "#4A4A4A", "#7A7A7A", "#B0B0B0", "#D4D4D4"];

function ChartCard({ title, subtitle, hasData, emptyText, children }) {
  return (
    <section className="border border-[#E2E2E2] bg-white p-5">
      <div className="border-b border-[#ECECEC] pb-3">
        <h3 className="font-serif text-xl text-[#111111]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[11px] text-[#666666]">{subtitle}</p>}
      </div>

      {hasData ? (
        <div className="mt-4 h-64 w-full">{children}</div>
      ) : (
        <div className="mt-4 flex h-56 items-center justify-center border border-dashed border-[#E2E2E2] bg-[#FAFAFA] px-4 text-center text-xs text-[#666666]">
          {emptyText}
        </div>
      )}
    </section>
  );
}

function formatAxisRupees(val) {
  if (!Number.isFinite(val)) return "₹0";
  if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
  return `₹${val}`;
}

function currencyTooltipFormatter(value, name) {
  return [formatInrFromPaise(Math.round(Number(value || 0) * 100)), name];
}

/**
 * 9 Real-Time Monochrome Business Charts (Recharts)
 * Zero fake data: renders clean empty states when real transactions are 0.
 */
export function DashboardCharts({ charts }) {
  const dailyData = (charts?.dailySeries || []).map((d) => ({
    label: d.label,
    Revenue: fromPaise(d.revenuePaise),
    COGS: fromPaise(d.cogsPaise),
    GrossProfit: fromPaise(d.grossProfitPaise),
    Expenses: fromPaise(d.expensesPaise),
    NetProfit: fromPaise(d.netProfitPaise),
  }));

  const weeklyData = (charts?.weeklySeries || []).map((w) => ({
    label: w.label,
    Revenue: fromPaise(w.revenuePaise),
    GrossProfit: fromPaise(w.grossProfitPaise),
  }));

  const monthlyData = (charts?.monthlySeries || []).map((m) => ({
    label: m.label,
    Revenue: fromPaise(m.revenuePaise),
    GrossProfit: fromPaise(m.grossProfitPaise),
    NetProfit: fromPaise(m.netProfitPaise),
  }));

  const storeData = (charts?.storeSeries || []).map((s) => ({
    label: s.label,
    Revenue: fromPaise(s.revenuePaise),
    GrossProfit: fromPaise(s.profitPaise),
  }));
  const hasStoreSales = storeData.some((s) => s.Revenue > 0 || s.GrossProfit !== 0);

  const channelData = (charts?.channelSeries || []).map((c) => ({
    name: c.channel,
    value: fromPaise(c.revenuePaise),
    orders: c.orders,
  }));

  const bestSellerData = (charts?.bestSellerSeries || []).map((p) => ({
    name: p.name.length > 16 ? `${p.name.slice(0, 16)}…` : p.name,
    Units: p.unitsSold,
    Revenue: fromPaise(p.revenuePaise),
  }));

  const expenseCatData = (charts?.expenseCategorySeries || []).map((e) => ({
    category: e.category,
    Amount: fromPaise(e.amountPaise),
  }));

  const movementData = charts?.stockMovementSeries || [];
  const hasMovements = movementData.some((m) => m.units > 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Daily Sales Chart */}
      <ChartCard
        title="1. Daily Sales Revenue"
        subtitle="Confirmed net sales across active date filter"
        hasData={dailyData.some((d) => d.Revenue > 0)}
        emptyText="No confirmed daily sales in this period yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={dailyData}>
            <CartesianGrid stroke="#EFEFEF" strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#555555" }} />
            <YAxis tickFormatter={formatAxisRupees} tick={{ fontSize: 11, fill: "#555555" }} />
            <Tooltip formatter={currencyTooltipFormatter} />
            <Area
              type="monotone"
              dataKey="Revenue"
              stroke="#111111"
              fill="#D4D4D4"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 2. Weekly Sales Chart */}
      <ChartCard
        title="2. Weekly Sales & Gross Profit"
        subtitle="Weekly revenue compared with gross profit"
        hasData={weeklyData.length > 0}
        emptyText="No weekly sales data available yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeklyData}>
            <CartesianGrid stroke="#EFEFEF" strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#555555" }} />
            <YAxis tickFormatter={formatAxisRupees} tick={{ fontSize: 11, fill: "#555555" }} />
            <Tooltip formatter={currencyTooltipFormatter} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Revenue" fill="#111111" />
            <Bar dataKey="GrossProfit" name="Gross Profit" fill="#8C8C8C" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 3. Monthly Revenue & Profit Comparison */}
      <ChartCard
        title="3. Monthly Revenue vs Profit"
        subtitle="Monthly revenue, gross profit, and net profit"
        hasData={monthlyData.length > 0}
        emptyText="No monthly revenue or expense data in this range yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthlyData}>
            <CartesianGrid stroke="#EFEFEF" strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#555555" }} />
            <YAxis tickFormatter={formatAxisRupees} tick={{ fontSize: 11, fill: "#555555" }} />
            <Tooltip formatter={currencyTooltipFormatter} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Revenue" fill="#111111" />
            <Bar dataKey="GrossProfit" name="Gross Profit" fill="#666666" />
            <Bar dataKey="NetProfit" name="Net Profit" fill="#B5B5B5" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 4. Store-Wise Sales Comparison */}
      <ChartCard
        title="4. Store-Wise Sales Comparison"
        subtitle="Confirmed sales revenue & profit by fulfilling store"
        hasData={hasStoreSales}
        emptyText="Record store sales to compare Store 1 vs Store 2."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={storeData}>
            <CartesianGrid stroke="#EFEFEF" strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#555555" }} />
            <YAxis tickFormatter={formatAxisRupees} tick={{ fontSize: 11, fill: "#555555" }} />
            <Tooltip formatter={currencyTooltipFormatter} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Revenue" fill="#111111" />
            <Bar dataKey="GrossProfit" name="Gross Profit" fill="#787878" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 5. Sales Channel Distribution */}
      <ChartCard
        title="5. Sales Channel Distribution"
        subtitle="Revenue split across in-store & WhatsApp orders"
        hasData={channelData.some((c) => c.value > 0)}
        emptyText="No confirmed orders across channels yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={channelData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={82}
              label={({ name }) => name}
            >
              {channelData.map((_, idx) => (
                <Cell
                  key={idx}
                  fill={MONOCHROME_PIE_COLORS[idx % MONOCHROME_PIE_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip formatter={currencyTooltipFormatter} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 6. Best-Selling Products */}
      <ChartCard
        title="6. Best-Selling Products"
        subtitle="Top silhouettes ranked by net pairs sold"
        hasData={bestSellerData.length > 0}
        emptyText="No product units sold in this period yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bestSellerData}>
            <CartesianGrid stroke="#EFEFEF" strokeDasharray="3 3" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#555555" }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#555555" }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Units" name="Units Sold" fill="#111111" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 7. Expense Category Breakdown */}
      <ChartCard
        title="7. Expense Category Breakdown"
        subtitle="Operating expenses by category"
        hasData={expenseCatData.length > 0}
        emptyText="No business operating expenses recorded in this period."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={expenseCatData} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid stroke="#EFEFEF" strokeDasharray="3 3" />
            <XAxis
              type="number"
              tickFormatter={formatAxisRupees}
              tick={{ fontSize: 10, fill: "#555555" }}
            />
            <YAxis
              type="category"
              dataKey="category"
              width={110}
              tick={{ fontSize: 10, fill: "#555555" }}
            />
            <Tooltip formatter={currencyTooltipFormatter} />
            <Bar dataKey="Amount" fill="#2A2A2A" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 8. Stock Movement Chart */}
      <ChartCard
        title="8. Stock Movement Summary"
        subtitle="Units added, sold, transferred, and returned"
        hasData={hasMovements}
        emptyText="No inventory movements recorded in this date window."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={movementData}>
            <CartesianGrid stroke="#EFEFEF" strokeDasharray="3 3" />
            <XAxis dataKey="type" tick={{ fontSize: 10, fill: "#555555" }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#555555" }} />
            <Tooltip />
            <Bar dataKey="units" name="Pairs" fill="#111111" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 9. Profit Trends (Full-width spanning 2 cols on desktop) */}
      <div className="lg:col-span-2">
        <ChartCard
          title="9. Revenue, COGS, Expenses & Net Profit Trend"
          subtitle="Tracks net profit after COGS and operating expenses"
          hasData={dailyData.length > 0}
          emptyText="Record confirmed sales or operating expenses to inspect profit trends."
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyData}>
              <CartesianGrid stroke="#EFEFEF" strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#555555" }} />
              <YAxis tickFormatter={formatAxisRupees} tick={{ fontSize: 11, fill: "#555555" }} />
              <Tooltip formatter={currencyTooltipFormatter} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="Revenue" stroke="#111111" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="GrossProfit" name="Gross Profit" stroke="#666666" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Expenses" stroke="#A1A1A1" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
              <Line type="monotone" dataKey="NetProfit" name="Net Profit" stroke="#000000" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
