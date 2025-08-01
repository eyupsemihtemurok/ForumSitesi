import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import UserPreviewModal from "../components/UserPreviewModal";

const tabOptions = [
  { label: "Yeni Mesajlar", key: "latest" },
  { label: "Yeni Konular", key: "newest" },
  { label: "Popüler Konular", key: "popular" },
  { label: "Konu Dışı", key: "offtopic" },
];

export default function ForumTopPanel() {
  const [activeTab, setActiveTab] = useState("latest");
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Modal state
  const [previewUserData, setPreviewUserData] = useState(null);
  const [modalCell, setModalCell] = useState(null);
  const [previewPosition, setPreviewPosition] = useState({ x: 0, y: 0 });
  const openTimer = useRef();
  const closeTimer = useRef();

  useEffect(() => {
    setLoading(true);
    let url = "/api/posts";
    if (activeTab === "newest") url = "/api/posts?type=newest";
    if (activeTab === "popular") url = "/api/posts?type=popular";
    if (activeTab === "offtopic") url = "/api/posts?type=offtopic";
    fetch(url)
      .then(res => res.json())
      .then(data => {
        setThreads(data);
        setLoading(false);
      });
  }, [activeTab]);

  // Username hover girince: 500ms sonra modal aç
  const handleUsernameMouseEnter = (username, cellKey, event) => {
    clearTimeout(closeTimer.current);
    clearTimeout(openTimer.current);

    // Pozisyonu hesapla
    const rect = event.currentTarget.getBoundingClientRect();
    setPreviewPosition({
      x: rect.left + rect.width / 2,
      y: rect.bottom + window.scrollY,
    });

    openTimer.current = setTimeout(async () => {
      try {
        const res = await axios.get(`/api/profile/${username}`);
        setPreviewUserData(res.data);
        setModalCell(cellKey);
      } catch {
        setPreviewUserData(null);
        setModalCell(null);
      }
    }, 500);
  };

  // Username hover çıkınca: 500ms sonra modalı kapat
  const handleUsernameMouseLeave = () => {
    clearTimeout(openTimer.current);
    closeTimer.current = setTimeout(() => {
      setPreviewUserData(null);
      setModalCell(null);
    }, 500);
  };

  // Modal hover
  const handleModalMouseEnter = () => {
    clearTimeout(closeTimer.current);
  };
  const handleModalMouseLeave = () => {
    closeTimer.current = setTimeout(() => {
      setPreviewUserData(null);
      setModalCell(null);
    }, 500);
  };

  // Username tıklandığında profile git
  const handleUsernameClick = (username) => {
    setPreviewUserData(null);
    setModalCell(null);
    navigate(`/profile/${username}`);
  };

  return (
    <section className="forum-top-panel">
      <div className="top-panel-header">
        <div className="tabs">
          {tabOptions.map(tab => (
            <button
              key={tab.key}
              className={`tab${activeTab === tab.key ? " active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          className="new-topic-btn"
          onClick={() => navigate("/posts/new")}
        >
          Yeni Konu Aç
        </button>
      </div>
      <div className="messages-table-visual">
        <div className="row-visual header">
          <span>Konu Sahibi</span>
          <span>Konu</span>
          <span>Forum</span>
          <span>Yanıt</span>
          <span>Son Mesaj</span>
          <span>Son Yazan</span>
        </div>
        {loading ? (
          <div className="row-visual"><span>Yükleniyor...</span></div>
        ) : threads.length === 0 ? (
          <div className="row-visual"><span>Hiç konu yok.</span></div>
        ) : (
          threads.slice(0, 12).map((t) => {
            const authorCell = `author-${t.id}`;
            const lastReplierCell = `lastreplier-${t.id}`;

            return (
              <div className="row-visual" key={t.id}>
                {/* Konu Sahibi */}
                <span className="user-col">
                  <img
                    src={t.author_avatar ? `/${t.author_avatar}` : "/default-avatar.png"}
                    alt={t.author}
                    className="top-panel-avatar"
                  />
                  <span
                    className="top-panel-username username-hover-parent"
                    onMouseEnter={e => handleUsernameMouseEnter(t.author, authorCell, e)}
                    onMouseLeave={handleUsernameMouseLeave}
                    onClick={() => handleUsernameClick(t.author)}
                  >
                    {t.author}
                    {/* Sadece o hücrede modal göster */}
                    {previewUserData?.username === t.author && modalCell === authorCell && (
                      <div
                        style={{
                          position: "absolute",
                          left: "50%",
                          top: "100%",
                          transform: "translateX(-50%)",
                          zIndex: 9999
                        }}
                        onMouseEnter={handleModalMouseEnter}
                        onMouseLeave={handleModalMouseLeave}
                      >
                        <UserPreviewModal
                          user={previewUserData}
                          onClose={() => { setPreviewUserData(null); setModalCell(null); }}
                        />
                      </div>
                    )}
                  </span>
                </span>
                {/* Konu */}
                <span>
                  {t.is_pinned ? <span className="topic-icon">📌</span> : null}
                  <Link to={`/posts/${t.id}`} className="topic-link">
                    {t.title}
                  </Link>
                </span>
                <span>{t.forum || t.category_name}</span>
                <span>{t.reply_count || 0}</span>
                {/* Son Mesaj Tarihi */}
                <span>
                  {formatTime(t.last_reply_at) || "Yok"}
                </span>
                {/* Son Yazan */}
                <span className="user-col username-hover-parent">
                  <img
                    src={t.last_replier_avatar ? `/${t.last_replier_avatar}` : "/default-avatar.png"}
                    alt={t.last_replier}
                    className="top-panel-avatar"
                  />
                  {/* Eğer son yazan ve konu sahibi aynıysa, tekrar modal gösterme */}
                  <span
                    className="top-panel-username"
                    onMouseEnter={e => handleUsernameMouseEnter(t.last_replier || t.author, lastReplierCell, e)}
                    onMouseLeave={handleUsernameMouseLeave}
                    onClick={() => handleUsernameClick(t.last_replier || t.author)}
                  >
                    {t.last_replier || t.author}
                    {t.last_replier && previewUserData?.username === t.last_replier && modalCell === lastReplierCell && (
                      <div
                        onMouseEnter={handleModalMouseEnter}
                        onMouseLeave={handleModalMouseLeave}
                      >
                        <UserPreviewModal
                          user={previewUserData}
                          onClose={() => { setPreviewUserData(null); setModalCell(null); }}
                        />
                      </div>
                    )}
                  </span>
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

function formatTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diff = (now - d) / 1000 / 60;
  if (diff < 1) return "az önce";
  if (diff < 60) return `${Math.round(diff)} dk önce`;
  if (diff < 60 * 24) return `${Math.round(diff / 60)} saat önce`;
  return `${d.toLocaleDateString("tr-TR")} ${d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit"
  })}`;
}
