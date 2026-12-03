import { useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Download, Percent, PiggyBank, TrendingDown, TrendingUp } from "lucide-react";
import BreakdownList from "../components/BreakdownList.jsx";
import BudgetProgress from "../components/BudgetProgress.jsx";
import ChartCard from "../components/ChartCard.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import SkeletonLoader from "../components/SkeletonLoader.jsx";
import StatCard from "../components/StatCard.jsx";
import { useToast } from "../context/ToastContext.jsx";
import useFetch from "../hooks/useFetch.js";
import { getErrorMessage } from "../services/api";
import { reports } from "../services/financeService";
import { axisProps, COLORS, tooltipProps } from "../utils/chart.js";
import {
  currentMonthValue, formatCompact, formatMoney, monthLabel, parseMonthValue, todayISO,
} from "../utils/format.js";

const money = (v) => formatMoney(v);

function Stats({ report }) {
  return (
    <div className="stats-grid">
      <StatCard title="Income" value={formatMoney(report.income)} icon={TrendingUp} tone="success" />
      <StatCard title="Expenses" value={formatMoney(report.expenses)} icon={TrendingDown} tone="danger" />
      <StatCard title="Savings" value={formatMoney(report.savings)} icon={PiggyBank}
        tone={report.savings >= 0 ? "success" : "danger"} />
      <StatCard title="Savings rate" value={`${report.savings_rate}%`} icon={Percent} tone="warning" />
    </div>
  );
}

function CategoryDonut({ items, title, subtitle }) {
  return (
    <div className="stack">
      <ChartCard title={title} subtitle={subtitle} isEmpty={items.length === 0} height={240}
        emptyMessage="No data for this period.">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={items} dataKey="total" nameKey="name" innerRadius="55%" outerRadius="85%"
              paddingAngle={2} stroke="none">
              {items.map((i) => <Cell key={i.category_id} fill={i.color} />)}
            </Pie>
            <Tooltip {...tooltipProps} formatter={money} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>
      <div className="card"><BreakdownList items={items} /></div>
    </div>
  );
}

function Async({ state, children }) {
  if (state.error) return <ErrorMessage message={state.error} onRetry={state.reload} />;
  if (state.loading && !state.data) return <SkeletonLoader count={4} height={90} />;
  return children(state.data);
}

function change(current, previous) {
  if (!previous) return "-";
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

function MonthlyReport() {
  const [month, setMonth] = useState(currentMonthValue());
  const { year, month: m } = parseMonthValue(month);
  const state = useFetch(() => reports.monthly({ year, month: m }), [month]);
  return (
    <>
      <div className="row mb-4">
        <label htmlFor="rep-month" className="muted">Month</label>
        <input id="rep-month" className="input" type="month" value={month} style={{ width: "auto" }}
          onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>
      <Async state={state}>
        {(r) => (
          <>
            <Stats report={r} />
            <div className="grid-2">
              <CategoryDonut items={r.expense_breakdown} title="Expense breakdown" subtitle={monthLabel(month)} />
              <CategoryDonut items={r.income_breakdown} title="Income breakdown" subtitle={monthLabel(month)} />
            </div>
            <div className="grid-2">
              <section className="card">
                <h3 className="mb-4">Compared with the previous month</h3>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr><th></th><th className="num">This month</th><th className="num">Previous</th><th className="num">Change</th></tr>
                    </thead>
                    <tbody>
                      {[
                        ["Income", r.income, r.previous.income],
                        ["Expenses", r.expenses, r.previous.expenses],
                        ["Savings", r.savings, r.previous.savings],
                      ].map(([label, now, before]) => (
                        <tr key={label}>
                          <td>{label}</td>
                          <td className="num">{formatMoney(now)}</td>
                          <td className="num">{formatMoney(before)}</td>
                          <td className="num">{change(now, before)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="card">
                <h3>Budget performance</h3>
                {r.budgets.length === 0
                  ? <p className="muted mt-4">No budgets were set for this month.</p>
                  : r.budgets.map((b) => <BudgetProgress key={b.id} budget={b} />)}
              </section>
            </div>
          </>
        )}
      </Async>
    </>
  );
}

function YearlyReport() {
  const [year, setYear] = useState(new Date().getFullYear());
  const state = useFetch(() => reports.yearly({ year }), [year]);
  return (
    <>
      <div className="row mb-4">
        <label htmlFor="rep-year" className="muted">Year</label>
        <input id="rep-year" className="input" type="number" min="2000" max="2100" value={year}
          style={{ width: 110 }} onChange={(e) => e.target.value && setYear(Number(e.target.value))} />
      </div>
      <Async state={state}>
        {(r) => {
          const empty = r.months.every((x) => x.income === 0 && x.expenses === 0);
          return (
            <>
              <Stats report={r} />
              <div className="grid-2">
                <ChartCard title="Income vs expenses by month" subtitle={String(year)} isEmpty={empty}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={r.months} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="label" {...axisProps} />
                      <YAxis {...axisProps} tickFormatter={formatCompact} width={52} />
                      <Tooltip {...tooltipProps} formatter={money} />
                      <Legend />
                      <Bar dataKey="income" name="Income" fill={COLORS.income} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expenses" name="Expenses" fill={COLORS.expense} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>
                <ChartCard title="Savings trend" subtitle="Savings rate per month" isEmpty={empty}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={r.months} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="label" {...axisProps} />
                      <YAxis {...axisProps} unit="%" width={52} />
                      <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
                      <Line type="monotone" dataKey="savings_rate" name="Savings rate" stroke={COLORS.primary}
                        strokeWidth={3} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartCard>
              </div>
              <div className="grid-2">
                <section className="card"><h3 className="mb-4">Where the money went</h3><BreakdownList items={r.expense_breakdown} /></section>
                <section className="card"><h3 className="mb-4">Where the money came from</h3><BreakdownList items={r.income_breakdown} /></section>
              </div>
            </>
          );
        }}
      </Async>
    </>
  );
}

function RangeReport() {
  const [from, setFrom] = useState(`${currentMonthValue()}-01`);
  const [to, setTo] = useState(todayISO());
  const valid = from && to && from <= to;
  const state = useFetch(
    () => (valid ? reports.range({ date_from: from, date_to: to }) : Promise.resolve(null)),
    [from, to]
  );
  return (
    <>
      <div className="row wrap mb-4">
        <label htmlFor="r-from" className="muted">From</label>
        <input id="r-from" className="input" type="date" value={from} style={{ width: "auto" }}
          onChange={(e) => setFrom(e.target.value)} />
        <label htmlFor="r-to" className="muted">To</label>
        <input id="r-to" className="input" type="date" value={to} style={{ width: "auto" }}
          onChange={(e) => setTo(e.target.value)} />
      </div>
      {!valid && <p className="muted">Choose a valid date range (start on or before end).</p>}
      {valid && (
        <Async state={state}>
          {(r) => r && (
            <>
              <Stats report={r} />
              <div className="grid-2">
                <CategoryDonut items={r.expense_breakdown} title="Expense breakdown" />
                <CategoryDonut items={r.income_breakdown} title="Income breakdown" />
              </div>
            </>
          )}
        </Async>
      )}
    </>
  );
}

function ExportPanel() {
  const toast = useToast();
  const [range, setRange] = useState({ date_from: "", date_to: "", type: "" });
  const [busy, setBusy] = useState(false);
  const set = (name) => (e) => setRange({ ...range, [name]: e.target.value });

  async function download() {
    setBusy(true);
    try {
      await reports.exportCsv(range);
      toast.success("CSV downloaded");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card mt-4">
      <h3>Export transactions (CSV)</h3>
      <p className="muted mb-4">Leave the dates empty to export everything.</p>
      <div className="filters">
        <label className="filter"><span>From</span>
          <input className="input" type="date" value={range.date_from} onChange={set("date_from")} /></label>
        <label className="filter"><span>To</span>
          <input className="input" type="date" value={range.date_to} onChange={set("date_to")} /></label>
        <label className="filter"><span>Type</span>
          <select className="input" value={range.type} onChange={set("type")}>
            <option value="">All</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select></label>
        <button className="btn btn-primary" onClick={download} disabled={busy}>
          <Download size={16} /> {busy ? "Preparing..." : "Download CSV"}
        </button>
      </div>
    </section>
  );
}

const TABS = [
  { id: "monthly", label: "Monthly" },
  { id: "yearly", label: "Yearly" },
  { id: "range", label: "Custom range" },
];

export default function Reports() {
  const [tab, setTab] = useState("monthly");
  return (
    <>
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p>Understand your money over time.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} className="tab" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "monthly" && <MonthlyReport />}
      {tab === "yearly" && <YearlyReport />}
      {tab === "range" && <RangeReport />}
      <ExportPanel />
    </>
  );
}
