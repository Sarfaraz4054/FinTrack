import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TrendingUp } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getErrorMessage } from "../services/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm_password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Enter your full name";
    if (!EMAIL_PATTERN.test(form.email)) e.email = "Enter a valid email address";
    if (form.password.length < 8) e.password = "Use at least 8 characters";
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
      e.password = "Include at least one letter and one number";
    if (form.confirm_password !== form.password) e.confirm_password = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      await register({ ...form, name: form.name.trim(), email: form.email.trim() });
      toast.success("Account created. Welcome to FinTrack!");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const field = (name, label, type = "text", autoComplete) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name} name={name} type={type} value={form[name]} onChange={update}
        autoComplete={autoComplete} aria-invalid={Boolean(errors[name])}
      />
      {errors[name] && <span className="field-error" role="alert">{errors[name]}</span>}
    </div>
  );

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <span className="brand-mark"><TrendingUp size={20} /></span>
        <h2>Take control of your money.</h2>
        <p>Track every rupee, set budgets you can keep, and watch your savings grow.</p>
      </aside>
      <main className="auth-main">
        <div className="card auth-card">
          <h1>Create your account</h1>
          <p className="muted">It takes less than a minute.</p>
          <form onSubmit={handleSubmit} noValidate>
            {serverError && <div className="form-error" role="alert">{serverError}</div>}
            {field("name", "Full name", "text", "name")}
            {field("email", "Email", "email", "email")}
            {field("password", "Password", "password", "new-password")}
            {field("confirm_password", "Confirm password", "password", "new-password")}
            <button className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </form>
          <p className="muted mt-4">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
