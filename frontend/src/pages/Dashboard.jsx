import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Percent, PiggyBank, Plus, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import BreakdownList from "../components/BreakdownList.jsx";
import BudgetProgress from "../components/BudgetProgress.jsx";
import CategoryBadge from "../components/CategoryBadge.jsx";
import ChartCard from "../components/ChartCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import SkeletonLoader from "../components/SkeletonLoader.jsx";
import StatCard from "../components/StatCard.jsx";
import useFetch from "../hooks/useFetch.js";
import { budgets, dashboard, goals } from "../services/financeService";
import { axisProps, COLORS, tooltipProps } from "../utils/chart.js";
import {
  currentMonthValue, formatCompact, formatDate, formatMoney, monthLabel, parseMonthValue,
} from "../utils/format.js";

const money = (v) => formatMoney(v);

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonthValue());

  const { data, loading, error, reload } = useFetch(async () => {
    const { year, month: m } = parseMonthValue(month);
    const [summary, overview, expenseBreakdown, recent, budgetList, goalList] = await Promise.all([
      dashboard.summary({ year, month: m }),
      dashboard.monthlyOverview({ months: 6, year, month: m }),
      dashboard.categoryBreakdown({ year, month: m, type: "expense" }),
      dashboard.recent({ limit: 6 }),
      budgets.list({ year, month: m }),
      goals.list(),
    ]);
    return { summary, overview, expenseBreakdown, recent, budgetList, goalList };
  }, [month]);

  const header = (
    <div className="page-header">
      <div>
        <h1>Dashboard</h1>
        <p>Your financial overview for {monthLabel(month)}.</p>
      </div>
      <div className="row wrap">
        <input className="input" type="month" value={month} aria-label="Select month"
          onChange={(e) => e.target.value && setMonth(e.target.value)} style={{ width: "auto" }} />
        <Link to="/transactions/new" className="btn btn-primary"><Plus size={16} /> Add transaction</Link>
      </div>
    </div>
  );

  if (error) return <>{header}<ErrorMessage message={error} onRetry={reload} /></>;
  if (loading && !data) {
    return <>{header}<SkeletonLoader count={4} height={110} /></>;
  }

  const { summary, overview, expenseBreakdown, recent, budgetList, goalList } = data;
  const months = overview.months;
  const noMonthlyData = months.every((m) => m.income === 0 && m.expenses === 0);
  const topCategory = expenseBreakdown.items[0];
  const savingsTone = summary.savings >= 0 ? "success" : "danger";

  return (
    <>
      {header}

      <div className="stats-grid">
        <StatCard title="Total balance" value={formatMoney(summary.total_balance)} icon={Wallet} hint="All time" />
        <StatCard title="Income this month" value={formatMoney(summary.income)} icon={TrendingUp} tone="success" />
        <StatCard title="Expenses this month" value={formatMoney(summary.expenses)} icon={TrendingDown} tone="danger" />
        <StatCard title="Savings this month" value={formatMoney(summary.savings)} icon={PiggyBank} tone={savingsTone} />
        <StatCard title="Savings rate" value={`${summary.savings_rate}%`} icon={Percent} tone="warning" hint="Savings / income" />
      </div>

      <div className="grid-2">
        <ChartCard title="Income vs expenses" subtitle="Last 6 months" isEmpty={noMonthlyData}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={months} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis {...axisProps} tickFormatter={formatCompact} width={52} />
              <Tooltip {...tooltipProps} formatter={money} />
              <Legend />
              <Bar dataKey="income" name="Income" fill={COLORS.income} radius={[6, 6, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill={COLORS.expense} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly spending trend" subtitle="Total expenses per month" isEmpty={noMonthlyData}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={months} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis {...axisProps} tickFormatter={formatCompact} width={52} />
              <Tooltip {...tooltipProps} formatter={money} />
              <Line type="monotone" dataKey="expenses" name="Expenses" stroke={COLORS.expense}
                strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid-2">
        <ChartCard title="Expenses by category" subtitle={monthLabel(month)}
          isEmpty={expenseBreakdown.items.length === 0} emptyMessage="No expenses recorded this month.">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={expenseBreakdown.items} dataKey="total" nameKey="name"
                innerRadius="58%" outerRadius="85%" paddingAngle={2} stroke="none">
                {expenseBreakdown.items.map((item) => (
                  <Cell key={item.category_id} fill={item.color} />
                ))}
              </Pie>
              <Tooltip {...tooltipProps} formatter={money} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Cash flow" subtitle="Net money in minus money out" isEmpty={noMonthlyData}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={months} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis {...axisProps} tickFormatter={formatCompact} width={52} />
              <Tooltip {...tooltipProps} formatter={money} />
              <Area type="monotone" dataKey="net" name="Net cash flow" stroke={COLORS.net}
                fill={COLORS.net} fillOpacity={0.18} strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="row between mb-4">
            <h3>Recent transactions</h3>
            <Link to="/transactions">View all</Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="No transactions yet" message="Add your first one to see it here." />
          ) : (
            <ul className="tx-list">
              {recent.map((tx) => (
                <li key={tx.id}>
                  <div>
                    <strong>{tx.title}</strong>
                    <div className="meta">{formatDate(tx.transaction_date)}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className={tx.type === "income" ? "text-success" : "text-danger"}>
                      <strong>{tx.type === "income" ? "+" : "-"}{formatMoney(tx.amount)}</strong>
                    </div>
                    <CategoryBadge category={tx.category} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h3 className="mb-4">Highest spending categories</h3>
          <BreakdownList items={expenseBreakdown.items} limit={5} />
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="row between">
            <h3>Budget overview</h3>
            <Link to="/budgets">Manage</Link>
          </div>
          {budgetList.length === 0 ? (
            <EmptyState title="No budgets this month"
              action={<Link to="/budgets" className="btn btn-primary">Create a budget</Link>} />
          ) : (
            budgetList.slice(0, 4).map((b) => <BudgetProgress key={b.id} budget={b} />)
          )}
        </section>

        <ChartCard title="Savings goal progress" subtitle="Percent of each goal saved"
          isEmpty={goalList.length === 0} emptyMessage="Create a savings goal to track it here.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={goalList.slice(0, 5)} layout="vertical" margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
              <XAxis type="number" domain={[0, 100]} unit="%" {...axisProps} />
              <YAxis type="category" dataKey="name" width={100} {...axisProps} />
              <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
              <Bar dataKey="percent_complete" name="Saved" fill={COLORS.primary} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3 className="mb-4">Financial summary</h3>
          <p>
            In {monthLabel(month)} you earned <strong>{formatMoney(summary.income)}</strong> and spent{" "}
            <strong>{formatMoney(summary.expenses)}</strong>.{" "}
            {summary.savings >= 0
              ? <>You saved <strong className="text-success">{formatMoney(summary.savings)}</strong> ({summary.savings_rate}% of your income).</>
              : <>You spent <strong className="text-danger">{formatMoney(Math.abs(summary.savings))}</strong> more than you earned.</>}
          </p>
          {topCategory && (
            <p className="mt-4 muted">
              Biggest expense category: <strong>{topCategory.name}</strong> ({topCategory.percent}% of spending).
            </p>
          )}
        </section>

        <section className="card">
          <h3 className="mb-4">Quick actions</h3>
          <div className="row wrap">
            <Link className="btn btn-primary" to="/transactions/new?type=income">Add income</Link>
            <Link className="btn btn-secondary" to="/transactions/new?type=expense">Add expense</Link>
            <Link className="btn btn-secondary" to="/budgets">Set a budget</Link>
            <Link className="btn btn-secondary" to="/goals">New savings goal</Link>
            <Link className="btn btn-secondary" to="/reports">View reports</Link>
          </div>
        </section>
      </div>
    </>
  );
}
