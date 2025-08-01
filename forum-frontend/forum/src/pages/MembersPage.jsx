import React, { useState, useEffect, useRef } from "react";
import api from "../utils/api";
import { useNavigate } from "react-router-dom";
import UserPreviewModal from "../components/UserPreviewModal";

const menuOptions = [
  { label: "Genel bakış", key: "overview" },
  { label: "En çok mesaj yazanlar", key: "top-posters" },
  { label: "En iyi cevap", key: "top-answers" },
  { label: "Bugün doğanlar", key: "today-birthdays" },
  { label: "Yöneticiler", key: "admins" }
];

export default function MembersPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState([]);
  const [newMembers, setNewMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  // Modal state
  const [previewUser, setPreviewUser] = useState(null);
  const [modalPos, setModalPos] = useState({ x: 0, y: 0 });
  const openTimer = useRef();
  const closeTimer = useRef();
  const navigate = useNavigate();

  // Hover ile gecikmeli aç/kapat
  const handleUserMouseEnter = (u, e) => {
    clearTimeout(closeTimer.current);
    clearTimeout(openTimer.current);

    // Pozisyonu mouse'a göre hesapla
    const rect = e.currentTarget.getBoundingClientRect();
    setModalPos({
      x: rect.left + rect.width / 2,
      y: rect.bottom + window.scrollY + 8,
    });

    openTimer.current = setTimeout(async () => {
      try {
        const res = await api.get(`/profile/${u.username}`);
        setPreviewUser(res.data);
      } catch {
        setPreviewUser(u);
      }
    }, 500);
  };

  const handleUserMouseLeave = () => {
    clearTimeout(openTimer.current);
    closeTimer.current = setTimeout(() => {
      setPreviewUser(null);
    }, 500);
  };

  // Modal hover
  const handleModalMouseEnter = () => {
    clearTimeout(closeTimer.current);
  };
  const handleModalMouseLeave = () => {
    closeTimer.current = setTimeout(() => {
      setPreviewUser(null);
    }, 500);
  };

  const handleUserClick = (u) => {
    setPreviewUser(null);
    navigate(`/profile/${u.username}`);
  };

  // Tab değiştikçe veri çek
  useEffect(() => {
    if (activeTab === "overview") return setData([]);
    api.get(`/members/${activeTab}`).then(res => setData(res.data));
  }, [activeTab]);

  // Yeni üyeler
  useEffect(() => {
    api.get("/members/new-members").then(res => setNewMembers(res.data));
  }, []);

  // Arama
  useEffect(() => {
    if (!search.trim()) return setSearchResults([]);
    const timeout = setTimeout(() => {
      api.get(`/members/search?q=${encodeURIComponent(search)}`).then(res => setSearchResults(res.data));
    }, 350);
    return () => clearTimeout(timeout);
  }, [search]);

  // Tablo başlıkları
  const tableColumns = {
    "top-posters": ["Avatar", "Kullanıcı Adı", "Mesaj Sayısı"],
    "top-answers": ["Avatar", "Kullanıcı Adı", "En İyi Cevap"],
    "today-birthdays": ["Avatar", "Kullanıcı Adı", "Doğum Tarihi"],
    "admins": ["Avatar", "Kullanıcı Adı"]
  };

  return (
    <div className="members-page-container">
      <main className="member-main-content">
        {activeTab === "overview" ? (
          <div className="member-stats-grid">
            <MemberCard
              title="En çok mesaj yazanlar"
              endpoint="top-posters"
              onUserMouseEnter={handleUserMouseEnter}
              onUserMouseLeave={handleUserMouseLeave}
              onUserClick={handleUserClick}
            />
            <MemberCard
              title="En iyi cevap"
              endpoint="top-answers"
              onUserMouseEnter={handleUserMouseEnter}
              onUserMouseLeave={handleUserMouseLeave}
              onUserClick={handleUserClick}
            />
            <MemberCard
              title="Bugün doğanlar"
              endpoint="today-birthdays"
              onUserMouseEnter={handleUserMouseEnter}
              onUserMouseLeave={handleUserMouseLeave}
              onUserClick={handleUserClick}
            />
            <MemberCard
              title="Yöneticiler"
              endpoint="admins"
              onUserMouseEnter={handleUserMouseEnter}
              onUserMouseLeave={handleUserMouseLeave}
              onUserClick={handleUserClick}
            />
          </div>
        ) : (
          <div className="members-table-scroll">
            <table className="members-table">
              <thead>
                <tr>
                  {tableColumns[activeTab]?.map((th, idx) => (
                    <th key={idx}>{th}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.length > 0 && data.map((u, i) => (
                  <tr key={u.id || i}>
                    {/* Avatar */}
                    <td>
                      <img
                        className="members-avatar"
                        src={u.profile_image ? "/" + u.profile_image : "/default-avatar.png"}
                        alt={u.username}
                        onMouseEnter={e => handleUserMouseEnter(u, e)}
                        onMouseLeave={handleUserMouseLeave}
                        onClick={() => handleUserClick(u)}
                        style={{ cursor: "pointer" }}
                      />
                    </td>
                    {/* Kullanıcı Adı */}
                    <td>
                      <span
                        className="hoverable-username"
                        onMouseEnter={e => handleUserMouseEnter(u, e)}
                        onMouseLeave={handleUserMouseLeave}
                        onClick={() => handleUserClick(u)}
                        style={{ cursor: "pointer" }}
                      >
                        {u.username}
                      </span>
                    </td>
                    {/* Diğer Kolon */}
                    <td>
                      {u.post_count ?? u.answer_count ?? (u.birth_date ? new Date(u.birth_date).toLocaleDateString() : "-")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      {/* Sidebar */}
      <aside className="member-sidebar">
        <div className="sidebar-section">
          <b>Üyeler</b>
          <ul className="sidebar-menu">
            {menuOptions.map(opt => (
              <li
                key={opt.key}
                className={activeTab === opt.key ? "active" : ""}
                onClick={() => setActiveTab(opt.key)}
              >
                {opt.label}
              </li>
            ))}
          </ul>
        </div>
        <div className="sidebar-section">
          <b>Üye ara</b>
          <input
            className="member-search-input"
            placeholder="İsim..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {searchResults.length > 0 && (
            <ul className="search-dropdown">
              {searchResults.map(u => (
                <li key={u.id}>
                  <img className="new-member-avatar" src={u.profile_image ? "/" + u.profile_image : "/default-avatar.png"} alt={u.username} />
                  {u.username}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="sidebar-section">
          <b>Yeni üyeler</b>
          <div className="new-members">
            {newMembers.map(u => (
              <span className="new-member-avatar" key={u.id}>
                {u.profile_image
                  ? <img src={`/${u.profile_image}`} alt={u.username} />
                  : (u.username[0] || "U").toUpperCase()
                }
              </span>
            ))}
          </div>
        </div>
      </aside>
      {/* Modal global olarak, sadece bir tane ve üstte! */}
      {previewUser && (
        <div
          style={{
            position: "fixed",
            left: modalPos.x,
            top: modalPos.y,
            zIndex: 9999
          }}
          onMouseEnter={handleModalMouseEnter}
          onMouseLeave={handleModalMouseLeave}
        >
          <UserPreviewModal user={previewUser} onClose={handleModalMouseLeave} />
        </div>
      )}
    </div>
  );
}

// GENEL BAKIŞ KART KOMPONENTİ
function MemberCard({ title, endpoint, onUserMouseEnter, onUserMouseLeave, onUserClick }) {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    api.get(`/members/${endpoint}`).then(res => setUsers(res.data));
  }, [endpoint]);
  return (
    <div className="member-card">
      <div className="member-card-title">{title}</div>
      <ul>
        {users.slice(0, 5).map(u => (
          <li key={u.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <img
              className="member-avatar hoverable-avatar"
              src={u.profile_image ? "/" + u.profile_image : "/default-avatar.png"}
              alt={u.username}
              onMouseEnter={e => onUserMouseEnter(u, e)}
              onMouseLeave={onUserMouseLeave}
              onClick={() => onUserClick(u)}
              style={{ cursor: "pointer" }}
            />
            <span
              className="hoverable-username"
              onMouseEnter={e => onUserMouseEnter(u, e)}
              onMouseLeave={onUserMouseLeave}
              onClick={() => onUserClick(u)}
              style={{ cursor: "pointer" }}
            >
              {u.username}
            </span>
            {typeof u.post_count !== "undefined" && <b>{u.post_count}</b>}
            {typeof u.answer_count !== "undefined" && <b>{u.answer_count}</b>}
            {u.birth_date && <b>{new Date(u.birth_date).toLocaleDateString()}</b>}
          </li>
        ))}
      </ul>
    </div>
  );
}
