import { NavLink, Link } from "react-router-dom";
import {
  ArrowLeftRight, BarChart3, LayoutDashboard, PiggyBank, PlusCircle, Settings, TrendingUp, Wallet,
} from "lucide-react";

const LINKS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight, end: true },
  { to: "/transactions/new", label: "Add transaction", icon: PlusCircle },
  { to: "/budgets", label: "Budgets", icon: Wallet },
  { to: "/goals", label: "Savings goals", icon: PiggyBank },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/profile", label: "Profile & settings", icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <div className={`sidebar-overlay ${open ? "open" : ""}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? "open" : ""}`} aria-label="Main navigation">
        <Link to="/dashboard" className="brand">
          <span className="brand-mark">
            <TrendingUp size={18} />
          </span>
          FinTrack
        </Link>
        <nav className="nav">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">Take control of your money.</div>
      </aside>
    </>
  );
}
