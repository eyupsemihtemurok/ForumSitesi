import React, { useEffect, useState, useContext, useRef } from "react";
import { useParams } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { FaGithub, FaTwitter, FaInstagram, FaDiscord } from "react-icons/fa";
import Sidebar from "../components/Sidebar";
import ReportModal from "../components/ReportModal";
import api from "../utils/api";
import UserPreviewModal from "../components/UserPreviewModal";

// === PROFİL MESAJLARI SEKME COMPONENTİ ===
function ProfileMessagesTab({ username, user, authUser }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  // Rapor et modali için:
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReasons, setReportReasons] = useState([]);
  const [reportMsgId, setReportMsgId] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  // Düzenle için
  const [editMsgId, setEditMsgId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  // UserPreviewModal için state'ler
  const [previewUser, setPreviewUser] = useState(null);
  const [modalPos, setModalPos] = useState({ x: 0, y: 0 });
  const openTimer = useRef();
  const closeTimer = useRef();

  // Hover ile modal açma
  const handleUserMouseEnter = async (username, e) => {
    clearTimeout(closeTimer.current);
    clearTimeout(openTimer.current);
    // Mouse pozisyonu
    const rect = e.currentTarget.getBoundingClientRect();
    setModalPos({
      x: rect.left + rect.width / 2,
      y: rect.bottom + window.scrollY + 8,
    });

    openTimer.current = setTimeout(async () => {
      try {
        const res = await api.get(`/profile/${username}`);
        setPreviewUser(res.data);
      } catch {
        setPreviewUser(null);
      }
    }, 500);
  };
  const handleUserMouseLeave = () => {
    clearTimeout(openTimer.current);
    closeTimer.current = setTimeout(() => {
      setPreviewUser(null);
    }, 500);
  };
  const handleModalMouseEnter = () => {
    clearTimeout(closeTimer.current);
  };
  const handleModalMouseLeave = () => {
    closeTimer.current = setTimeout(() => {
      setPreviewUser(null);
    }, 500);
  };
  const handleUserClick = (username) => {
    setPreviewUser(null);
    window.location.href = `/profile/${username}`;
  };
  // Profil mesajlarını çek
  useEffect(() => {
    setLoading(true);
    fetch(`/api/profile/${username}/profile-messages`)
      .then(res => {
        if (!res.ok) throw new Error("Profil mesajları yüklenemedi.");
        return res.json();
      })
      .then(data => {
        setMessages(data);
        setError(null);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [username, sending, reportOpen, editLoading]);

  // Report Modal açılırsa nedenleri çek
  useEffect(() => {
    if (reportOpen && reportReasons.length === 0) {
      

      fetch("/api/reports/reasons", {
        headers: {
          Authorization: `Bearer ${authUser?.accessToken}`,
        },
      })
        .then(res => {
          if (!res.ok) throw new Error("Yetkisiz erişim");
          return res.json();
        })
        .then(setReportReasons)
        .catch((err) => {
          setReportReasons([]);
        });
    }
  }, [reportOpen, reportReasons.length]);

  const handleSend = async e => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/profile/${username}/profile-messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser?.accessToken}`,
        },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("Mesaj gönderilemedi.");
      setText("");
    } catch (err) {
      setError(err.message || "Mesaj gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  // Profil mesajı raporla
  async function handleReportSubmit(reason_id, detail) {
    setReportLoading(true);
    setReportError("");
    try {
      const res = await fetch(`/api/reports/profile-messages/${reportMsgId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser?.accessToken}`,
        },
        body: JSON.stringify({ reason_id, detail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Bir hata oluştu");
      setReportOpen(false);
      setReportMsgId(null);
      alert("Rapor başarıyla iletildi!");
    } catch (err) {
      setReportError(err.message);
    } finally {
      setReportLoading(false);
    }
  }

  // Mesaj düzenle
  async function handleEditMessage(msgId) {
    if (!editText.trim()) {
      alert("Mesaj boş olamaz.");
      return;
    }
    setEditLoading(true);
    try {
      const res = await fetch(`/api/profile/${username}/profile-messages/${msgId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser?.accessToken}`,
        },
        body: JSON.stringify({ text: editText }),
      });
      if (!res.ok) throw new Error("Düzenleme başarısız.");
      setEditMsgId(null);
      setEditText("");
    } catch {
      alert("Düzenleme başarısız.");
    } finally {
      setEditLoading(false);
    }
  }

  // Mesaj sil
  async function handleDelete(msgId) {
    if (!window.confirm("Bu mesajı silmek istediğine emin misin?")) return;
    try {
      const res = await fetch(`/api/profile/${username}/profile-messages/${msgId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authUser?.accessToken}`,
        },
      });
      if (!res.ok) throw new Error("Silme başarısız.");

      // Başarılı ise mesajı state'den çıkar
      setMessages(prevMessages => prevMessages.filter(msg => msg.id !== msgId));
    } catch {
      alert("Silme başarısız.");
    }
  }

  function formatDate(dateString) {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  return (
    <div className="profile-messages-tab">
      <div className="profile-message-box">
        <img
          src={authUser?.profile_image
            ? (authUser.profile_image.startsWith("/")
                ? authUser.profile_image
                : `/${authUser.profile_image}`)
            : "/default-avatar.png"}
          alt="avatar"
          className="profile-message-avatar"
        />
        <form className="profile-message-form" onSubmit={handleSend}>
          <textarea
            className="profile-message-input"
            placeholder={authUser ? "Profil mesajı yaz..." : "Giriş yapmalısın"}
            rows={2}
            value={text}
            onChange={e => setText(e.target.value)}
            disabled={!authUser || sending}
          />
          <div className="profile-message-toolbar">
            <button
              className="profile-message-send"
              type="submit"
              disabled={!authUser || sending || !text.trim()}
            >
              {sending ? "Gönderiliyor..." : "Yaz"}
            </button>
          </div>
        </form>
      </div>
      <div className="profile-messages-list">
        {loading ? (
          <div>Yükleniyor...</div>
        ) : error ? (
          <div className="profile-message-error">{error}</div>
        ) : !messages.length ? (
          <div className="profile-message-empty">
            {user?.username} isimli üyenin profilinde henüz hiç mesaj yok.
          </div>
        ) : (
          messages.map((msg, i) => (
            <div className="profile-message-item" key={msg.id || i}>
            <img
                  src={msg.avatar
                    ? (msg.avatar.startsWith("/") ? msg.avatar : "/" + msg.avatar)
                    : "/default-avatar.png"}
                  alt="avatar"
                  className="profile-message-avatar"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={e => handleUserMouseEnter(msg.author, e)}
                  onMouseLeave={handleUserMouseLeave}
                  onClick={() => handleUserClick(msg.author)}
                />
              <div className="profile-message-meta">
                <div className="profile-message-header">
                  <span
                    className="profile-message-author"
                    style={{ cursor: "pointer" }}
                    onMouseEnter={e => handleUserMouseEnter(msg.author, e)}
                    onMouseLeave={handleUserMouseLeave}
                    onClick={() => handleUserClick(msg.author)}
                  >
                    {msg.author}
                  </span>
                  <span className="profile-message-date">{formatDate(msg.created_at)}</span>
                </div>
                {editMsgId === msg.id ? (
                  <div className="profile-message-editbox">
                    <textarea
                      className="profile-edit-input"
                      value={editText}
                      onChange={e => setEditText(e.target.value)}
                      rows={2}
                      disabled={editLoading}
                    />
                    <div className="profile-edit-actions">
                      <button
                        className="profile-save-btn"
                        onClick={() => handleEditMessage(msg.id)}
                        disabled={editLoading || !editText.trim()}
                      >
                        Kaydet
                      </button>
                      <button
                        className="profile-cancel-btn"
                        onClick={() => setEditMsgId(null)}
                        disabled={editLoading}
                      >
                        İptal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="profile-message-text">{msg.text}</div>
                )}
                <div className="profile-message-actions">
                  <button
                    className="report"
                    onClick={() => {
                      setReportMsgId(msg.id);
                      setReportOpen(true);
                      setReportError("");
                    }}
                  >
                    Rapor et
                  </button>
                  {authUser?.username === msg.author && (
                    <>
                      <button
                        onClick={() => {
                          setEditMsgId(msg.id);
                          setEditText(msg.text);
                        }}
                      >
                        Düzenle
                      </button>
                      <button
                        className="delete"
                        onClick={() => handleDelete(msg.id)}
                      >
                        Sil
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        onSubmit={handleReportSubmit}
        reasons={reportReasons}
        loading={reportLoading}
        error={reportError}
      />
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

// === ABOUT SEKME COMPONENTİ ===
const ProfileAboutTab = ({ user }) => {
  function formatDate(dateString) {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  return (
    <div className="profile-about-tab">
      <div className="profile-about-row">
        <div className="profile-about-col">
          <span>Doğum günü:</span>
          <span>{formatDate(user.birthdate)}</span>
        </div>
        <div className="profile-about-col">
          <span>İsim:</span>
          <span>{user.fullname || "-"}</span>
        </div>
      </div>
      <hr />
      <div className="profile-about-row">
        <div className="profile-about-col">İletişim</div>
        <div className="profile-about-col">
          <span>Direct message:</span>
          <span>
            <a href={`/dm/send?to=${user.username}`} className="about-link">
              Özel mesaj gönder
            </a>
          </span>
        </div>
      </div>
    </div>
  );
};

// === PROFILE PAGE COMPONENT ===
export default function ProfilePage() {
  const { username } = useParams();
  const { user: authUser } = useContext(AuthContext);

  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [errorUser, setErrorUser] = useState(null);

  const [activeTab, setActiveTab] = useState("profilMesajlari");

  // Sekmeler için state ve loading, error yönetimi
  const [activities, setActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [errorActivities, setErrorActivities] = useState(null);

  const [messages, setMessages] = useState([]);
  const [loadingPrivateMessages, setLoadingPrivateMessages] = useState(false);
  const [errorPrivateMessages, setErrorPrivateMessages] = useState(null);

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [errorCategories, setErrorCategories] = useState(null);

  const [blocked, setBlocked] = useState(null);

  // Engel kontrol
  useEffect(() => {
    if (!user?.username) return;
    if (!authUser?.accessToken) return;

    fetch(`/api/profile/${user.username}/is-blocked`, {
      headers: {
        Authorization: `Bearer ${authUser.accessToken}`
      },
      credentials: 'include', // cookie kullanıyorsan, yoksa kaldırabilirsin
    })
      .then(res => {
        if (!res.ok) throw new Error('Sunucu hatası veya yetkisiz');
        return res.json();
      })
      .then(data => setBlocked(data.blocked))
      .catch(() => setBlocked(false));
  }, [user, authUser]);

  // Profil bilgisi çekme
  useEffect(() => {
    setLoadingUser(true);
    fetch(`/api/profile/${username}`)
      .then(res => (res.ok ? res.json() : Promise.reject("Kullanıcı bulunamadı")))
      .then(data => {
        setUser(data);
        setErrorUser(null);
      })
      .catch(err => setErrorUser(err))
      .finally(() => setLoadingUser(false));
  }, [username]);

  // Aktif sekmeye göre veri çekme
  useEffect(() => {
    if (!username) return;

    if (activeTab === "profilMesajlari") {
      // Profil mesajları zaten ProfileMessagesTab içinde yönetiliyor, bu yüzden burada boş bırakabiliriz
      return;
    }

    if (activeTab === "etkinlikler") {
      setLoadingActivities(true);
      fetch(`/api/profile/${username}/activities`)
        .then(res => (res.ok ? res.json() : []))
        .then(data => {
          setActivities(data);
          setErrorActivities(null);
        })
        .catch(() => setErrorActivities("Etkinlikler yüklenemedi."))
        .finally(() => setLoadingActivities(false));
    } else if (activeTab === "mesajlar") {
      setLoadingPrivateMessages(true);
      fetch(`/api/profile/${username}/messages`)
        .then(res => (res.ok ? res.json() : []))
        .then(data => {
          setMessages(data);
          setErrorPrivateMessages(null);
        })
        .catch(() => setErrorPrivateMessages("Mesajlar yüklenemedi."))
        .finally(() => setLoadingPrivateMessages(false));
    } else if (activeTab === "kategoriler") {
      setLoadingCategories(true);
      fetch(`/api/profile/${username}/message-categories`)
        .then(res => (res.ok ? res.json() : []))
        .then(data => {
          setCategories(data);
          setErrorCategories(null);
        })
        .catch(() => setErrorCategories("Kategoriler yüklenemedi."))
        .finally(() => setLoadingCategories(false));
    }
  }, [activeTab, username]);

  // Sekme içeriklerini render etme
  const renderTabContent = () => {
    switch (activeTab) {
      case "profilMesajlari":
        return (
          <ProfileMessagesTab username={username} user={user} authUser={authUser} />
        );

      case "etkinlikler":
        if (loadingActivities) return <div>Etkinlikler yükleniyor...</div>;
        if (errorActivities) return <div style={{ color: "red" }}>{errorActivities}</div>;
        if (!activities.length) return <div>Etkinlik yok.</div>;
        return (
          <div className="activity-list">
            {activities.map((a, i) => (
              <div className="activity-card" key={i}>
                <img
                  className="activity-avatar"
                  src={a.user_avatar ? `/${a.user_avatar}` : "/default-avatar.png"}
                  alt={a.username}
                />
                <div className="activity-content">
                  <div className="activity-main">
                    <span className="activity-username">{a.username}</span>,
                    {a.type === "post" ? (
                      <>
                        {" "}
                        <span className="activity-category">{a.category}</span> kategorisinde{" "}
                        <a className="activity-link" href={`/posts/${a.post_id}`}>
                          {a.post_title}
                        </a>{" "}
                        başlıklı bir konu açtı.
                      </>
                    ) : (
                      <>
                        {" "}
                        <a className="activity-link" href={`/posts/${a.post_id}#comment-${a.comment_id}`}>
                          {a.post_title}
                        </a>{" "}
                        başlıklı konuya bir mesaj yazdı.
                      </>
                    )}
                  </div>
                  {/* Özet veya mesajın kısa metni */}
                  <div className="activity-excerpt">
                    {a.type === "post"
                      ? a.post_excerpt?.slice(0, 120)
                      : a.comment_text?.slice(0, 120)}
                  </div>
                  {/* Tarih */}
                  <div className="activity-date">
                    {new Date(a.created_at).toLocaleString("tr-TR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      case "mesajlar":
        if (loadingPrivateMessages) return <div>Mesajlar yükleniyor...</div>;
        if (errorPrivateMessages) return <div style={{ color: "red" }}>{errorPrivateMessages}</div>;
        if (!messages.length) return <div>Mesaj yok.</div>;
        return (
          <div className="profile-messages-list">
            {messages.map((m, i) => (
              <a
                href={
                  m.type === "post"
                    ? `/posts/${m.id}`
                    : `/posts/${m.post_id}#comment-${m.id}`
                }
                className="profile-message-card"
                key={m.id || i}
              >
                <div className="profile-message-card-avatar">
                  <img
                    src={user?.avatar ? `/${user.avatar}` : "/default-avatar.png"}
                    alt="avatar"
                  />
                </div>
                <div className="profile-message-card-content">
                  {m.type === "post" ? (
                    <>
                      <div className="profile-message-card-title">{m.title}</div>
                      <div className="profile-message-card-desc">{m.content.slice(0, 200)}</div>
                      <div className="profile-message-card-meta">
                        <span>{user?.username}</span>
                        {" • "}
                        <span>{new Date(m.created_at).toLocaleDateString("tr-TR")}</span>
                        {m.category && (
                          <>
                            {" • "}
                            <span>{m.category}</span>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="profile-message-card-title">Yorum:</div>
                      <div className="profile-message-card-desc">{m.content.slice(0, 200)}</div>
                      <div className="profile-message-card-meta">
                        <span>
                          <i>
                            {m.post_title ? (
                              <>Konu: <span className="profile-message-card-post-title">{m.post_title}</span></>
                            ) : null}
                          </i>
                        </span>
                        {" • "}
                        <span>{user?.username}</span>
                        {" • "}
                        <span>{new Date(m.created_at).toLocaleDateString("tr-TR")}</span>
                        {m.category && (
                          <>
                            {" • "}
                            <span>{m.category}</span>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </a>
            ))}
          </div>
        );

      case "kategoriler":
        if (loadingCategories) return <div>Kategoriler yükleniyor...</div>;
        if (errorCategories) return <div style={{ color: "red" }}>{errorCategories}</div>;
        if (!categories.length) return <div>Kategori yok.</div>;
        return (
          <div>
            {categories.map((c, i) => (
              <div key={i} className="profile-category-card">
                <div className="profile-category-name">{c.forum}</div>
                <div className="profile-category-stats">
                  <span>Konu: <b>{c.topics}</b></span>
                  <span>Mesaj: <b>{c.messages}</b></span>
                </div>
              </div>
            ))}
          </div>
        );

      case "hakkinda":
        return <ProfileAboutTab user={user || { fullname: "-", birthdate: "-", username: username }} />;

      default:
        return null;
    }
  };

  // render öncesi blok kontrolü:
  if (blocked === null) return <div>Yükleniyor...</div>;
  if (blocked === true)
    return (
      <div
        className="profile-container blocked-message"
      >
        Bu kullanıcı sizi engellediği için profili görüntüleyemezsiniz.
      </div>
    );

  return (
    <div className="profilepage-container">
      <div className="main-content">
      <div className="left-column">
        {loadingUser ? (
          <div className="profile-container">Yükleniyor...</div>
        ) : errorUser ? (
          <div className="profile-container" style={{ color: 'red' }}>{errorUser}</div>
        ) : blocked ? (
          <div className="profile-container blocked-message">
            Bu kullanıcı sizi engellediği için profili görüntüleyemezsiniz.
          </div>
        ) : !user ? (
          <div className="profile-container">Kullanıcı bulunamadı.</div>
        ) : (
            <div className="profile-container">
              {/* Profil Kartı */}
              <div className="profile-header">
                <img
                  src={user?.avatar ? `/${user.avatar}` : "/default-avatar.png"}
                  alt="avatar"
                  className="profile-avatar"
                />
                <div>
                  <div className="profile-username">
                    {user.username}
                    {user.role && <span className="profile-role">{user.role}</span>}
                  </div>
                  <div className="profile-bio">{user.bio}</div>
                  <div className="profile-socials">
                    {user.socials?.github && (
                      <a
                        href={
                          user.socials.github.startsWith("http")
                            ? user.socials.github
                            : `https://github.com/${user.socials.github.replace(/^@/, "")}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        title="GitHub"
                      >
                        <FaGithub />
                      </a>
                    )}
                    {user.socials?.instagram && (
                      <a
                        href={
                          user.socials.instagram.startsWith("http")
                            ? user.socials.instagram
                            : `https://instagram.com/${user.socials.instagram.replace(/^@/, "")}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Instagram"
                      >
                        <FaInstagram />
                      </a>
                    )}
                    {user.socials?.twitter && (
                      <a
                        href={
                          user.socials.twitter.startsWith("http")
                            ? user.socials.twitter
                            : `https://twitter.com/${user.socials.twitter.replace(/^@/, "")}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Twitter"
                      >
                        <FaTwitter />
                      </a>
                    )}
                    {user.socials?.discord && (
                      <a
                        href={
                          user.socials.discord.startsWith("http")
                            ? user.socials.discord
                            : `https://discord.com/users/${user.socials.discord}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Discord"
                      >
                        <FaDiscord />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className="profile-stats">
                <div>
                  <strong>Konu</strong>
                  <br />
                  {user.stats?.topics ?? 0}
                </div>
                <div>
                  <strong>Mesaj</strong>
                  <br />
                  {user.stats?.posts ?? 0}
                </div>
                <div>
                  <strong>Beğeni</strong>
                  <br />
                  {user.stats?.likes ?? 0}
                </div>
                 <div>
                  <strong>Takipçi</strong>
                  <br />
                  {user.stats?.followers ?? 0}
                </div>
              </div>
              <div className="profile-meta">
                <div>Katılım: {user.joinDate ? new Date(user.joinDate).toLocaleDateString("tr-TR") : "-"}</div>
                <div>
                  Son Aktif:{" "}
                  {user.isOnline ? (
                    <span className="profile-online" title="Şu anda çevrimiçi">
                      <span className="profile-online-dot" />
                      Çevrimiçi
                    </span>
                  ) : (
                    user.lastActive ? new Date(user.lastActive).toLocaleDateString("tr-TR") : "-"
                  )}
                </div>
              </div>
              {/* SEKME MENÜSÜ */}
              <div className="profile-tabs">
                <button
                  className={activeTab === "profilMesajlari" ? "active" : ""}
                  onClick={() => setActiveTab("profilMesajlari")}
                >
                  Profil Mesajları
                </button>
                <button
                  className={activeTab === "etkinlikler" ? "active" : ""}
                  onClick={() => setActiveTab("etkinlikler")}
                >
                  Son Etkinlikler
                </button>
                <button
                  className={activeTab === "mesajlar" ? "active" : ""}
                  onClick={() => setActiveTab("mesajlar")}
                >
                  Mesajlar
                </button>
                <button
                  className={activeTab === "kategoriler" ? "active" : ""}
                  onClick={() => setActiveTab("kategoriler")}
                >
                  Mesajlarının Kategorileri
                </button>
                <button
                  className={activeTab === "hakkinda" ? "active" : ""}
                  onClick={() => setActiveTab("hakkinda")}
                >
                  Hakkında
                </button>
              </div>
              <div className="profile-tab-content">{renderTabContent()}</div>
            </div>
          )}
        </div>
        <aside className="right-column">
          <Sidebar />
        </aside>
      </div>
    </div>
  );
}
