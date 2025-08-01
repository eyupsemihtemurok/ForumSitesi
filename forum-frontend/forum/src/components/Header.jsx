import {FaSearch, FaUserCircle, FaSignOutAlt, FaUser, FaSun, FaMoon, FaBell, FaEnvelope, FaCheckCircle, FaTrash, FaUserShield, FaCog} from "react-icons/fa";
import React, { useState, useEffect, useContext, useRef } from "react";
import { AuthContext } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import Login from "../pages/Login";
import Register from "../pages/Register";
import api from "../utils/api";
import WeatherBar from "../components/WeatherBar";
import ForgotPassword from "../pages/ForgotPassword";

export default function Header() {
  // setProfileImage'i de context'ten alıyoruz
  const { user, logout, setProfileImage } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const dmRef = useRef(null);
  const navigate = useNavigate();
  const [showNotif, setShowNotif] = useState(false);
  const [showDm, setShowDm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Bildirim/DM state
  const [notifications, setNotifications] = useState([]);
  const [dms, setDms] = useState([]);
  const [unreadNotif, setUnreadNotif] = useState(0);
  const [unreadDm, setUnreadDm] = useState(0);
  const [justReadIds, setJustReadIds] = useState([]);
  const [deletingIds, setDeletingIds] = useState([]);
  const [justReadDmIds, setJustReadDmIds] = useState([]);
  const [deletingDmIds, setDeletingDmIds] = useState([]);

  // Dark mode state
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (stored === "dark" || (!stored && prefersDark)) {
      document.body.classList.add("dark-mode");
      setIsDark(true);
    } else {
      document.body.classList.remove("dark-mode");
      setIsDark(false);
    }
    function handleClickOutsideAll(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
      if (dmRef.current && !dmRef.current.contains(e.target)) setShowDm(false);
    }
    document.addEventListener("mousedown", handleClickOutsideAll);
    return () => document.removeEventListener("mousedown", handleClickOutsideAll);
  }, []);

  // *** PROFİL RESMİNİ YENİDEN AL ***
  useEffect(() => {
    // Eğer user varsa, profile_image yoksa ve setProfileImage fonksiyonu varsa...
    if (user && !user.profile_image && user.username && setProfileImage) {
      api.get(`/profile/${user.username}`)
        .then(res => {
          // api dönüşünde avatar varsa context'e ve localStorage'a kaydet
          if (res.data && res.data.avatar) {
            setProfileImage(res.data.avatar);
          }
        })
        .catch(() => { /* Hata olursa sessizce geç */ });
    }
  }, [user, setProfileImage]);

  // Bildirimleri ve DM'leri tekrar çekmek için yardımcı fonksiyonlar
  const refreshNotifications = () => {
    fetch("/api/notifications", {
      headers: { Authorization: "Bearer " + localStorage.getItem("token") }
    })
      .then(res => res.json())
      .then(data => {
        setNotifications(data);
        setUnreadNotif(data.filter(n => !n.is_read).length);
      }).catch(() => { setNotifications([]); setUnreadNotif(0); });
  };
  const refreshDms = () => {
    fetch("/api/messages/inbox", {
      headers: { Authorization: "Bearer " + localStorage.getItem("token") }
    })
      .then(res => res.json())
      .then(data => {
        setDms(data);
        setUnreadDm(data.filter(m => !m.is_read).length);
      }).catch(() => { setDms([]); setUnreadDm(0); });
  };
  
  // Search
  const handleSearch = e => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
      setOpen(false);
      setShowNotif(false);
      setShowDm(false);
    }
  };
  // Bildirim ve DM fetch
  useEffect(() => {
    if (!user) return;
    refreshNotifications();
    refreshDms();
  }, [user]);

  const toggleTheme = () => {
    if (isDark) {
      document.body.classList.remove("dark-mode");
      localStorage.setItem("theme", "light");
      setIsDark(false);
    } else {
      document.body.classList.add("dark-mode");
      localStorage.setItem("theme", "dark");
      setIsDark(true);
    }
  };

  // Bildirim okundu
  const handleReadNotif = async (notifId) => {
    if (notifications.find(n => n.id === notifId)?.is_read) return;
    setJustReadIds(prev => [...prev, notifId]);
    await fetch(`/api/notifications/${notifId}/read`, {
      method: "PATCH",
      headers: { Authorization: "Bearer " + localStorage.getItem("token") }
    });
    setNotifications(prev =>
      prev.map(n =>
        n.id === notifId ? { ...n, is_read: true } : n
      )
    );
    setUnreadNotif(prev => Math.max(0, prev - 1));
    setTimeout(refreshNotifications, 400);
  };
  // Bildirim silme
  const handleDeleteNotif = (notifId) => {
    setDeletingIds(prev => [...prev, notifId]);
    fetch(`/api/notifications/${notifId}`, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + localStorage.getItem("token") }
    });
    setTimeout(() => {
      setDeletingIds(prev => prev.filter(id => id !== notifId));
      refreshNotifications();
    }, 500);
  };

  // DM okundu
  const handleReadDm = async (dmId) => {
    if (dms.find(m => m.id === dmId)?.is_read) return;
    setJustReadDmIds(prev => [...prev, dmId]);
    await fetch(`/api/messages/${dmId}/read`, {
      method: "PATCH",
      headers: { Authorization: "Bearer " + localStorage.getItem("token") }
    });
    setDms(prev =>
      prev.map(m =>
        m.id === dmId ? { ...m, is_read: true } : m
      )
    );
    setUnreadDm(prev => Math.max(0, prev - 1));
    setTimeout(refreshDms, 400);
  };
  // DM silme
  const handleDeleteDm = (dmId) => {
    setDeletingDmIds(prev => [...prev, dmId]);
    fetch(`/api/messages/${dmId}`, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + localStorage.getItem("token") }
    });
    setTimeout(() => {
      setDeletingDmIds(prev => prev.filter(id => id !== dmId));
      refreshDms();
    }, 500);
  };

  // Avatar kaynak belirleme
  const avatarSrc = user?.profile_image
    ? `/${user.profile_image}`
    : user?.avatar
    ? `/${user.avatar}`
    : "/default-avatar.png";

  return (
    <header className="header">
      <div className="weather-bar">
        <WeatherBar />
      </div>
      <div className="header-bar">
        <div className="header-left">
          <nav className="header-nav">
            <Link to="/">Ana Sayfa</Link>
            <Link to="/">Forumlar</Link>
            <Link to="/members">Üyeler</Link>
          </nav>
        </div>
        <div className="header-right">
        <form onSubmit={handleSearch} className="header-search-area">
          {/* Buton */}
          <button
            type="submit"
            className="header-search-btn"
            aria-label="Ara"
          >
            <FaSearch className="search-icon" />
          </button>
          <input
            type="text"
            placeholder="Ara..."
            className="header-search"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </form>
          <button className="theme-toggle-btn" onClick={toggleTheme} aria-label="Toggle Theme">
            {isDark ? <FaSun /> : <FaMoon />}
          </button>
          {user && (
            <>
              {/* Bildirim */}
              <div className="header-icon-group" ref={notifRef}>
                <button className="header-icon-btn" onClick={() => { setShowNotif(v => !v); setShowDm(false); }}>
                  <FaBell />
                  {unreadNotif > 0 && <span className="notif-badge">{unreadNotif}</span>}
                </button>
                {showNotif && (
                  <div className="notif-dropdown">
                    {notifications.length
                      ? notifications.map(n => (
                        <div
                          key={n.id}
                          className={
                            "notif-item" +
                            (n.is_read ? " read" : "") +
                            (justReadIds.includes(n.id) ? " just-read" : "") +
                            (deletingIds.includes(n.id) ? " notif-deleting" : "")
                          }
                          // SADECE ref_id varsa ve silinmiyorsa konuya gitsin:
                          onClick={() =>
                            n.ref_id && !deletingIds.includes(n.id) && navigate(`/posts/${n.ref_id}`)
                          }
                          style={{
                            cursor: n.ref_id && !deletingIds.includes(n.id) ? "pointer" : "default"
                          }}
                        >
                          <span
                            className="notif-check"
                            onClick={e => {
                              e.stopPropagation(); // Tıklanınca post linkine gitmesin!
                              !n.is_read && handleReadNotif(n.id);
                            }}
                            title={n.is_read ? "Okundu" : "Okundu olarak işaretle"}
                            style={{
                              cursor: (n.is_read || deletingIds.includes(n.id)) ? "default" : "pointer",
                              opacity: deletingIds.includes(n.id) ? 0.6 : 1
                            }}
                          >
                            <FaCheckCircle className={n.is_read ? "checked" : ""} />
                          </span>
                          <span className="notif-text">
                            {n.text}
                          </span>
                          <span
                            className="notif-delete"
                            onClick={e => {
                              e.stopPropagation(); // Çöp kutusuna tıklanınca post linkine gitmesin!
                              !deletingIds.includes(n.id) && handleDeleteNotif(n.id);
                            }}
                            title="Sil"
                            style={{
                              pointerEvents: deletingIds.includes(n.id) ? "none" : "auto",
                              opacity: deletingIds.includes(n.id) ? 0.5 : 1
                            }}
                          >
                            <FaTrash />
                          </span>
                        </div>
                      ))
                      : <div className="notif-item empty">Bildirim yok</div>
                    }
                  </div>
                )}
              </div>
              {/* DM */}
              <div className="header-icon-group" ref={dmRef}>
                <button className="header-icon-btn" onClick={() => { setShowDm(v => !v); setShowNotif(false); }}>
                  <FaEnvelope />
                  {unreadDm > 0 && <span className="notif-badge">{unreadDm}</span>}
                </button>
                {showDm && (
                  <div className="notif-dropdown">
                    {/* ---- SON: DM AKSİYON BUTONLARI ---- */}
                    {dms.length
                      ? dms.map(dm => (
                        <div
                          key={dm.id}
                          className={
                            "notif-item" +
                            (dm.is_read ? " read" : "") +
                            (justReadDmIds.includes(dm.id) ? " just-read" : "") +
                            (deletingDmIds.includes(dm.id) ? " notif-deleting" : "")
                          }
                          onClick={() => {
                            setShowDm(false);
                            // Kendi backend’inde DM objende "from_id" varsa onu gönder, yoksa "from" veya "username"
                            navigate(`/dm/inbox?with=${dm.from_id || dm.from || dm.from_username}`);
                          }}
                          style={{ cursor: "pointer" }}
                        >
                          {/* Tik okundu */}
                          <span
                            className="notif-check"
                            onClick={e => {
                              e.stopPropagation();
                              !dm.is_read && handleReadDm(dm.id);
                            }}
                            title={dm.is_read ? "Okundu" : "Okundu olarak işaretle"}
                            style={{
                              cursor: (dm.is_read || deletingDmIds.includes(dm.id)) ? "default" : "pointer",
                              opacity: deletingDmIds.includes(dm.id) ? 0.6 : 1
                            }}
                          >
                            <FaCheckCircle className={dm.is_read ? "checked" : ""} />
                          </span>
                          <span className="notif-text">
                            <b>{dm.from_username || dm.from}:</b> {dm.text}
                          </span>
                          <span
                            className="notif-delete"
                            onClick={e => {
                              e.stopPropagation();
                              !deletingDmIds.includes(dm.id) && handleDeleteDm(dm.id);
                            }}
                            title="Sil"
                            style={{
                              pointerEvents: deletingDmIds.includes(dm.id) ? "none" : "auto",
                              opacity: deletingDmIds.includes(dm.id) ? 0.5 : 1
                            }}
                          >
                            <FaTrash />
                          </span>
                        </div>
                      ))
                      : <div className="notif-item empty">DM yok</div>
                    }
                    {/* ---- BAŞLANGIÇ: DM AKSİYON BUTONLARI ---- */}
                    <div className="dm-dropdown-actions">
                      <button
                        className="dm-action-btn"
                        onClick={() => {
                          setShowDm(false);
                          navigate('/dm/inbox');
                        }}
                      >
                        Tüm Mesajları Göster
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
          {/* Profil */}
          <div className="header-profile-icon" ref={dropdownRef}>
            <button
              type="button"
              className={`profile-button ${user ? "" : "guest"}`}
              onClick={() => setOpen((o) => !o)}
            >
              {user ? (
                <>
                  <img src={avatarSrc} alt={user.username} className="header-avatar" />
                  <span className="header-username">{user.username}</span>
                </>
              ) : (
                <FaUserCircle size={28} />
              )}
            </button>
            {open && (
              <div className="profile-dropdown">
                {user ? (
                  <>
                    <button
                      className="profile-dropdown-btn"
                      onClick={() => {
                        if (user && user.username) {
                          navigate(`/profile/${user.username}`);
                          setOpen(false);
                        }
                      }}
                    >
                      <FaUser style={{ marginRight: "6px" }} />
                      Profilim
                    </button>
                    <button
                      className="profile-dropdown-btn"
                      onClick={() => {
                        if (user && user.username) {
                          navigate(`/profile/${user.username}/edit`);
                          setOpen(false);
                        }
                      }}
                    >
                      <FaCog style={{ marginRight: "6px" }} />
                      Hesap Detayları
                    </button>
                    
                    {/* --- SADECE ADMİN GÖRSÜN --- */}
                    {user.role === 'admin' && (
                      <button
                        className="profile-dropdown-btn"
                        onClick={() => {
                          navigate("/admin");
                          setOpen(false);
                        }}
                      >
                        <FaUserShield style={{ marginRight: "6px" }} />
                        Admin Paneli
                      </button>
                    )}
                    
                    <div className="dropdown-separator" />
                    <button
                      className="profile-dropdown-btn"
                      onClick={() => {
                        logout();
                        navigate("/");
                        setOpen(false);
                      }}
                    >
                      <FaSignOutAlt style={{ marginRight: "6px" }} />
                      Çıkış Yap
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="profile-dropdown-btn"
                      onClick={() => {
                        setShowLogin(true);
                        setOpen(false);
                      }}
                    >
                      Giriş Yap
                    </button>
                    <div className="dropdown-separator" />
                    <button
                      className="profile-dropdown-btn"
                      onClick={() => {
                        setShowRegister(true);
                        setOpen(false);
                      }}
                    >
                      Kaydol
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      {showLogin && (
        <div className="login-modal-center">
          <div className="login-modal-box">
            <button
              className="modal-close-btn"
              onClick={() => setShowLogin(false)}
              aria-label="Kapat"
              type="button"
            >
              &times;
            </button>
            <Login
              onSuccess={() => setShowLogin(false)}
              openRegisterModal={() => {
                setShowLogin(false);
                setShowRegister(true);
              }}
              openForgotModal={() => {
                setShowLogin(false);
                setShowForgot(true);
              }}
            />
          </div>
        </div>
      )}
      {showRegister && (
        <div className="login-modal-center">
          <div className="login-modal-box">
            <button
              className="modal-close-btn btn-hover-scale btn-press"
              onClick={() => setShowRegister(false)}
              aria-label="Kapat"
              type="button"
            >
              &times;
            </button>
            <Register
              onSuccess={() => setShowRegister(false)}
              openLoginModal={() => {
                setShowRegister(false);
                setShowLogin(true);
              }}
            />
          </div>
        </div>
      )}
      {showForgot && (
        <div className="login-modal-center">
          <div className="login-modal-box">
            <ForgotPassword onClose={() => setShowForgot(false)} />
          </div>
        </div>
      )}
    </header>
  );
}
