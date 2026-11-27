import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, User, Phone } from "lucide-react";
import "../theme.css";
import "./EditProfile.css";
import ApiService from "../APIService/ApiService";

// Same rules as the registration page / backend
const USERNAME_REGEX = /^(?=.*\d)[a-zA-Z][a-zA-Z0-9]{4,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$%^&+=!]).{8,}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;

const USERNAME_MSG =
  "Username must start with a letter, contain at least 5 characters, and include at least one number.";
const PASSWORD_MSG =
  "Password must contain at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.";
const MOBILE_MSG = "Mobile number must be 10 digits and start with 6, 7, 8, or 9.";

export default function EditProfile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({ userName: "", emailId: "", mobileNo: "" });
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });

  const [profileErrors, setProfileErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });
  const [passwordMsg, setPasswordMsg] = useState({ type: "", text: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Load current user details
  useEffect(() => {
    const loadUser = async () => {
      try {
        const res = await ApiService.getDashData();
        setProfile({
          userName: res.userName || "",
          emailId: res.emailId || "",
          mobileNo: res.mobileNo || "",
        });
      } catch (err) {
        setProfileMsg({ type: "error", text: "Failed to load profile details." });
      }
    };
    loadUser();
  }, []);

  const handleProfileChange = (name, value) => {
    setProfile((p) => ({ ...p, [name]: value }));
    setProfileErrors((er) => ({ ...er, [name]: "" }));
    setProfileMsg({ type: "", text: "" });
  };

  const handlePasswordChange = (name, value) => {
    setPasswords((p) => ({ ...p, [name]: value }));
    setPasswordErrors((er) => ({ ...er, [name]: "" }));
    setPasswordMsg({ type: "", text: "" });
  };

  const validateProfile = () => {
    const errors = {};

    if (!profile.userName.trim()) errors.userName = "User Name is required.";
    else if (!USERNAME_REGEX.test(profile.userName)) errors.userName = USERNAME_MSG;

    if (!profile.emailId.trim()) errors.emailId = "Email is required.";
    else if (!EMAIL_REGEX.test(profile.emailId)) errors.emailId = "Please enter a valid email address.";

    if (!profile.mobileNo.trim()) errors.mobileNo = "Mobile number is required.";
    else if (!MOBILE_REGEX.test(profile.mobileNo)) errors.mobileNo = MOBILE_MSG;

    setProfileErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePassword = () => {
    const errors = {};

    if (!passwords.currentPassword) errors.currentPassword = "Current password is required.";

    if (!passwords.newPassword) errors.newPassword = "New password is required.";
    else if (!PASSWORD_REGEX.test(passwords.newPassword)) errors.newPassword = PASSWORD_MSG;
    else if (passwords.newPassword === passwords.currentPassword)
      errors.newPassword = "New password must be different from the current password.";

    if (!passwords.confirmPassword) errors.confirmPassword = "Please confirm your new password.";
    else if (passwords.newPassword !== passwords.confirmPassword)
      errors.confirmPassword = "Passwords do not match.";

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!validateProfile()) return;

    setSavingProfile(true);
    try {
      await ApiService.updateProfile({
        userName: profile.userName.trim(),
        emailId: profile.emailId.trim(),
        mobileNo: profile.mobileNo.trim(),
      });
      setProfileMsg({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setProfileMsg({
        type: "error",
        text:
          err.response?.data?.message ||
          (err.response?.status === 400
            ? "Username, email or mobile number already in use."
            : "Failed to update profile. Please try again."),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!validatePassword()) return;

    setSavingPassword(true);
    try {
      await ApiService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswordMsg({ type: "success", text: "Password changed successfully." });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setPasswordMsg({
        type: "error",
        text: err.response?.data?.message || "Failed to change password. Please try again.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  // Small helper for the password inputs with show/hide toggle
  const PasswordField = ({ label, name, showKey, autoComplete }) => (
    <label className="gv-ep-field">
      <span>{label}</span>
      <div className="gv-ep-input-wrap">
        <Lock size={16} className="gv-ep-icon" />
        <input
          type={showPw[showKey] ? "text" : "password"}
          value={passwords[name]}
          onChange={(e) => handlePasswordChange(name, e.target.value)}
          placeholder="••••••••"
          autoComplete={autoComplete}
          className={passwordErrors[name] ? "has-error" : ""}
        />
        <button
          type="button"
          className="gv-ep-toggle"
          onClick={() => setShowPw((s) => ({ ...s, [showKey]: !s[showKey] }))}
          aria-label={showPw[showKey] ? "Hide password" : "Show password"}
        >
          {showPw[showKey] ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {passwordErrors[name] && <span className="gv-ep-error">{passwordErrors[name]}</span>}
    </label>
  );

  return (
    <div className="gv-ep-page">
      <div className="gv-ep-header">
        <h1>Edit Profile</h1>
        <button type="button" className="gv-ep-link" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      {/* ---------- Personal details ---------- */}
      <form className="gv-ep-card" onSubmit={handleProfileSubmit} noValidate>
        <h2>Personal details</h2>

        <label className="gv-ep-field">
          <span>User Name</span>
          <div className="gv-ep-input-wrap">
            <User size={16} className="gv-ep-icon" />
            <input
              type="text"
              value={profile.userName}
              onChange={(e) => handleProfileChange("userName", e.target.value)}
              placeholder="UserName08"
              autoComplete="username"
              className={profileErrors.userName ? "has-error" : ""}
            />
          </div>
          {profileErrors.userName && <span className="gv-ep-error">{profileErrors.userName}</span>}
        </label>

        <label className="gv-ep-field">
          <span>Email</span>
          <div className="gv-ep-input-wrap">
            <Mail size={16} className="gv-ep-icon" />
            <input
              type="email"
              value={profile.emailId}
              onChange={(e) => handleProfileChange("emailId", e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className={profileErrors.emailId ? "has-error" : ""}
            />
          </div>
          {profileErrors.emailId && <span className="gv-ep-error">{profileErrors.emailId}</span>}
        </label>

        <label className="gv-ep-field">
          <span>Mobile Number</span>
          <div className="gv-ep-input-wrap">
            <Phone size={16} className="gv-ep-icon" />
            <input
              type="tel"
              value={profile.mobileNo}
              onChange={(e) => handleProfileChange("mobileNo", e.target.value.replace(/\D/g, ""))}
              placeholder="9876543210"
              maxLength={10}
              autoComplete="tel"
              className={profileErrors.mobileNo ? "has-error" : ""}
            />
          </div>
          {profileErrors.mobileNo && <span className="gv-ep-error">{profileErrors.mobileNo}</span>}
        </label>

        {profileMsg.text && <p className={`gv-ep-msg ${profileMsg.type}`}>{profileMsg.text}</p>}

        <button type="submit" className="gv-ep-btn" disabled={savingProfile}>
          {savingProfile ? "Saving…" : "Save changes"}
        </button>
      </form>

      {/* ---------- Change password ---------- */}
      <form className="gv-ep-card" onSubmit={handlePasswordSubmit} noValidate>
        <h2>Change password</h2>

        {PasswordField({ label: "Current Password", name: "currentPassword", showKey: "current", autoComplete: "current-password" })}
        {PasswordField({ label: "New Password", name: "newPassword", showKey: "new", autoComplete: "new-password" })}
        {PasswordField({ label: "Confirm New Password", name: "confirmPassword", showKey: "confirm", autoComplete: "new-password" })}

        {passwordMsg.text && <p className={`gv-ep-msg ${passwordMsg.type}`}>{passwordMsg.text}</p>}

        <button type="submit" className="gv-ep-btn" disabled={savingPassword}>
          {savingPassword ? "Updating…" : "Update password"}
        </button>
      </form>
    </div>
  );
}