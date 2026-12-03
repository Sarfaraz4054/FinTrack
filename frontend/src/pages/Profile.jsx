import { useState } from "react";
import { LogOut, Moon, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getErrorMessage } from "../services/api";
import * as authService from "../services/authService";

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user.name);
  const [savingName, setSavingName] = useState(false);
  const [pw, setPw] = useState({ current_password: "", new_password: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  async function saveName(event) {
    event.preventDefault();
    if (name.trim().length < 2) return toast.error("Name must be at least 2 characters");
    setSavingName(true);
    try {
      setUser(await authService.updateProfile({ name: name.trim() }));
      toast.success("Profile updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    setPwError("");
    if (pw.new_password.length < 8) return setPwError("New password needs at least 8 characters");
    if (!/[A-Za-z]/.test(pw.new_password) || !/\d/.test(pw.new_password))
      return setPwError("New password needs at least one letter and one number");
    if (pw.new_password !== pw.confirm) return setPwError("New passwords do not match");
    setSavingPw(true);
    try {
      await authService.changePassword({
        current_password: pw.current_password,
        new_password: pw.new_password,
      });
      toast.success("Password changed");
      setPw({ current_password: "", new_password: "", confirm: "" });
    } catch (err) {
      setPwError(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const setPwField = (field) => (e) => setPw({ ...pw, [field]: e.target.value });

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Profile &amp; settings</h1>
          <p>Manage your account and preferences.</p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3 className="mb-4">Profile</h3>
          <form onSubmit={saveName} className="stack" noValidate>
            <div className="field">
              <label htmlFor="p-name">Full name</label>
              <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="p-email">Email</label>
              <input id="p-email" value={user.email} disabled />
              <span className="field-hint">Email cannot be changed.</span>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" disabled={savingName}>{savingName ? "Saving..." : "Save changes"}</button>
            </div>
          </form>
        </section>

        <section className="card">
          <h3 className="mb-4">Change password</h3>
          <form onSubmit={savePassword} className="stack" noValidate>
            {pwError && <div className="form-error" role="alert">{pwError}</div>}
            <div className="field">
              <label htmlFor="pw-current">Current password</label>
              <input id="pw-current" type="password" autoComplete="current-password"
                value={pw.current_password} onChange={setPwField("current_password")} />
            </div>
            <div className="field">
              <label htmlFor="pw-new">New password</label>
              <input id="pw-new" type="password" autoComplete="new-password"
                value={pw.new_password} onChange={setPwField("new_password")} />
            </div>
            <div className="field">
              <label htmlFor="pw-confirm">Confirm new password</label>
              <input id="pw-confirm" type="password" autoComplete="new-password"
                value={pw.confirm} onChange={setPwField("confirm")} />
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" disabled={savingPw}>{savingPw ? "Updating..." : "Update password"}</button>
            </div>
          </form>
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3 className="mb-4">Appearance</h3>
          <p className="muted mb-4">Current theme: <strong>{theme}</strong></p>
          <button className="btn btn-secondary" onClick={toggleTheme}>
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            Switch to {theme === "light" ? "dark" : "light"} theme
          </button>
        </section>
        <section className="card">
          <h3 className="mb-4">Session</h3>
          <p className="muted mb-4">Logging out clears your session cookie.</p>
          <button className="btn btn-danger" onClick={handleLogout}><LogOut size={16} /> Log out</button>
        </section>
      </div>
    </>
  );
}
