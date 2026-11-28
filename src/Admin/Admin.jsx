import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Phone, Lock, Eye, EyeOff, User, Download, Search } from "lucide-react";
import * as XLSX from "xlsx"; // npm install xlsx
import { jwtDecode } from "jwt-decode";
import "../theme.css";
import "../Admin/Admin.css";
import ApiService from "../APIService/ApiService";

/* ---------- Config ---------- */
const ADMIN_ROLE = "ADMIN"; // must match the role value your login API returns
const PAGE_SIZE = 10;

const USERNAME_REGEX = /^(?=.*\d)[a-zA-Z][a-zA-Z0-9]{4,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$%^&+=!]).{8,}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;

const money = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(n) || 0);

const apiError = (err, fallback) => err?.response?.data?.message || fallback;

/* Turns the lookup inputs into { emailId } or { mobileNo }, or returns an error */
function buildIdentifier(method, value) {
  const v = value.trim();
  if (method === "email") {
    if (!v) return { error: "Enter the user's email." };
    if (!EMAIL_REGEX.test(v)) return { error: "Please enter a valid email address." };
    return { identifier: { emailId: v } };
  }
  if (!v) return { error: "Enter the user's mobile number." };
  if (!MOBILE_REGEX.test(v)) return { error: "Mobile number must be 10 digits and start with 6, 7, 8, or 9." };
  return { identifier: { mobileNo: v } };
}

/* ---------- Shared lookup bar (email or mobile) ---------- */
function LookupBar({ method, value, onMethod, onValue, onSubmit, busy, label }) {
  return (
    <form
      className="gv-ad-lookup"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      noValidate
    >
      <div className="gv-ad-seg" role="tablist" aria-label="Find user by">
        <button
          type="button"
          role="tab"
          aria-selected={method === "email"}
          className={method === "email" ? "active" : ""}
          onClick={() => onMethod("email")}
        >
          <Mail size={14} /> Email
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={method === "mobile"}
          className={method === "mobile" ? "active" : ""}
          onClick={() => onMethod("mobile")}
        >
          <Phone size={14} /> Mobile number
        </button>
      </div>

      <div className="gv-ad-lookup-row">
        <div className="gv-ad-input">
          {method === "email" ? <Mail size={16} /> : <Phone size={16} />}
          <input
            type={method === "email" ? "email" : "tel"}
            inputMode={method === "email" ? "email" : "numeric"}
            maxLength={method === "email" ? undefined : 10}
            value={value}
            onChange={(e) => onValue(method === "email" ? e.target.value : e.target.value.replace(/\D/g, ""))}
            placeholder={method === "email" ? "user@example.com" : "9876543210"}
            aria-label={method === "email" ? "User email" : "User mobile number"}
          />
        </div>
        <button type="submit" className="gv-ad-btn" disabled={busy}>
          <Search size={15} />
          {busy ? "Searching…" : label}
        </button>
      </div>
    </form>
  );
}

/* ====================================================================== */
export default function AdminPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("wallet"); // wallet | user | transactions

  /* ---- Guard: only admins ---- */
  useEffect(() => {
    const getRoleFromToken = async () => {
    const userRole = await ApiService.getRoleFromToken();
    
    if (userRole !== ADMIN_ROLE) navigate("/dashboard", { replace: true });

    }

    getRoleFromToken();
  }, [navigate]);

  /* ---- Stats ---- */
  const [stats, setStats] = useState({ totalCustomers: null, totalInvestment: null });
  const [statsError, setStatsError] = useState("");

  const loadStats = useCallback(async () => {
    try {
      setStatsError("");
      const response = await ApiService.getAdminDash(); // { totalCustomers, totalInvestment }
      setStats({ totalCustomers: response.customerCount, totalInvestment: response.totalInvestment });
    } catch (err) {
      setStatsError(apiError(err, "Could not load totals."));
    }

  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  /* ---- Excel export ---- */
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  async function handleExport() {
    try {
      setExporting(true);
      setExportError("");
      const res = await ApiService.adminExportData(); // { users: [], transactions: [] }
      const wb = XLSX.utils.book_new();
      // Never export password hashes
      const users = (res.users || []).map(({ password, ...rest }) => rest);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(users), "Users");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(res.transactions || []), "Transactions");
      const stamp = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `goldvault-data-${stamp}.xlsx`);
    } catch (err) {
      setExportError(apiError(err, "Export failed. Please try again."));
    } finally {
      setExporting(false);
    }
  }

  /* ---- Wallet ---- */
  const [walletMethod, setWalletMethod] = useState("email");
  const [walletValue, setWalletValue] = useState("");
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [wallet, setWallet] = useState(null);

  async function handleWallet() {
    const { identifier, error } = buildIdentifier(walletMethod, walletValue);
    setWallet(null);
    if (error) return setWalletError(error);
    try {
      setWalletError("");
      setWalletBusy(true);
      const res = await ApiService.calculateWalletAmount(identifier);
      setWallet(res); // { userName, emailId, mobileNo, walletAmount, ... }
    } catch (err) {
      setWalletError(apiError(err, "No user found with those details."));
    } finally {
      setWalletBusy(false);
    }
  }

  /* ---- Edit user ---- */
  const [editMethod, setEditMethod] = useState("email");
  const [editValue, setEditValue] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");
  const [editedUser, setEditedUser] = useState(null); // { userId, userName, emailId, mobileNo }
  const [newPassword, setNewPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveMsg, setSaveMsg] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  async function handleFetchUser() {
    const { identifier, error } = buildIdentifier(editMethod, editValue);
    setEditedUser(null);
    setSaveMsg({ type: "", text: "" });
    setFieldErrors({});
    setNewPassword("");
    if (error) return setEditError(error);
    try {
      setEditError("");
      setEditBusy(true);
      const res = await ApiService.adminGetUser(identifier);
      setEditedUser({
        userId: res.userId,
        userName: res.username || "",
        emailId: res.emailId || "",
        mobileNo: res.mobileNo || "",
        role: res.role || "",
      });
    } catch (err) {
      setEditError(apiError(err, "No user found with those details."));
    } finally {
      setEditBusy(false);
    }
  }

  function changeField(name, value) {
    setEditedUser((u) => ({ ...u, [name]: value }));
    setFieldErrors((e) => ({ ...e, [name]: "" }));
    setSaveMsg({ type: "", text: "" });
  }

  function validateUser() {
    const e = {};
    if (!editedUser.userName.trim()) e.userName = "User Name is required.";
    else if (!USERNAME_REGEX.test(editedUser.userName))
      e.userName = "Username must start with a letter, contain at least 5 characters, and include at least one number.";

    if (!editedUser.emailId.trim()) e.emailId = "Email is required.";
    else if (!EMAIL_REGEX.test(editedUser.emailId)) e.emailId = "Please enter a valid email address.";

    if (!editedUser.mobileNo.trim()) e.mobileNo = "Mobile number is required.";
    else if (!MOBILE_REGEX.test(editedUser.mobileNo))
      e.mobileNo = "Mobile number must be 10 digits and start with 6, 7, 8, or 9.";

    // Password is optional for admins: leave blank to keep the current one
    if (newPassword && !PASSWORD_REGEX.test(newPassword))
      e.password =
        "Password must contain at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.";

    setFieldErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSaveUser(ev) {
    ev.preventDefault();
    if (!validateUser()) return;
    try {
      setSaving(true);
      const payload = {
        userName: editedUser.userName.trim(),
        emailId: editedUser.emailId.trim(),
        mobileNo: editedUser.mobileNo.trim(),
        role: editedUser.role.trim(),
      };
      if (newPassword) payload.password = newPassword;
      if(!newPassword) payload.password = null;

      console.log("Updating user with payload:", payload);
      await ApiService.adminUpdateUser(editedUser.userId, payload);
      setNewPassword("");
      setSaveMsg({ type: "success", text: "User updated." });
    } catch (err) {
      setSaveMsg({
        type: "error",
        text: apiError(err, "Could not update user. The username, email or mobile number may already be in use."),
      });
    } finally {
      setSaving(false);
    }
  }

  /* ---- Transactions ---- */
  const [txMethod, setTxMethod] = useState("email");
  const [txValue, setTxValue] = useState("");
  const [txStatus, setTxStatus] = useState("PENDING"); // PENDING | SUCCESS
  const [txQuery, setTxQuery] = useState(null); // identifier that was actually searched
  const [txPage, setTxPage] = useState(0); // zero-based
  const [txData, setTxData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [txBusy, setTxBusy] = useState(false);
  const [txError, setTxError] = useState("");

  const loadTransactions = useCallback(async (identifier, status, page) => {
    try {
      setTxError("");
      setTxBusy(true);
      const res = await ApiService.adminGetTransactions({ ...identifier, status, page, size: PAGE_SIZE });
      setTxData({
        content: res.content || [],
        totalPages: res.totalPages || 0,
        totalElements: res.totalElements || 0,
      });
      setTxPage(page);
    } catch (err) {
      setTxData({ content: [], totalPages: 0, totalElements: 0 });
      setTxError(apiError(err, "Could not load transactions."));
    } finally {
      setTxBusy(false);
    }
  }, []);

  function handleTxSearch() {
    const { identifier, error } = buildIdentifier(txMethod, txValue);
    if (error) return setTxError(error);
    setTxQuery(identifier);
    loadTransactions(identifier, txStatus, 0);
  }

  function changeTxStatus(status) {
    setTxStatus(status);
    if (txQuery) loadTransactions(txQuery, status, 0);
  }

  /* ====================================================================== */
  return (
    <div className="gv-ad-page">
      {/* Header */}
      <header className="gv-ad-head">
        <div>
          <h1>Admin console</h1>
          <p>Look up customers, correct their details and review activity.</p>
        </div>
        <button type="button" className="gv-ad-btn gv-ad-btn-outline" onClick={handleExport} disabled={exporting}>
          <Download size={15} />
          {exporting ? "Preparing file…" : "Download data (Excel)"}
        </button>
      </header>
      {exportError && <p className="gv-ad-msg error">{exportError}</p>}

      {/* Totals */}
      <section className="gv-ad-totals" aria-label="Totals">
        <div className="gv-ad-total">
          <span className="gv-ad-total-label">Total customers</span>
          <strong>{stats.totalCustomers === null ? "—" : Number(stats.totalCustomers).toLocaleString("en-IN")}</strong>
        </div>
        <div className="gv-ad-total">
          <span className="gv-ad-total-label">Total investment</span>
          <strong>{stats.totalInvestment === null ? "—" : money(stats.totalInvestment)}</strong>
        </div>
        {statsError && (
          <p className="gv-ad-totals-error">
            {statsError}{" "}
            <button type="button" className="gv-ad-link" onClick={loadStats}>
              Try again
            </button>
          </p>
        )}
      </section>

      {/* Tabs */}
      <nav className="gv-ad-tabs" role="tablist" aria-label="Admin tools">
        {[
          ["wallet", "Wallet amount"],
          ["user", "Edit user"],
          ["transactions", "Transactions"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* ---------------- Wallet ---------------- */}
      {tab === "wallet" && (
        <section className="gv-ad-panel">
          <h2>Calculate wallet amount</h2>
          <LookupBar
            method={walletMethod}
            value={walletValue}
            onMethod={(m) => {
              setWalletMethod(m);
              setWalletValue("");
              setWalletError("");
            }}
            onValue={setWalletValue}
            onSubmit={handleWallet}
            busy={walletBusy}
            label="Calculate"
          />
          {walletError && <p className="gv-ad-msg error">{walletError}</p>}

          {wallet && (
            <div className="gv-ad-result">
              <div>
                <p className="gv-ad-result-name">{wallet.userName}</p>
                <p className="gv-ad-result-sub">
                  {wallet.emailId} · {wallet.mobileNo}
                </p>
              </div>
              <div className="gv-ad-result-amount">
                <span>Wallet amount</span>
                <strong>{money(wallet.walletAmount)}</strong>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ---------------- Edit user ---------------- */}
      {tab === "user" && (
        <section className="gv-ad-panel">
          <h2>Edit user profile</h2>
          <LookupBar
            method={editMethod}
            value={editValue}
            onMethod={(m) => {
              setEditMethod(m);
              setEditValue("");
              setEditError("");
            }}
            onValue={setEditValue}
            onSubmit={handleFetchUser}
            busy={editBusy}
            label="Find user"
          />
          {editError && <p className="gv-ad-msg error">{editError}</p>}

          {editedUser && (
            <form className="gv-ad-form" onSubmit={handleSaveUser} noValidate>
              <label className="gv-ad-field">
                <span>User Name</span>
                <div className={`gv-ad-input ${fieldErrors.userName ? "has-error" : ""}`}>
                  <User size={16} />
                  <input
                    type="text"
                    value={editedUser.userName}
                    onChange={(e) => changeField("userName", e.target.value)}
                    autoComplete="off"
                  />
                </div>
                {fieldErrors.userName && <em>{fieldErrors.userName}</em>}
              </label>

              <label className="gv-ad-field">
                <span>Email</span>
                <div className={`gv-ad-input ${fieldErrors.emailId ? "has-error" : ""}`}>
                  <Mail size={16} />
                  <input
                    type="email"
                    value={editedUser.emailId}
                    onChange={(e) => changeField("emailId", e.target.value)}
                    autoComplete="off"
                  />
                </div>
                {fieldErrors.emailId && <em>{fieldErrors.emailId}</em>}
              </label>

              <label className="gv-ad-field">
                <span>Mobile Number</span>
                <div className={`gv-ad-input ${fieldErrors.mobileNo ? "has-error" : ""}`}>
                  <Phone size={16} />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={editedUser.mobileNo}
                    onChange={(e) => changeField("mobileNo", e.target.value.replace(/\D/g, ""))}
                    autoComplete="off"
                  />
                </div>
                {fieldErrors.mobileNo && <em>{fieldErrors.mobileNo}</em>}
              </label>

              <label className="gv-ad-field">
                <span>ROLE</span>
                <div className={`gv-ad-input ${fieldErrors.role ? "has-error" : ""}`}>
                <select id="role" value={editedUser.role} onChange={(e) => changeField("role", e.target.value)}>
                  <option value="CUSTOMER">CUSTOMER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>  
                </div>
                {fieldErrors.role && <em>{fieldErrors.role}</em>}
              </label>

              <label className="gv-ad-field">
                <span>New password (leave blank to keep the current one)</span>
                <div className={`gv-ad-input ${fieldErrors.password ? "has-error" : ""}`}>
                  <Lock size={16} />
                  <input
                    type={showPw ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setFieldErrors((f) => ({ ...f, password: "" }));
                      setSaveMsg({ type: "", text: "" });
                    }}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="gv-ad-eye"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {fieldErrors.password && <em>{fieldErrors.password}</em>}
              </label>

              {saveMsg.text && <p className={`gv-ad-msg ${saveMsg.type}`}>{saveMsg.text}</p>}

              <button type="submit" className="gv-ad-btn" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </form>
          )}
        </section>
      )}

      {/* ---------------- Transactions ---------------- */}
      {tab === "transactions" && (
        <section className="gv-ad-panel">
          <h2>Transactions</h2>
          <LookupBar
            method={txMethod}
            value={txValue}
            onMethod={(m) => {
              setTxMethod(m);
              setTxValue("");
              setTxError("");
            }}
            onValue={setTxValue}
            onSubmit={handleTxSearch}
            busy={txBusy}
            label="Show transactions"
          />

          <div className="gv-ad-seg gv-ad-seg-status" role="tablist" aria-label="Transaction status">
            {[
              ["PENDING", "Pending"],
              ["SUCCESS", "Success"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={txStatus === id}
                className={txStatus === id ? "active" : ""}
                onClick={() => changeTxStatus(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {txError && <p className="gv-ad-msg error">{txError}</p>}

          {txQuery && !txError && (
            <>
              {txData.content.length === 0 && !txBusy ? (
                <p className="gv-ad-empty">
                  No {txStatus.toLowerCase()} transactions for this user.
                </p>
              ) : (
                <div className="gv-ad-tablewrap">
                  <table className="gv-ad-table">
                    <thead>
                      <tr>
                        <th>Transaction ID</th>
                        <th>Date</th>
                        <th>Type</th>
                        <th className="num">Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {txData.content.map((t, i) => (
                        <tr key={t.transactionId ?? t.id ?? i}>
                          <td>{t.transactionId ?? t.id}</td>
                          <td>
                            {t.createdAt || t.date
                              ? new Date(t.createdAt || t.date).toLocaleString("en-IN", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })
                              : "—"}
                          </td>
                          <td>{t.type || t.transactionType || "—"}</td>
                          <td className="num">{money(t.amount)}</td>
                          <td>
                            <span className={`gv-ad-pill ${String(t.status).toLowerCase()}`}>{t.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {txData.totalPages > 0 && (
                <div className="gv-ad-pager">
                  <span>
                    Page {txPage + 1} of {txData.totalPages} · {txData.totalElements} total
                  </span>
                  <div>
                    <button
                      type="button"
                      className="gv-ad-btn gv-ad-btn-outline"
                      disabled={txBusy || txPage === 0}
                      onClick={() => loadTransactions(txQuery, txStatus, txPage - 1)}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="gv-ad-btn gv-ad-btn-outline"
                      disabled={txBusy || txPage + 1 >= txData.totalPages}
                      onClick={() => loadTransactions(txQuery, txStatus, txPage + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}