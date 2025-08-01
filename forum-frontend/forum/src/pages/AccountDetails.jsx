import React, { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../utils/api";
import { AuthContext } from "../context/AuthContext";
import { FaCamera, FaEye, FaEyeSlash } from "react-icons/fa";

// Sidebar sekmeleri:
const SIDEBAR_TABS = [
  { key: "profile", label: "Profil", icon: "👤" },
  { key: "security", label: "Güvenlik", icon: "🔒" },
  // { key: "preferences", label: "Tercihler", icon: "⚙️" },
  { key: "notifications", label: "Bildirimler", icon: "🔔" },
];

export default function AccountDetails() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  // Tab
  const [activeTab, setActiveTab] = useState("profile");

  // Profile states
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    username: "",
    email: "",
    bio: "",
    twitter: "",
    github: "",
    instagram: "",
    discord: "",
    profile_image: "",
    cover_image: "",
    birthdate: "",
    showBirthDay: true,
    showBirthYear: true,
    location: "",
    website: "",
    fullname: "",
    categories: "",
    about: "",
    newsAndUpdates: false,
    currentPassword: ""
  });
  const [coverFile, setCoverFile] = useState(null);
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState("success");
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");

  // Security states
  const [secCurrent, setSecCurrent] = useState("");
  const [secNew, setSecNew] = useState("");
  const [secNew2, setSecNew2] = useState("");
  const [secShow1, setSecShow1] = useState(false);
  const [secShow2, setSecShow2] = useState(false);
  const [secShow3, setSecShow3] = useState(false);
  const [secMsg, setSecMsg] = useState("");
  const [secType, setSecType] = useState("success");

  // Notifications states
  const [emailUpdates, setEmailUpdates] = useState(false);
  const [marketingEmails, setMarketingEmails] = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [browserPush, setBrowserPush] = useState(false);
  const [mobilePush, setMobilePush] = useState(false);
  const [notifMsg, setNotifMsg] = useState("");

  // BirthDate
  function toDateInputValue(dateStr) {
    if (!dateStr) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const d = new Date(dateStr);
    const pad = n => n < 10 ? '0' + n : n;
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  // Profile: Kullanıcı bilgisini çek
  useEffect(() => {
    setLoading(true);
    api.get(`/profile/${username}`)
      .then(res => {
        setForm(form => ({
          ...form,
          username: res.data.username || "",
          email: res.data.email || "",
          bio: res.data.bio || "",
          twitter: res.data.socials?.twitter || "",
          github: res.data.socials?.github || "",
          instagram: res.data.socials?.instagram || "",
          discord: res.data.socials?.discord || "",
          // yeni alanlar:
          fullname: res.data.fullname || "",
          location: res.data.location || "",
          about: res.data.about || "",
          categories: res.data.categories || "",
          birthdate: toDateInputValue(res.data.birthdate),
          showBirthDay: res.data.showBirthDay ?? true,
          showBirthYear: res.data.showBirthYear ?? true,
          cover_image: res.data.cover_image || "",
          newsAndUpdates: res.data.newsAndUpdates ?? false,
        }));
        setEmailUpdates(!!res.data.email_updates);
        setMarketingEmails(!!res.data.marketing_emails);
        setWeeklyDigest(!!res.data.weekly_digest);
        setBrowserPush(!!res.data.browser_push);
        setMobilePush(!!res.data.mobile_push);
        setPreview(res.data.avatar ? `/${res.data.avatar}` : "/default-avatar.png");
        setLoading(false);
      })
      .catch(() => {
        setMsg("Kullanıcı bulunamadı!");
        setMsgType("error");
        setLoading(false);
      });
    return () => setImageFile(null);
  }, [username]);

  // Profile: Fotoğraf değiştirme
  function handleImageChange(e) {
    const file = e.target.files[0];
    setImageFile(file);
    if (file) setPreview(URL.createObjectURL(file));
  }
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // Profile: Submit
  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const response = await api.put(`/profile/${username}`, {
        username: form.username,
        email: form.email,
        bio: form.bio,
        twitter: form.twitter,
        github: form.github,
        instagram: form.instagram,
        discord: form.discord,
        profile_image: form.profile_image,
        cover_image: form.cover_image, // opsiyonel, dosya upload ayrıysa bu yok
        fullname: form.fullname,
        location: form.location,
        about: form.about,
        categories: form.categories,
        birthdate: form.birthdate,
        showBirthDay: form.showBirthDay,
        showBirthYear: form.showBirthYear,
        newsAndUpdates: form.newsAndUpdates,
        email_updates: emailUpdates,
        marketing_emails: marketingEmails,
        weekly_digest: weeklyDigest,
        browser_push: browserPush,
        mobile_push: mobilePush,
        currentPassword: form.currentPassword
      });

      // Profil resmi upload
      if (imageFile) {
        const data = new FormData();
        data.append("profile_image", imageFile);
        await api.post(`/profile/${username}/upload-avatar`, data, {
          headers: { "Content-Type": "multipart/form-data" }
        });
      }
      if (response.data.accessToken && response.data.user) {
        login(response.data.accessToken, response.data.user);
        localStorage.setItem("token", response.data.accessToken);
        // Username değişirse route güncelle
        if (response.data.user.username !== username) {
          navigate(`/profile/${response.data.user.username}/edit`, { replace: false });
        }
      }
      setMsg("Profil başarıyla güncellendi!");
      setMsgType("Ayarlar kaydedildi!");
      setTimeout(() => setMsg(""), 2300);
    } catch (err) {
      setMsg("Bir hata oluştu! " + (err.response?.data?.message || ""));
      setMsgType("error");
    }
  }

  // Security: Submit
  async function handleSecSubmit(e) {
    e.preventDefault();
    setSecMsg("");
    if (secNew !== secNew2) {
      setSecMsg("Yeni şifreler eşleşmiyor!");
      setSecType("error");
      return;
    }
    try {
      await api.put("/profile/change-password", {
        currentPassword: secCurrent,
        newPassword: secNew
      });
      setSecMsg("Şifreniz başarıyla güncellendi!");
      setSecType("success");
      setSecCurrent(""); setSecNew(""); setSecNew2("");
    } catch (err) {
      setSecMsg(err.response?.data?.message || "Bir hata oluştu.");
      setSecType("error");
    }
  }

  // Notifications: Submit
  function handleNotifSave(e) {
    e.preventDefault();
    setNotifMsg("Ayarlar kaydedildi!");
    setTimeout(() => setNotifMsg(""), 1700);
    // Buraya API ile kaydetme kodu eklenebilir
  }

  // Render edilen içerik (aktif sekmeye göre)
  function renderTabContent() {
    if (activeTab === "profile") {
      return (
        <form className="account-form" onSubmit={handleSubmit}>
          {/* ÜST: Profil Fotoğrafı ve Başlık */}
          <div className="profile-form-header">
            <div className="profile-photo-box">
              <img src={preview} alt="profil" className="profile-photo" />
              <label className="photo-upload-btn">
                <FaCamera />
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleImageChange}
                />
              </label>
            </div>
            <div>
              <h1 className="profile-main-title">Profil Bilgileri</h1>
              <div className="profile-main-desc">
                Kişisel bilgilerinizi ve profil resminizi güncelleyin
              </div>
            </div>
          </div>
          {/* ALT: İKİ SÜTUN FORM */}
          <div className="profile-form-grid">
            {/* Sütun 1 */}
            <div className="profile-col">
              
              <div className="account-form-row">
                <label>Kullanıcı Adı</label>
                <input
                  name="username"
                  type="text"
                  value={form.username}
                  onChange={handleChange}
                  autoComplete="off"
                />
              </div>
              <div className="account-form-row">
                <label>E-posta</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="off"
                />
              </div>
              <div className="account-form-row">
                <label>İsim <span style={{ color: "red" }}>*</span></label>
                <input
                  name="fullname"
                  value={form.fullname}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="account-form-row">
                <label>Twitter</label>
                <input
                  name="twitter"
                  value={form.twitter}
                  onChange={handleChange}
                  placeholder="Twitter kullanıcı adınız"
                />
              </div>
              <div className="account-form-row">
                <label>GitHub</label>
                <input
                  name="github"
                  value={form.github}
                  onChange={handleChange}
                  placeholder="GitHub kullanıcı adınız"
                />
              </div>
            </div>
            {/* Sütun 2 */}
            <div className="profile-col">
              <div className="account-form-row">
                <label>Instagram</label>
                <input
                  name="instagram"
                  value={form.instagram}
                  onChange={handleChange}
                  placeholder="Instagram kullanıcı adınız"
                />
              </div>
              <div className="account-form-row">
                <label>Discord</label>
                <input
                  name="discord"
                  value={form.discord}
                  onChange={handleChange}
                  placeholder="Discord kullanıcı adınız"
                />
              </div>
              <div className="account-form-row">
                <label>Konum</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                />
              </div>
              <div className="account-form-row">
                <label>Doğum Tarihi</label>
                <input
                  name="birthdate"
                  type="date"
                  value={form.birthdate}
                  onChange={handleChange}
                />
                <div style={{ fontSize: 12, color: "#888", marginTop: 3 }}>
                  Doğum günün bir kez girildiği zaman, bir daha değiştirilemez.
                </div>
                <label style={{ marginTop: 4 }}>
                  <input
                    type="checkbox"
                    checked={form.showBirthDay}
                    onChange={e =>
                      setForm({ ...form, showBirthDay: e.target.checked })
                    }
                  />{" "}
                  Ay ve günü göster
                </label>
                <label style={{ marginLeft: 12 }}>
                  <input
                    type="checkbox"
                    checked={form.showBirthYear}
                    onChange={e =>
                      setForm({ ...form, showBirthYear: e.target.checked })
                    }
                  />{" "}
                  Yılı göster
                </label>
              </div>
            </div>
            
            {/* Full width alanlar */}
            {/* 
            <div className="profile-row-full">
              <div className="account-form-row">
                <label>Kapak Fotoğrafı</label>
                <input
                  type="file"
                  className="cover-image"
                  accept="image/*"
                  onChange={e => setCoverFile(e.target.files[0])}
                />
              </div>
            </div>
            */}
            <div className="profile-row-full">
              <div className="account-form-row">
                <label>İlgilendiği Kategoriler</label>
                <input
                  name="categories"
                  value={form.categories}
                  onChange={handleChange}
                  placeholder="En çok ilgilendiğin forum kategorisi"
                />
              </div>
            </div>
            <div className="profile-row-full">
              <div className="account-form-row">
                <label>Biyografi</label>
                <textarea
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Kendiniz hakkında kısa bir bilgi..."
                />
              </div>
            </div>
            <div className="profile-row-full">
              <div className="account-form-row">
                <label>Mevcut Şifreniz (değişiklik için zorunlu)</label>
                <input
                  name="currentPassword"
                  type="password"
                  value={form.currentPassword || ""}
                  onChange={handleChange}
                  autoComplete="current-password"
                  placeholder="Şifrenizi giriniz"
                  required
                />
              </div>
            </div>
            <div className="profile-row-full">
              {msg && (
                <div className={msgType === "error" ? "form-error" : "form-success"}>
                  {msg}
                </div>
              )}
              <button type="submit" className="account-save-btn btn-hover-scale btn-press">
                Kaydet
              </button>
            </div>
          </div>
        </form>
      );
    }

    // --- Security, Notifications, Preferences bölümlerini eski haliyle bırakıyoruz ---
    if (activeTab === "security") {
      return (
        <form className="account-form" onSubmit={handleSecSubmit}>
          <div className="account-main-title"><h1>Güvenlik Ayarları</h1></div>
          <div className="account-desc">Şifrenizi ve güvenlik tercihlerinizi yönetin</div>

          <div className="account-form-row">
            <label>Mevcut Şifre</label>
            <div className="password-input-wrapper">
              <input
                type={secShow1 ? "text" : "password"}
                value={secCurrent}
                onChange={e => setSecCurrent(e.target.value)}
                required
                placeholder="Mevcut şifrenizi girin"
              />
              <span
                className="input-eye"
                onClick={() => setSecShow1(v => !v)}
              >
                {secShow1 ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
          </div>

          <div className="account-form-row">
            <label>Yeni Şifre</label>
            <div className="password-input-wrapper">
              <input
                type={secShow2 ? "text" : "password"}
                value={secNew}
                onChange={e => setSecNew(e.target.value)}
                required
                placeholder="Yeni şifrenizi girin"
              />
              <span
                className="input-eye"
                onClick={() => setSecShow2(v => !v)}
              >
                {secShow2 ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
          </div>

          <div className="account-form-row">
            <label>Yeni Şifre (Tekrar)</label>
            <div className="password-input-wrapper">
              <input
                type={secShow3 ? "text" : "password"}
                value={secNew2}
                onChange={e => setSecNew2(e.target.value)}
                required
                placeholder="Yeni şifrenizi tekrar girin"
              />
              <span
                className="input-eye"
                onClick={() => setSecShow3(v => !v)}
              >
                {secShow3 ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
          </div>

          <div className="password-rules-box">
            <div className="password-rules-title">Şifre Gereksinimleri</div>
            <ul className="password-rules-list">
              <li>En az 8 karakter uzunluğunda olmalı</li>
              <li>Büyük ve küçük harf içermeli</li>
              <li>En az bir rakam içermeli</li>
              <li>En az bir özel karakter içermeli</li>
            </ul>
          </div>
          {secMsg && (
            <div className={secType === "error" ? "form-error" : "form-success"}>{secMsg}</div>
          )}
          <button
            type="submit"
            className="account-save-btn update-password-btn btn-hover-scale btn-press"
          >
            <span role="img" aria-label="lock">🗝️</span> Şifreyi Güncelle
          </button>
        </form>
      );
    }

    if (activeTab === "notifications") {
      return (
        <form className="account-form" onSubmit={handleNotifSave} style={{ maxWidth: 600 }}>
          <div className="account-main-title">Bildirim Ayarları</div>
          <div className="account-desc">Bildirimleri nasıl almak istediğinizi yönetin</div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontWeight: 600, fontSize: "1.1rem", marginBottom: 6 }}>E-posta Bildirimleri</div>
            <div className="notif-setting-row">
              <span>Hesap Güncellemeleri</span>
              <label className="switch">
                <input type="checkbox" checked={emailUpdates} onChange={() => setEmailUpdates(v => !v)} />
                <span className="slider round"></span>
              </label>
            </div>
            <div className="notif-setting-row">
              <span>Pazarlama E-postaları</span>
              <label className="switch">
                <input type="checkbox" checked={marketingEmails} onChange={() => setMarketingEmails(v => !v)} />
                <span className="slider round"></span>
              </label>
            </div>
            <div className="notif-setting-row">
              <span>Haftalık Özet</span>
              <label className="switch">
                <input type="checkbox" checked={weeklyDigest} onChange={() => setWeeklyDigest(v => !v)} />
                <span className="slider round"></span>
              </label>
            </div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontWeight: 600, fontSize: "1.1rem", marginBottom: 6 }}>Anlık Bildirimler</div>
            <div className="notif-setting-row">
              <span>Tarayıcı Bildirimleri</span>
              <label className="switch">
                <input type="checkbox" checked={browserPush} onChange={() => setBrowserPush(v => !v)} />
                <span className="slider round"></span>
              </label>
            </div>
            <div className="notif-setting-row">
              <span>Mobil Bildirimler</span>
              <label className="switch">
                <input type="checkbox" checked={mobilePush} onChange={() => setMobilePush(v => !v)} />
                <span className="slider round"></span>
              </label>
            </div>
          </div>
          {notifMsg && (<div className="form-success">{notifMsg}</div>)}
          <button type="submit" className="account-save-btn btn-hover-scale btn-press" style={{ width: 180, marginTop: 15 }}>
            <span role="img" aria-label="bell">🔔</span> Ayarları Kaydet
          </button>
        </form>
      );
    }

    if (activeTab === "preferences") {
      return (
        <div style={{ color: "#888", textAlign: "center" }}>Preferences ayarları buraya gelecek.</div>
      );
    }

    return null;
  }

  if (loading) {
    return (
      <div className="account-page-outer">
        <div className="account-loading">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="account-page-outer">
      <div className="account-header">
        <h2>Hesap Detayları</h2>
        <div className="account-desc">Hesap ayarlarınızı ve tercihlerinizi yönetin</div>
      </div>
      <div className="account-content">
        <aside className="account-sidebar">
          {SIDEBAR_TABS.map(tab => (
            <div
              key={tab.key}
              className={`sidebar-item${activeTab === tab.key ? " active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <span>{tab.icon}</span> {tab.label}
            </div>
          ))}
        </aside>
        <section className="account-main">
          {renderTabContent()}
        </section>
      </div>
    </div>
  );
}
