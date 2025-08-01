import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FiHome, FiUsers, FiUser, FiFolder, FiMessageCircle, FiSettings, FiTrash, FiEye, FiEyeOff,
  FiEdit2, FiMail, FiUserX, FiMoreHorizontal, FiUserPlus, FiFilter, FiX ,FiGlobe, FiShield, 
  FiBell, FiActivity, FiCode, FiImage, FiUpload
} from "react-icons/fi";

function CategoryCard({ category, onEdit, onSettings, onDelete, onToggleVisibility }) {
  return (
    <div className="admin-category-card">
      <div className="admin-category-card-head">
        <div className="admin-category-avatar">{category.name[0].toUpperCase()}</div>
        <div>
          <div className="admin-category-title">{category.name}</div>
          <div className="admin-category-desc">{category.description || <span>Açıklama yok</span>}</div>
        </div>
        <button
          className="admin-category-eye-btn"
          onClick={() => onToggleVisibility(category)}
          title={category.is_hidden ? "Gizli, tıkla ve göster" : "Görünür, tıkla ve gizle"}
        >
          {category.is_hidden ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
      <div className="admin-category-stats">
        <div className="admin-category-blocks">
          <div className="cat-stat-number">{category.topics || 0}</div>
          <div className="cat-stat-label">Konu</div>
        </div>
        <div className="admin-category-blocks">
          <div className="cat-stat-number">{category.posts || 0}</div>
          <div className="cat-stat-label">Gönderi</div>
        </div>
      </div>
      <div className="admin-category-visibility" style={{ marginTop: 8 }}>
        {category.is_hidden
          ? <span className="cat-hidden">Gizli</span>
          : <span className="cat-visible">Görünür</span>}
      </div>
      <div className="admin-category-actions">
        <button title="Düzenle" onClick={() => onEdit(category)}><FiEdit2 /></button>
        <button title="Ayarlar" onClick={() => onSettings(category)}><FiSettings /></button>
        <button title="Sil" onClick={() => onDelete(category)}><FiTrash /></button>
      </div>
    </div>
  );
}

function StatCard({ value, label, color }) {
  return (
    <div className="admin-statcard">
      <div className="admin-statcard-value" style={{ color }}>{value}</div>
      <div className="admin-statcard-label">{label}</div>
    </div>
  );
}

function mapActivities(arr) {
  return arr.map((act, i) => {
    let initials = "";
    let action = "";
    let topic = "";
    if (act.type === "user") {
      initials = act.user?.[0]?.toUpperCase() || "";
      action = "adlı kullanıcı katıldı";
      topic = "";
    } else if (act.type === "post") {
      initials = "P";
      action = "başlıklı gönderi açıldı";
      topic = act.user;
    } else if (act.type === "comment") {
      initials = "Y";
      action = "yorum yapıldı";
      topic = act.user.length > 20 ? act.user.slice(0, 20) + "..." : act.user;
    }
    return {
      id: i,
      initials,
      user: act.user,
      action,
      topic,
      time: new Date(act.time).toLocaleString("tr-TR", {
        dateStyle: "short",
        timeStyle: "short"
      })
    };
  });
}

const CATEGORIES = [
  { key: "general", label: "Genel", icon: <FiGlobe /> },
  { key: "security", label: "Güvenlik", icon: <FiShield /> },
  { key: "email", label: "E-posta", icon: <FiMail /> },
  { key: "notifications", label: "Bildirimler", icon: <FiBell /> },
  { key: "appearance", label: "Görünüm", icon: <FiActivity /> },
  { key: "advanced", label: "Gelişmiş", icon: <FiCode /> },
];

function SettingsPanel() {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    axios
      .get("/api/admin/settings", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      .then((res) => {
        setSettings(res.data);
        setLoading(false);
      })
      .catch(() => {
        setError("Ayarlar yüklenemedi.");
        setLoading(false);
      });
  }, []);

  function handleChange(e) {
    const { name, type, value, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    axios
      .put("/api/admin/settings", settings, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      .then(() => setSuccess("Ayarlar kaydedildi!"))
      .catch(() => setError("Kayıt sırasında hata oluştu."))
      .finally(() => setSaving(false));
  }

  if (loading) return <div className="admin-settings-loading">Yükleniyor...</div>;

  return (
    <div className="admin-settings-container">
      {/* Başlık ve açıklama */}
      <div className="admin-settings-header">
        <h1 className="admin-settings-title">Ayarlar</h1>
        <div className="admin-settings-desc">
          Forum sitenizi yapılandırın ve özelleştirin
        </div>
      </div>
      <div className="admin-settings-content">
        {/* Sidebar sekmeler */}
        <div className="admin-settings-sidebar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              className={`admin-settings-tab-btn${activeTab === cat.key ? " active" : ""}`}
              onClick={() => setActiveTab(cat.key)}
              type="button"
            >
              <span className="tab-icon">{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>
        {/* İçerik kartı */}
        <form className="admin-settings-card" onSubmit={handleSubmit}>
          {/* === GENEL === */}
          {activeTab === "general" && (
            <>
              <div className="settings-section">
                <div className="settings-title">Site Bilgileri</div>
                <div className="settings-section">
                  <div className="settings-row">
                    <div className="settings-input-group">
                      <label>Site Adı</label>
                      <input
                        className="settings-input"
                        name="site_name"
                        value={settings.site_name || ""}
                        onChange={handleChange}
                        autoComplete="off"
                      />
                    </div>
                    <div className="settings-input-group">
                      <label>Site URL</label>
                      <input
                        className="settings-input"
                        name="site_url"
                        value={settings.site_url || ""}
                        onChange={handleChange}
                        autoComplete="off"
                      />
                    </div>
                  </div>
                  <div className="settings-input-group">
                    <label>Site Açıklaması</label>
                    <div className="settings-row">
                      <textarea
                        className="settings-input"
                        name="site_desc"
                        rows={2}
                        value={settings.site_desc || ""}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="settings-section">
                <div className="settings-title">Genel Ayarlar</div>
                <div className="settings-checkbox-list">
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="register_enabled"
                      checked={!!settings.register_enabled}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">Yeni Üye Kaydı</span>
                      <div className="settings-checkbox-desc">Yeni kullanıcıların kayıt olmasına izin ver</div>
                    </div>
                  </label>
                </div>
              </div>
            </>
          )}

          {/* === GÜVENLİK === */}
          {activeTab === "security" && (
            <>
              <div className="settings-section">
                <div className="settings-title">Güvenlik Ayarları</div>
                <div className="settings-checkbox-list">
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="enable_2fa"
                      checked={!!settings.enable_2fa}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">İki Faktörlü Kimlik Doğrulama</span>
                      <div className="settings-checkbox-desc">Hesap güvenliği için 2FA'yı etkinleştir</div>
                    </div>
                  </label>
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="force_strong_password"
                      checked={!!settings.force_strong_password}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">Güçlü Şifre Zorunluluğu</span>
                      <div className="settings-checkbox-desc">Kullanıcılardan güçlü şifre kullanmasını iste</div>
                    </div>
                  </label>
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="account_lock"
                      checked={!!settings.account_lock}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">Hesap Kilitleme</span>
                      <div className="settings-checkbox-desc">Başarısız giriş denemelerinden sonra hesabı kilitle</div>
                    </div>
                  </label>
                </div>
                <div className="settings-input-group">
                  <label>Minimum Gönderi Aralığı (saniye)</label>
                  <div className="settings-row">

                    <input
                      className="settings-input"
                      type="number"
                      name="min_post_interval"
                      value={settings.min_post_interval || ""}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="settings-checkbox-list">
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="enable_captcha"
                      checked={!!settings.enable_captcha}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">CAPTCHA Doğrulama</span>
                      <div className="settings-checkbox-desc">Yeni üyeleri ve kayıt için CAPTCHA kullan</div>
                    </div>
                  </label>
                </div>
              </div>
            </>
          )}

          {/* === E-POSTA === */}
          {activeTab === "email" && (
            <>
              <div className="settings-section">
                <div className="settings-title">SMTP Ayarları</div>
                <div className="settings-row2">
                  <div className="settings-input-group">
                    <label>SMTP Sunucusu</label>
                    <input
                      className="settings-input"
                      name="smtp_host"
                      value={settings.smtp_host || ""}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="settings-input-group">
                    <label>Port</label>
                    <input
                      className="settings-input"
                      type="number"
                      name="smtp_port"
                      value={settings.smtp_port || ""}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="settings-row2">
                  <div className="settings-input-group">
                    <label>Kullanıcı Adı</label>
                    <input
                      className="settings-input"
                      name="smtp_user"
                      value={settings.smtp_user || ""}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="settings-input-group">
                    <label>Şifre</label>
                    <input
                      className="settings-input"
                      type="password"
                      name="smtp_pass"
                      value={settings.smtp_pass || ""}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>
              <div className="settings-section">
                <div className="settings-title">E-posta Şablonları</div>
                <div className="settings-checkbox-list">
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="welcome_mail"
                      checked={!!settings.welcome_mail}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">Hoş Geldin E-postası</span>
                      <div className="settings-checkbox-desc">Yeni üyelere hoş geldin e-postası gönder</div>
                    </div>
                  </label>
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="reset_mail"
                      checked={!!settings.reset_mail}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">Şifre Sıfırlama</span>
                      <div className="settings-checkbox-desc">Şifre sıfırlama e-postalarını etkinleştir</div>
                    </div>
                  </label>
                </div>
              </div>
            </>
          )}


          {/* === BİLDİRİMLER === */}
          {activeTab === "notifications" && (
            <>
              <div className="settings-section">
                <div className="settings-title">Admin Bildirimleri</div>
                <div className="settings-checkbox-list">
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="notify_new_user"
                      checked={!!settings.notify_new_user}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">Yeni Üye Kaydı</span>
                      <span className="settings-checkbox-desc">Yeni üye kaydında bildirim al</span>
                    </div>
                  </label>
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="notify_content_report"
                      checked={!!settings.notify_content_report}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">İçerik Raporları</span>
                      <span className="settings-checkbox-desc">Kullanıcı raporlarında bildirim al</span>
                    </div>
                  </label>
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="notify_system_warning"
                      checked={!!settings.notify_system_warning}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">Sistem Uyarıları</span>
                      <span className="settings-checkbox-desc">Sistem sorunlarında bildirim al</span>
                    </div>
                  </label>
                </div>
              </div>
              <div className="settings-section">
                <div className="settings-title">Kullanıcı Bildirimleri</div>
                <div className="settings-checkbox-list">
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="user_email_notification"
                      checked={!!settings.user_email_notification}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">E-posta Bildirimleri</span>
                      <span className="settings-checkbox-desc">Kullanıcıların e-posta bildirimi almasına izin ver</span>
                    </div>
                  </label>
                  <label className="settings-checkbox-row">
                    <input
                      type="checkbox"
                      name="user_push_notification"
                      checked={!!settings.user_push_notification}
                      onChange={handleChange}
                    />
                    <div>
                      <span className="settings-checkbox-label">Push Bildirimleri</span>
                      <span className="settings-checkbox-desc">Tarayıcı push bildirimi desteği</span>
                    </div>
                  </label>
                </div>
              </div>
            </>
          )}

          {/* === GÖRÜNÜM === */}
          {activeTab === "appearance" && (
            <div className="settings-section">
              <div className="settings-title">Logo ve Favicon</div>
              <div className="logo-favicon-row">
                <label className="logo-upload-box">
                  <input type="file" accept="image/*" disabled />
                  <div>
                    <FiImage size={26} style={{ opacity: 0.7 }} />
                    <div>Logo yüklemek için tıklayın</div>
                  </div>
                </label>
                <label className="favicon-upload-box">
                  <input type="file" accept="image/*" disabled />
                  <div>
                    <FiUpload size={24} style={{ opacity: 0.7 }} />
                    <div>Favicon yüklemek için tıklayın</div>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* === GELİŞMİŞ === */}
          {activeTab === "advanced" && (
            <>
              {/* === PERFORMANS === */}
              <div className="settings-section">
                <div className="settings-title">Performans</div>
                <div className="settings-checkbox-list">
                  <div className="settings-checkbox-group">
                    <label className="settings-checkbox-row">
                      <input
                        type="checkbox"
                        name="cache_enabled"
                        checked={!!settings.cache_enabled}
                        onChange={handleChange}
                      />
                      <div>
                        <span className="settings-checkbox-label">Cache Sistemi</span>
                        <span className="settings-checkbox-desc">Sayfa cache'ini etkinleştir</span>
                      </div>
                    </label>
                    <label className="settings-checkbox-row">
                      <input
                        type="checkbox"
                        name="image_optimize"
                        checked={!!settings.image_optimize}
                        onChange={handleChange}
                      />
                      <div>
                        <span className="settings-checkbox-label">Resim Sıkıştırma</span>
                        <span className="settings-checkbox-desc">Yüklenen resimleri otomatik sıkıştır</span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* === API AYARLARI === */}
              <div className="settings-section">
                <div className="settings-title">API Ayarları</div>
                <div className="settings-row">
                  <div className="settings-input-group" style={{ maxWidth: 350 }}>
                    <label>API Anahtarı</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input
                        className="settings-input"
                        type="password"
                        name="api_key"
                        value={settings.api_key || ""}
                        onChange={handleChange}
                        style={{ flex: 1 }}
                      />
                      <button type="button" className="settings-refresh-btn">Yenile</button>
                    </div>
                    <span className="settings-checkbox-desc">API erişimi için anahtarınızı kullanın</span>
                  </div>
                </div>
              </div>

              {/* === VERİTABANI === */}
              <div className="settings-section">
                <div className="settings-db-maintenance">
                  <div className="settings-db-maintenance-title">Veritabanı Bakımı</div>
                  <div className="settings-db-maintenance-desc">
                    Veritabanınızı optimize etmek ve gereksiz verileri temizlemek için bu araçları kullanın.
                  </div>
                  <div className="settings-db-btn-group">
                    <button type="button" className="settings-db-btn">Optimize Et</button>
                    <button type="button" className="settings-db-btn">Yedek Al</button>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="settings-footer">
            <button className="settings-save-btn" type="submit" disabled={saving}>
              {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
            </button>
          </div>
          {success && <div className="settings-success-msg">{success}</div>}
          {error && <div className="settings-error-msg">{error}</div>}
        </form>
      </div>
    </div>
  );
}

const SIDEBAR_ITEMS = [
  { icon: <FiHome />, label: "Dashboard", key: "dashboard" },
  { icon: <FiUsers />, label: "Kullanıcılar", key: "users" },
  { icon: <FiFolder />, label: "Kategoriler", key: "categories" },
  { icon: <FiMessageCircle />, label: "Gönderiler", key: "posts" },
  { icon: <FiSettings />, label: "Ayarlar", key: "settings" },
];

export default function AdminPage() {
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);

  // Kullanıcılar/Kategoriler/Gönderiler state
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [newUserOpen, setNewUserOpen] = useState(false);
  const [newUserData, setNewUserData] = useState({ username: "", email: "", password: "", role: "user" });
  const [newUserError, setNewUserError] = useState("");
  const navigate = useNavigate();

  const [editCategory, setEditCategory] = useState(null);
  const [editCategoryData, setEditCategoryData] = useState({ name: "", slug: "", description: "" });
  const [editCategoryError, setEditCategoryError] = useState("");
  const [settingsCategory, setSettingsCategory] = useState(null);
  const [deleteCategory, setDeleteCategory] = useState(null);
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [newCategoryData, setNewCategoryData] = useState({ name: "", slug: "", description: "" });
  const [newCategoryError, setNewCategoryError] = useState("");
  const [deletePostModal, setDeletePostModal] = useState(null);
  const [editPostModal, setEditPostModal] = useState(null);
  const [editPostData, setEditPostData] = useState({ title: '', content: '' });
  const [editPostError, setEditPostError] = useState('');
  const [postSearch, setPostSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [editUserModal, setEditUserModal] = useState(null);
  const [banUserModal, setBanUserModal] = useState(null);
  const [mailUserModal, setMailUserModal] = useState(null);
  const [mailData, setMailData] = useState({ subject: '', message: '' });
  const [mailError, setMailError] = useState('');
  const [mailSuccess, setMailSuccess] = useState('');

  const handleEdit = (category) => setEditCategory(category);
  const handleSettings = (category) => setSettingsCategory(category);
  const handleDelete = (category) => setDeleteCategory(category);

  const handleToggleVisibility = async (category) => {
    const token = localStorage.getItem("token");
    try {
      await axios.put(`/api/admin/categories/${category.id}/toggle-visibility`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategories(cats =>
        cats.map(cat =>
          cat.id === category.id ? { ...cat, is_hidden: !cat.is_hidden } : cat
        )
      );
    } catch (err) {
      alert("Kategori görünürlüğü değiştirilemedi.");
    }
  };

  const handleCategoryUpdate = async (e) => {
    e.preventDefault();
    if (!editCategoryData.name || !editCategoryData.slug) {
      setEditCategoryError("Ad ve slug zorunlu.");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      await axios.put(`/api/admin/categories/${editCategory.id}`, editCategoryData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const res = await axios.get("/api/admin/categories", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategories(res.data);
      setEditCategory(null);
    } catch (err) {
      setEditCategoryError("Kategori güncellenemedi.");
    }
  };

  const handleViewPost = (post) => {
    navigate(`/posts/${post.id}`);
  };

  const confirmDeletePost = async () => {
    if (!deletePostModal) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`/api/admin/posts/${deletePostModal.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const res = await axios.get("/api/admin/posts", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPosts(res.data);
      setDeletePostModal(null);
    } catch (err) {
      alert("Gönderi silinemedi!");
      setDeletePostModal(null);
    }
  };

  const handleHidePost = async (post) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`/api/admin/posts/${post.id}/toggle-visibility`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const res = await axios.get("/api/admin/posts", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPosts(res.data);
      alert("Gizlilik durumu değiştirildi.");
    } catch (err) {
      alert("İşlem başarısız!");
    }
  };

  const filteredPosts = posts.filter((p) => {
    if (postSearch && !p.title.toLowerCase().includes(postSearch.toLowerCase()))
      return false;
    if (statusFilter && p.status !== statusFilter)
      return false;
    return true;
  });

  const confirmDeleteCategory = async () => {
    if (!deleteCategory) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`/api/admin/categories/${deleteCategory.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const res = await axios.get("/api/admin/categories", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategories(res.data);
      setDeleteCategory(null);
    } catch (err) {
      alert("Kategori silinemedi!");
      setDeleteCategory(null);
    }
  };

  const handleBanUser = async (user) => {
    const token = localStorage.getItem("token");
    try {
      await axios.put(`/api/admin/users/${user.id}/ban-toggle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const res = await axios.get("/api/admin/users", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data);
    } catch (err) {
      alert("Kullanıcı banlama işlemi başarısız!");
    }
  };

  const pageSize = 10;
  const totalPages = Math.ceil(filteredPosts.length / pageSize);
  const pagedPosts = filteredPosts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  useEffect(() => {
    setCurrentPage(1);
  }, [postSearch, statusFilter]);

  useEffect(() => {
    if (editCategory) {
      setEditCategoryData({
        name: editCategory.name,
        slug: editCategory.slug,
        description: editCategory.description || ""
      });
      setEditCategoryError("");
    }
  }, [editCategory]);

  // Dashboard verisini çek
  useEffect(() => {
    if (activeMenu !== "dashboard") return;
    setLoading(true);
    axios.get("/api/admin/stats", {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
    })
      .then(res => {
        setStats({
          ...res.data,
          weeklyStats: res.data.weekStats,
          recentActivities: mapActivities(res.data.activities),
        });
      })
      .catch(err => {
        setStats(null);
        if (err.response && err.response.status === 403) {
          navigate("/");
        }
      })
      .finally(() => setLoading(false));
  }, [activeMenu, navigate]);

  // Users/Categories/Posts verisini çek
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (activeMenu === "users") {
      setLoading(true);
      axios.get("/api/admin/users", { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setUsers(res.data))
        .finally(() => setLoading(false));
    } else if (activeMenu === "categories") {
      setLoading(true);
      axios.get("/api/admin/categories", { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setCategories(res.data))
        .finally(() => setLoading(false));
    } else if (activeMenu === "posts") {
      setLoading(true);
      axios.get("/api/admin/posts", { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setPosts(res.data))
        .finally(() => setLoading(false));
    }
  }, [activeMenu]);

  // Filtrelenmiş kullanıcılar
  const filteredUsers = users.filter(u => {
    if (search && !u.username.toLowerCase().includes(search.toLowerCase())) return false;
    if (roleFilter && u.role !== roleFilter) return false;
    if (statusFilter === "active" && u.status === "banned") return false;
    if (statusFilter === "banned" && u.status !== "banned") return false;
    return true;
  });

  // Yeni kullanıcı ekleme işlemi
  const handleAddUser = async (e) => {
    e.preventDefault();
    setNewUserError("");
    if (!newUserData.username || !newUserData.email || !newUserData.password) {
      setNewUserError("Tüm alanları doldurun.");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      await axios.post("/api/admin/users", newUserData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNewUserOpen(false);
      setNewUserData({ username: "", email: "", password: "", role: "user" });
      setLoading(true);
      const res = await axios.get("/api/admin/users", { headers: { Authorization: `Bearer ${token}` } });
      setUsers(res.data);
    } catch (err) {
      setNewUserError(err?.response?.data?.message || "Kullanıcı eklenemedi.");
    }
  };

  // Sidebar menüleri
  const SIDEBAR_ITEMS = [
    { icon: <FiHome />, label: "Dashboard", key: "dashboard" },
    { icon: <FiUsers />, label: "Kullanıcılar", key: "users" },
    { icon: <FiFolder />, label: "Kategoriler", key: "categories" },
    { icon: <FiMessageCircle />, label: "Gönderiler", key: "posts" },
    { icon: <FiSettings />, label: "Ayarlar", key: "settings" },
  ];

  return (
    <div className="admin-root">
      <nav className="admin-sidebar">
        <div className="admin-logo">
          Forum Admin <div className="admin-logo-mini">Yönetim Paneli</div>
        </div>
        {SIDEBAR_ITEMS.map(item => (
          <div
            key={item.key}
            onClick={() => setActiveMenu(item.key)}
            className={"admin-sidebar-item" + (activeMenu === item.key ? " active" : "")}
          >
            <span className="admin-sidebar-icon">{item.icon}</span>
            {item.label}
          </div>
        ))}
      </nav>
      <div className="admin-main">
        {activeMenu === "dashboard" && (
          <div>
            <h1 className="admin-title">Dashboard</h1>
            <div className="admin-subtitle">
              Forum istatistiklerinizi ve aktivitelerinizi takip edin
            </div>
            {loading ? (
              <div>Yükleniyor...</div>
            ) : stats ? (
              <>
                <div className="admin-stats-row">
                  <StatCard value={stats.totalUsers} label="Toplam Kullanıcı" color="#2979ff" />
                  <StatCard value={stats.totalPosts} label="Toplam Gönderi" color="#14cba8" />
                  <StatCard value={stats.dailyVisits} label="Günlük Ziyaret" color="#a03cf2" />
                  <StatCard value={stats.activeUsers} label="Aktif Kullanıcı" color="#ff9100" />
                </div>
                <div className="admin-bottom-row">
                  <div className="admin-activities">
                    <div className="admin-activities-title">Son Aktiviteler</div>
                    <div>
                      {stats.recentActivities && stats.recentActivities.length > 0 ? (
                        stats.recentActivities.map(act => (
                          <div key={act.id} className="admin-activity-row">
                            <div className="admin-activity-avatar">{act.initials}</div>
                            <div>
                              <span className="admin-activity-user">{act.user}</span> {act.action}{" "}
                              <span className="admin-activity-topic">{act.topic}</span>
                              <div className="admin-activity-time">{act.time}</div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div>Hiç aktivite yok.</div>
                      )}
                    </div>
                  </div>
                  <div className="admin-sideboxes">
                    <div className="admin-sidebox">
                      <div className="admin-sidebox-title">Bu Hafta</div>
                      <div className="admin-sidebox-row">Yeni Üyeler: <b>{stats.weeklyStats?.newUsers}</b></div>
                      <div className="admin-sidebox-row">Yeni Konular: <b>{stats.weeklyStats?.newTopics}</b></div>
                      <div className="admin-sidebox-row">Toplam Yanıt: <b>{stats.weeklyStats?.replies}</b></div>
                    </div>
                    <div className="admin-sidebox">
                      <div className="admin-sidebox-title">Popüler Kategoriler</div>
                      {stats.popularCategories && stats.popularCategories.map(cat => (
                        <div key={cat.name} className="admin-category-row">
                          <span>{cat.name}</span>
                          <span className="admin-category-count">{cat.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div>Veri bulunamadı!</div>
            )}
          </div>
        )}

        {/* ...users, categories, posts, settings renderları buradan aynı şekilde devam ediyor... */}

        {activeMenu === "users" && (
          <div className="admin-users-panel">
            <div className="admin-header-row">
              <div className="admin-header-title">
                <h2 className="admin-page-title">Kullanıcı Yönetimi</h2>
                <div className="admin-page-desc">Forum kullanıcılarını yönetin ve denetleyin</div>
              </div>
              <div className="admin-header-actions">
                <div className="admin-users-searchbar">
                  <input
                    type="text"
                    className="admin-search"
                    placeholder="Kullanıcı ara..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <div className="admin-users-actions">
                  <button className="admin-btn admin-btn-light" onClick={() => setFilterOpen(f => !f)}>
                    <FiFilter /> Filtrele
                  </button>
                  <button className="admin-btn admin-btn-main" onClick={() => setNewUserOpen(true)}>
                    <FiUserPlus /> Yeni Kullanıcı
                  </button>
                </div>
              </div>
            </div>

            {/* Filtre modalı */}
            {filterOpen && (
              <div className="admin-filter-modal">
                <div className="admin-filter-modal-content">
                  <div className="admin-filter-card">
                    <div className="admin-filter-title">Filtrele</div>
                    <button className="admin-filter-close" onClick={closeFilter}>×</button>
                  </div>
                  <div className="admin-filter-card">
                    <label htmlFor="role">Rol:</label>
                    <select id="role" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
                      <option value="">Tümü</option>
                      <option value="admin">Admin</option>
                      <option value="user">Kullanıcı</option>
                    </select>
                  </div>
                  <div className="admin-filter-card">
                    <label htmlFor="status">Durum:</label>
                    <select id="status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                      <option value="">Tümü</option>
                      <option value="active">Aktif</option>
                      <option value="banned">Yasaklı</option>
                    </select>
                  </div>
                  <div className="admin-modal-actions">
                    <button className="admin-modal-btn" onClick={closeFilter}>Filtreyi Uygula</button>
                  </div>
                </div>
              </div>
            )}

            {/* Yeni kullanıcı modalı */}
            {newUserOpen && (
              <div className="admin-newuser-modal">
                <div className="admin-newuser-modal-content">
                  <div className="admin-filter-header">
                    <span>Yeni Kullanıcı Ekle</span>
                    <button className="admin-filter-close" onClick={() => setNewUserOpen(false)}>
                      <FiX />
                    </button>
                  </div>
                  <form className="admin-newuser-form" onSubmit={handleAddUser}>
                    Kullanıcı adı
                    <input
                      type="text"
                      placeholder="Kullanıcı adı giriniz"
                      value={newUserData.username}
                      onChange={e => setNewUserData(v => ({ ...v, username: e.target.value }))}
                    />
                    E-posta
                    <input
                      type="email"
                      placeholder="E-posta giriniz"
                      value={newUserData.email}
                      onChange={e => setNewUserData(v => ({ ...v, email: e.target.value }))}
                    />
                    Şifre
                    <input
                      type="password"
                      placeholder="Şifre giriniz"
                      value={newUserData.password}
                      onChange={e => setNewUserData(v => ({ ...v, password: e.target.value }))}
                    />
                    Role
                    <select
                      value={newUserData.role}
                      onChange={e => setNewUserData(v => ({ ...v, role: e.target.value }))}
                    >
                      <option value="user">Kullanıcı</option>
                      <option value="admin">Admin</option>
                    </select>
                    {newUserError && <div className="admin-form-error">{newUserError}</div>}
                    <button className="admin-btn admin-btn-main" type="submit">Ekle</button>
                  </form>
                </div>
              </div>
            )}

            <div className="admin-users-table-wrap">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th>Kullanıcı</th>
                    <th>Rol</th>
                    <th>Durum</th>
                    <th>Katılım</th>
                    <th>Gönderiler</th>
                    <th>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={7}>Yükleniyor...</td></tr>
                  ) : (
                    filteredUsers.map((u, i) => (
                      <tr key={u.id}>
                        <td>
                          <div className="admin-usercell">
                            <span className="admin-user-avatar">
                              {u.username?.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                            </span>
                            <div>
                              <div className="admin-user-name">{u.username}</div>
                              <div className="admin-user-mail">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={"admin-role-label " + (u.role === "admin" ? "role-admin" : "role-user")}>
                            {u.role === "admin" ? "Admin" : "Kullanıcı"}
                          </span>
                        </td>
                        <td>
                          {u.status === "banned" ?
                            <span className="admin-status-banned">Yasaklı</span> :
                            <span className="admin-status-active">Aktif</span>}
                        </td>
                        <td>{new Date(u.created_at).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" })}</td>
                        <td>{u.posts}</td>
                        <td>
                          <button
                            className="admin-table-btn"
                            title="Düzenle"
                            onClick={() => setEditUserModal(u)}
                          ><FiEdit2 />
                          </button>
                          <button
                            className="admin-table-btn"
                            title="Mail gönder"
                            onClick={() => {
                              setMailUserModal(u);
                              setMailData({ subject: '', message: '' });
                              setMailError('');
                              setMailSuccess('');
                            }}
                          >
                            <FiMail />
                          </button>
                          <button
                            className="admin-table-btn"
                            title={u.status === "banned" ? "Yasaktan Çıkar" : "Yasakla"}
                            onClick={() => setBanUserModal(u)}
                          ><FiUserX />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {/* Kullanıcı düzenleme modalı */}
              {editUserModal && (
                <div className="admin-modal-bg">
                  <div className="admin-modal">
                    <div className="admin-modal-header">
                      <span>Kullanıcıyı Düzenle</span>
                      <button className="admin-modal-close" onClick={() => setEditUserModal(null)}>×</button>
                    </div>
                    <form
                      className="admin-modal-form"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        // API çağrısı ve kullanıcı güncelleme kodu (doldurulacak)
                        setEditUserModal(null);
                      }}
                    >
                      <label>Kullanıcı Adı</label>
                      <input type="text" value={editUserModal.username}
                        onChange={e =>
                          setEditUserModal({ ...editUserModal, username: e.target.value })
                        }
                      />
                      {/* Diğer alanlar eklenebilir */}
                      <div className="admin-modal-actions">
                        <button type="button" className="admin-btn admin-btn-light" onClick={() => setEditUserModal(null)}>
                          İptal
                        </button>
                        <button type="submit" className="admin-btn admin-btn-main">
                          Kaydet
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
              {/* Ban kullanıcı modalı */}
              {banUserModal && (
                <div className="admin-modal-bg">
                  <div className="admin-modal delete-modal">
                    <div className="delete-modal-title">{banUserModal.status === "banned" ? "Yasaktan Çıkar" : "Kullanıcıyı Yasakla"}</div>
                    <div className="delete-modal-message">
                      <b>{banUserModal.username}</b> kullanıcısını {banUserModal.status === "banned" ? "yasaktan çıkarmak" : "yasaklamak"} istiyor musun?
                    </div>
                    <div className="delete-modal-actions">
                      <button className="delete-btn" onClick={() => handleBanUser(banUserModal)}>
                        Evet
                      </button>
                      <button className="cancel-btn" onClick={() => setBanUserModal(null)}>
                        Vazgeç
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {/* Mail gönder modalı */}
              {mailUserModal && (
                <div className="admin-modal-bg">
                  <div className="admin-modal">
                    <div className="admin-modal-header">
                      <span>
                        {mailUserModal.username} kullanıcısına e-posta gönder
                      </span>
                      <button className="admin-modal-close" onClick={() => setMailUserModal(null)}>×</button>
                    </div>
                    <form
                      className="admin-modal-form"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setMailError('');
                        setMailSuccess('');
                        if (!mailData.subject || !mailData.message) {
                          setMailError("Konu ve mesaj zorunlu.");
                          return;
                        }
                        try {
                          const token = localStorage.getItem("token");
                          await axios.post(
                            `/api/admin/users/${mailUserModal.id}/mail`,
                            mailData,
                            { headers: { Authorization: `Bearer ${token}` } }
                          );
                          setMailSuccess("E-posta gönderildi!");
                          setTimeout(() => setMailUserModal(null), 1200);
                        } catch (err) {
                          setMailError("E-posta gönderilemedi!");
                        }
                      }}
                    >
                      <label>Konu</label>
                      <input
                        type="text"
                        value={mailData.subject}
                        onChange={e => setMailData(v => ({ ...v, subject: e.target.value }))}
                      />
                      <label>Mesaj</label>
                      <textarea
                        rows={4}
                        value={mailData.message}
                        onChange={e => setMailData(v => ({ ...v, message: e.target.value }))}
                      />
                      {mailError && <div className="admin-form-error">{mailError}</div>}
                      {mailSuccess && <div className="admin-form-success">{mailSuccess}</div>}
                      <div className="admin-modal-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-light"
                          onClick={() => setMailUserModal(null)}
                        >İptal</button>
                        <button type="submit" className="admin-btn admin-btn-main">Gönder</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeMenu === "categories" && (
          <div>
            <div className="admin-categories-header-row">
              <h2 className="admin-page-title">Kategori Yönetimi</h2>
              <button className="admin-btn admin-btn-main" onClick={() => setNewCategoryOpen(true)}>
                + Yeni Kategori
              </button>
            </div>
            <div className="admin-page-desc">
              Forum kategorilerinizi düzenleyin ve yönetin
            </div>
            {loading ? "Yükleniyor..." : (
              <div className="admin-category-grid">
                {categories.map((c, i) => (
                  <CategoryCard
                    key={c.id}
                    category={c}
                    color={["#2979ff", "#12bb6a", "#ffa800", "#9747ff", "#f23e3e"][i % 5]}
                    onEdit={handleEdit}
                    onSettings={handleSettings}
                    onDelete={handleDelete}
                    onToggleVisibility={handleToggleVisibility}
                  />
                ))}
              </div>
            )}
            {/* Kategori düzenle modalı */}
            {editCategory && (
              <div className="admin-modal-bg">
                <div className="admin-modal">
                  <div className="admin-modal-header">
                    <span>Kategori Düzenle</span>
                    <button className="admin-modal-close" onClick={() => setEditCategory(null)}>×</button>
                  </div>
                  <form
                    className="admin-modal-form"
                    onSubmit={handleCategoryUpdate}
                  >
                    <label>Kategori Adı</label>
                    <input
                      type="text"
                      value={editCategoryData.name}
                      onChange={e => setEditCategoryData({...editCategoryData, name: e.target.value})}
                    />
                    <label>Slug ( Kategori adını küçük harflerle yazınız )</label>
                    <input
                      type="text"
                      value={editCategoryData.slug}
                      onChange={e => setEditCategoryData({...editCategoryData, slug: e.target.value})}
                    />
                    <label>Açıklama</label>
                    <textarea
                      value={editCategoryData.description}
                      onChange={e => setEditCategoryData({...editCategoryData, description: e.target.value})}
                    />
                    {editCategoryError && <div className="admin-form-error">{editCategoryError}</div>}
                    <div className="admin-modal-actions">
                      <button
                        type="button"
                        className="admin-btn admin-btn-light"
                        onClick={() => setEditCategory(null)}
                      >
                        İptal
                      </button>
                      <button type="submit" className="admin-btn admin-btn-main">
                        Güncelle
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
            {/* Kategori ayarları modalı */}
            {settingsCategory && (
              <div className="admin-modal-bg">
                <div className="admin-modal settings-category-modal">
                  <div className="settings-modal-title">Kategori Ayarları</div>
                  <div className="settings-modal-row">
                    <span className="settings-label">Adı:</span>
                    <span className="settings-value">{settingsCategory.name}</span>
                  </div>
                  <div className="settings-modal-row">
                    <span className="settings-label">Slug:</span>
                    <span className="settings-value">{settingsCategory.slug}</span>
                  </div>
                  <div className="settings-modal-row">
                    <span className="settings-label">Açıklama:</span>
                    <span className="settings-value">{settingsCategory.description || <i>Yok</i>}</span>
                  </div>
                  <div className="settings-modal-row">
                    <span className="settings-label">Durum:</span>
                    <span className="settings-value">
                      {settingsCategory.is_hidden ? (
                        <span style={{ color: "#ff4e4e", fontWeight: 600 }}>Gizli</span>
                      ) : (
                        <span style={{ color: "#34bc77", fontWeight: 600 }}>Görünür</span>
                      )}
                    </span>
                  </div>
                  {settingsCategory.created_at && (
                    <div className="settings-modal-row">
                      <span className="settings-label">Oluşturuldu:</span>
                      <span className="settings-value">
                        {new Date(settingsCategory.created_at).toLocaleDateString("tr-TR")}
                      </span>
                    </div>
                  )}
                  <div className="settings-modal-actions">
                    <button className="settings-close-btn" onClick={() => setSettingsCategory(null)}>
                      Kapat
                    </button>
                  </div>
                </div>
              </div>
            )}
            {/* Kategori sil modalı */}
            {deleteCategory && (
              <div className="admin-modal-bg">
                <div className="admin-modal delete-category-modal">
                  <div className="delete-modal-title">Kategoriyi Sil</div>
                  <div className="delete-modal-message">
                    <b>{deleteCategory.name}</b> kategorisini silmek istiyor musun?
                  </div>
                  <div className="delete-modal-actions">
                    <button
                      className="delete-btn"
                      onClick={confirmDeleteCategory}
                    >
                      Evet, Sil
                    </button>
                    <button
                      className="cancel-btn"
                      onClick={() => setDeleteCategory(null)}
                    >
                      Vazgeç
                    </button>
                  </div>
                </div>
              </div>
            )}
            {/* Yeni kategori ekleme modalı */}
            {newCategoryOpen && (
              <div className="admin-modal-bg">
                <div className="admin-modal" style={{ minWidth: 400 }}>
                  <div className="admin-modal-header">
                    <span>Yeni Kategori Ekle</span>
                    <button onClick={() => setNewCategoryOpen(false)} className="admin-modal-close">×</button>
                  </div>
                  <form
                    className="admin-modal-form"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setNewCategoryError("");
                      if (!newCategoryData.name || !newCategoryData.slug) {
                        setNewCategoryError("Kategori adı ve slug zorunlu.");
                        return;
                      }
                      try {
                        const token = localStorage.getItem("token");
                        await axios.post("/api/admin/categories", newCategoryData, {
                          headers: { Authorization: `Bearer ${token}` }
                        });
                        const res = await axios.get("/api/admin/categories", {
                          headers: { Authorization: `Bearer ${token}` }
                        });
                        setCategories(res.data);
                        setNewCategoryOpen(false);
                        setNewCategoryData({ name: "", slug: "", description: "" });
                      } catch (err) {
                        setNewCategoryError(
                          err?.response?.data?.message || "Kategori eklenemedi."
                        );
                      }
                    }}
                  >
                    <label>Kategori Adı</label>
                    <input
                      type="text"
                      placeholder="Kategori adı girin"
                      value={newCategoryData.name}
                      onChange={e =>
                        setNewCategoryData(v => ({ ...v, name: e.target.value }))
                      }
                    />
                    <label>Slug ( Kategori adını küçük harflerle yazınız )</label>
                    <input
                      type="text"
                      placeholder="slug (ör: yazilim)"
                      value={newCategoryData.slug}
                      onChange={e =>
                        setNewCategoryData(v => ({ ...v, slug: e.target.value }))
                      }
                    />
                    <label>Açıklama</label>
                    <input
                      type="text"
                      placeholder="Açıklama (isteğe bağlı)"
                      value={newCategoryData.description}
                      onChange={e =>
                        setNewCategoryData(v => ({ ...v, description: e.target.value }))
                      }
                    />
                    {newCategoryError && (
                      <div className="admin-form-error">{newCategoryError}</div>
                    )}
                    <button type="submit" className="admin-btn admin-btn-main" style={{ marginTop: 18 }}>
                      Kaydet
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {activeMenu === "posts" && (
          <div className="admin-posts-panel">
            <div className="admin-posts-header-row">
              <h2 className="admin-page-title">Gönderi Yönetimi</h2>
              <div className="admin-page-desc">
                Forum gönderilerini moderasyonu ve yönetimi
              </div>
              <div className="admin-posts-actions">
                <input
                  type="text"
                  className="admin-search"
                  placeholder="Gönderi ara..."
                  value={postSearch}
                  onChange={e => setPostSearch(e.target.value)}
                />
                <select
                  className="admin-filter-select"
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                >
                  <option value="">Tüm Durumlar</option>
                  <option value="published">Yayında</option>
                  <option value="draft">Taslak</option>
                  <option value="pending">Beklemede</option>
                </select>
                <button
                  className="admin-btn admin-btn-light"
                  onClick={() => { setPostSearch(""); setStatusFilter(""); }}
                >
                  Filtreyi Sıfırla
                </button>
              </div>
            </div>
            <div className="admin-table-wrapper">
              <table className="admin-posts-table">
                <thead>
                  <tr>
                    <th>Gönderi</th>
                    <th>Kategori</th>
                    <th>Durum</th>
                    <th>İstatistikler</th>
                    <th>Tarih</th>
                    <th>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedPosts.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="admin-post-title-row">
                          <span className="admin-post-title">{p.title}</span>
                        </div>
                        <div className="admin-post-author">
                          <span className="admin-author-avatar"><FiUser /></span>
                          <span className="admin-author-name">{p.author}</span>
                        </div>
                      </td>
                      <td>
                        <span className="category-badge">{p.category}</span>
                      </td>
                      <td>
                        {p.status === "published" && (
                          <span className="status-badge status-live">Yayında</span>
                        )}
                        {p.status === "draft" && (
                          <span className="status-badge status-draft">Taslak</span>
                        )}
                        {p.status === "pending" && (
                          <span className="status-badge status-waiting">Beklemede</span>
                        )}
                      </td>
                      <td>
                        <span className="admin-post-comments">
                          💬 {p.comment_count}
                        </span>
                        <span className="admin-post-views">
                          👁 {p.view_count}
                        </span>
                      </td>
                      <td>
                        <span className="admin-post-date">
                          {p.created_at?.slice(0, 10)}
                        </span>
                      </td>
                      <td>
                        <button
                          className="admin-table-btn"
                          title="Görüntüle"
                          onClick={() => handleViewPost(p)}
                        >
                          <FiEye />
                        </button>
                        <button
                          className="admin-table-btn"
                          title="Düzenle"
                          onClick={() => {
                            setEditPostModal(p);
                            setEditPostData({ title: p.title, content: p.content || "" });
                            setEditPostError('');
                          }}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="admin-table-btn"
                          title="Sil"
                          onClick={() => setDeletePostModal(p)}
                        >
                          <FiTrash />
                        </button>
                        <button
                          className="admin-table-btn"
                          onClick={() => handleHidePost(p)}
                          title={p.is_hidden ? "Gizli (Tıkla: Göster)" : "Görünür (Tıkla: Gizle)"}
                        >
                          {Number(p.is_hidden) === 1 ? <FiEyeOff /> : <FiEye />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Gönderi sil modalı */}
              {deletePostModal && (
                <div className="admin-modal-bg">
                  <div className="admin-modal delete-modal">
                    <div className="delete-modal-title">Gönderiyi Sil</div>
                    <div className="delete-modal-message">
                      <b>{deletePostModal.title}</b> başlıklı gönderiyi silmek istiyor musun?
                    </div>
                    <div className="delete-modal-actions">
                      <button className="delete-btn" onClick={confirmDeletePost}>
                        Evet, Sil
                      </button>
                      <button className="cancel-btn" onClick={() => setDeletePostModal(null)}>
                        Vazgeç
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {/* Gönderi düzenle modalı */}
              {editPostModal && (
                <div className="admin-modal-bg">
                  <div className="admin-modal">
                    <div className="admin-modal-header">
                      <span>Gönderiyi Düzenle</span>
                      <button className="admin-modal-close" onClick={() => setEditPostModal(null)}>×</button>
                    </div>
                    <form
                      className="admin-modal-form"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!editPostData.title || !editPostData.content) {
                          setEditPostError("Başlık ve içerik zorunlu.");
                          return;
                        }
                        try {
                          const token = localStorage.getItem("token");
                          await axios.put(`/api/admin/posts/${editPostModal.id}`, editPostData, {
                            headers: { Authorization: `Bearer ${token}` }
                          });
                          const res = await axios.get("/api/admin/posts", {
                            headers: { Authorization: `Bearer ${token}` }
                          });
                          setPosts(res.data);
                          setEditPostModal(null);
                        } catch (err) {
                          setEditPostError("Gönderi güncellenemedi!");
                        }
                      }}
                    >
                      <label>Başlık</label>
                      <input
                        type="text"
                        value={editPostData.title}
                        onChange={e => setEditPostData(v => ({ ...v, title: e.target.value }))}
                      />
                      <label>İçerik</label>
                      <textarea
                        value={editPostData.content}
                        onChange={e => setEditPostData(v => ({ ...v, content: e.target.value }))}
                      />
                      {editPostError && <div className="admin-form-error">{editPostError}</div>}
                      <div className="admin-modal-actions">
                        <button type="button" className="admin-btn admin-btn-light" onClick={() => setEditPostModal(null)}>
                          İptal
                        </button>
                        <button type="submit" className="admin-btn admin-btn-main">
                          Kaydet
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
              <div className="admin-pagination">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                >
                  Önceki
                </button>
                <span>{currentPage} / {totalPages}</span>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                >
                  Sonraki
                </button>
              </div>
            </div>
          </div>
        )}
        {activeMenu === "settings" && (
          <SettingsPanel />
        )}
      </div>
    </div>
  );
}