import { Link } from "react-router-dom";
import { BarChart3, PiggyBank, ShieldCheck, TrendingUp, Wallet, ArrowLeftRight } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const FEATURES = [
  { icon: ArrowLeftRight, title: "Track every transaction", text: "Log income and expenses with categories, payment methods and notes. Search and filter in seconds." },
  { icon: Wallet, title: "Budgets that warn you", text: "Set monthly and category budgets and get clear safe, warning and exceeded alerts." },
  { icon: PiggyBank, title: "Savings goals", text: "Save for a laptop, a trip or an emergency fund and watch the progress bar fill up." },
  { icon: BarChart3, title: "Charts and reports", text: "Monthly and yearly reports, category breakdowns and a CSV export for your records." },
  { icon: ShieldCheck, title: "Secure by design", text: "Argon2 password hashing, HTTP-only cookies and CSRF protection keep your data private." },
  { icon: TrendingUp, title: "See the big picture", text: "A dashboard with balance, savings rate and cash flow, all from your real data." },
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <>
      <header className="landing-nav">
        <Link to="/" className="brand">
          <span className="brand-mark"><TrendingUp size={18} /></span>
          FinTrack
        </Link>
        <div className="row">
          {user ? (
            <Link className="btn btn-primary" to="/dashboard">Open dashboard</Link>
          ) : (
            <>
              <Link className="btn btn-ghost" to="/login">Log in</Link>
              <Link className="btn btn-primary" to="/register">Get started</Link>
            </>
          )}
        </div>
      </header>
      <main>
        <section className="hero">
          <h1>Take control of <span className="accent">your money.</span></h1>
          <p>FinTrack helps you understand where your money goes, stick to a budget and reach your savings goals.</p>
          <div className="row">
            <Link className="btn btn-primary" to={user ? "/dashboard" : "/register"}>Start for free</Link>
            <a className="btn btn-secondary" href="#features">See features</a>
          </div>
        </section>
        <section className="features" id="features">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article className="card feature-card" key={title}>
              <span className="feature-icon"><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </section>
      </main>
      <footer className="footer">FinTrack - a full-stack portfolio project.</footer>
    </>
  );
}
