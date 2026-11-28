import React, { useState, useEffect, useRef } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Bell } from "lucide-react";
import '../theme.css'
import '../Navbar/Header.css'
import ApiService from '../APIService/ApiService';

const Header = () => {
  const [open, setOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [firstChar, setFirstChar] = useState("");
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const handleLogout = () => {
    setOpen(false);
    const isLogout = window.confirm('Are you sure you want to logout this user?');
    if (isLogout) {
      ApiService.logoutUser();
      navigate('/login');
    }
  };

  const handleEditProfile = () => {
    setOpen(false);
    navigate('/editprofile'); // change to your actual route
  };

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await ApiService.getDashData();
        setFirstChar(res.userName?.[0]?.toUpperCase() || "");
      } catch (err) {
        console.error("Failed to fetch user", err);
      }
    };
    fetchUser();
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  //isAdmin Check
  useEffect(() => {
    const checkAdmin = localStorage.getItem('role')
    if(checkAdmin === 'ADMIN') {
      setIsAdmin(true)
    }
  }, []);

  return (
    <nav className="gv-topbar">
      <div className="gv-login-brand">
        <span className="gv-mark" />
        GoldVault
      </div>

      <div className="gv-nav">
        <ul className="navbar-ul">
          <li><NavLink to="/dashboard" className={({ isActive }) => (isActive ? "active" : "")}>Dashboard</NavLink></li>
          <li><NavLink to="/invest" className={({ isActive }) => (isActive ? "active" : "")}>Invest</NavLink></li>
          <li><NavLink to="/transaction" className={({ isActive }) => (isActive ? "active" : "")}>Transactions</NavLink></li>
          {isAdmin && <li><NavLink to="/admin" className={({ isActive }) => (isActive ? "active" : "")}>Admin</NavLink></li>}
        </ul>
      </div>

      <div className="gv-topbar-right">
        <button className="gv-icon-btn" aria-label="Notifications">
          <Bell size={18} />
        </button>

        <div
          className="gv-avatar-wrapper"
          ref={menuRef}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          <div className="gv-avatar" onClick={() => setOpen((o) => !o)}>
            {firstChar}
          </div>

          {open && (
            <div className="gv-menu">
              <div className="gv-menu-inner">
                <button onClick={handleEditProfile}>Edit Profile</button>
                <button onClick={handleLogout}>Logout</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Header