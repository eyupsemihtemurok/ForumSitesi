# 💬 Temurok Forum

Kullanıcıların gönderi ve yorum paylaşabileceği, gerçek zamanlı özel mesajlaşabileceği, bildirimler alabileceği ve profillerini özelleştirebileceği tam kapsamlı, modern bir forum platformu.

> A full-stack, modern forum platform where users can share posts and comments, send real-time direct messages, receive notifications, and customize their profiles.

---

## 🇹🇷 Türkçe

### 🚀 Özellikler

| Özellik | Açıklama |
|---|---|
| **Kullanıcı Kayıt & Giriş** | JWT access/refresh token tabanlı güvenli kimlik doğrulama, rate limiting |
| **E-posta Doğrulama & Şifre Sıfırlama** | Nodemailer ile 6 haneli kod gönderimi (10 dakika geçerli) |
| **reCAPTCHA Desteği** | Google reCAPTCHA v2 ile bot koruması (isteğe bağlı, env ile açılır) |
| **Kullanıcı Profili** | Profil fotoğrafı, biyografi, sosyal medya bağlantıları, takipçi/takip edilen sayıları |
| **Takip & Engelleme** | Kullanıcıları takip etme ve engelleme sistemi |
| **Özel Mesajlaşma (DM)** | Gelen kutusu, konuşma geçmişi; engellenmiş kullanıcıların mesajları gizlenir |
| **Gönderi & Yorum** | Zengin metin editörü (Quill), kategorili gönderiler, resim eki (max 5MB) |
| **Beğeni Sistemi** | Gönderi ve yorumlar için beğeni/beğenmeme |
| **Bildirimler** | Anlık bildirim sistemi |
| **Forum İstatistikleri** | Toplam kullanıcı/gönderi/yorum, son üye, çevrimiçi üye sayısı |
| **Çevrimiçi Kullanıcı Takibi** | 10 saniyelik heartbeat ile anlık çevrimiçi durum |
| **Hava Durumu Çubuğu** | Türkiye'nin 81 ili için anlık hava durumu |
| **Arama** | Gönderi ve kullanıcı arama |
| **Üyeler Sayfası** | Tüm kayıtlı üyelerin listelenmesi |
| **Kategori Sayfası** | Kategoriye göre filtrelenmiş gönderi görünümü |
| **Raporlama** | İçerik şikayet/rapor sistemi |
| **Admin Paneli** | Kullanıcı & içerik yönetimi, haftalık/genel istatistikler, kategori yönetimi |
| **Karanlık / Aydınlık Tema** | Tam dark/light mode desteği |
| **Çok Dil Desteği (i18n)** | i18next ile uluslararasılaştırma altyapısı |
| **XSS Koruması** | DOMPurify ile içerik temizleme |
| **Yasal Bilgi Sayfası** | Kullanım koşulları ve gizlilik politikası sayfası |

---

### 🛠️ Kullanılan Teknolojiler

**Frontend** (`forum-frontend/forum/`)
- [React 18](https://react.dev/) + [Vite 7](https://vitejs.dev/)
- [React Router DOM v7](https://reactrouter.com/)
- [Axios](https://axios-http.com/) — HTTP istekleri
- [React Icons](https://react-icons.github.io/react-icons/)
- [React Quill](https://zenoamaro.github.io/react-quill/) — Zengin metin editörü
- [DOMPurify](https://github.com/cure53/DOMPurify) — XSS koruması
- [i18next](https://www.i18next.com/) + [react-i18next](https://react.i18next.com/) — Çok dil
- [React Google reCAPTCHA](https://github.com/dozoisch/react-google-recaptcha)
- [Tailwind CSS](https://tailwindcss.com/)
- Context API (`AuthContext`, `ForumContext`, `SettingsContext`)

**Backend** (`forum-backend/`)
- [Node.js](https://nodejs.org/) + [Express.js 5](https://expressjs.com/)
- [mysql2](https://github.com/sidorares/node-mysql2) — MySQL bağlantısı
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) — JWT
- [bcrypt](https://github.com/kelektiv/node.bcrypt.js) — Şifre hashleme
- [Multer](https://github.com/expressjs/multer) — Dosya yükleme
- [Nodemailer](https://nodemailer.com/) — E-posta gönderimi
- [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) — Rate limiting
- [dotenv](https://github.com/motdotla/dotenv), [cors](https://github.com/expressjs/cors)
- [nodemon](https://nodemon.io/) — Geliştirme ortamı

**Veritabanı**
- MySQL

---

### 📁 Proje Yapısı

```
ForumSitesi/
├── forum-backend/          # Node.js/Express REST API
│   ├── index.js            # Uygulama giriş noktası, middleware ve route tanımları
│   ├── middleware/         # auth.js, adminAuth.js, authorizeRoles.js, errorHandler.js
│   ├── routes/             # auth, profile, posts, comments, likes, messages,
│   │                       # notifications, categories, stats, search, members,
│   │                       # reports, admin
│   ├── uploads/            # Yüklenen dosyalar (profile_images, posts, forum_images)
│   └── public/             # Derlenmiş React uygulaması (static serve)
│
└── forum-frontend/forum/   # React + Vite SPA
    ├── src/
    │   ├── pages/          # Home, Login, Register, Profile, AccountDetails,
    │   │                   # PostPage, NewPostPage, DmMessenger, CategoryPage,
    │   │                   # SearchPage, MembersPage, AdminPage, LegalPage, ForgotPassword
    │   ├── components/     # Header, Footer, Sidebar, ForumStats, OnlineUsers,
    │   │                   # CommentBox, CommentList, WeatherBar, UserPreviewModal,
    │   │                   # PostDetails, ReportModal, vb.
    │   ├── context/        # AuthContext, ForumContext, SettingsContext
    │   └── utils/          # api.js (Axios instance), jwtDecode.js
    └── public/
```

---

### ⚙️ Kurulum ve Çalıştırma

#### Gereksinimler
- Node.js >= 18
- MySQL

#### 1. Repoyu Klonlayın
```bash
git clone https://github.com/eyupsemihtemurok/ForumSitesi.git
cd ForumSitesi
```

#### 2. Backend Kurulumu
```bash
cd forum-backend
npm install
```

`forum-backend/` dizinine `.env` dosyası oluşturun:
```env
PORT=5000

# Veritabanı
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_db_password
DB_NAME=forum_db

# JWT
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret

# E-posta (şifre sıfırlama için)
EMAIL_HOST=smtp.example.com
EMAIL_PORT=465
EMAIL_USER=your@email.com
EMAIL_PASS=your_email_password

# reCAPTCHA (isteğe bağlı)
ENABLE_CAPTCHA=false
RECAPTCHA_SECRET=your_recaptcha_secret
```

Backend'i başlatın:
```bash
npm run dev      # nodemon ile geliştirme modu
# veya
node index.js    # üretim modu
```

#### 3. Frontend Kurulumu
```bash
cd forum-frontend/forum
npm install
npm run dev      # http://localhost:5173 adresinde çalışır
```

#### 4. Üretim Derlemesi (Frontend → Backend)
```bash
cd forum-frontend/forum
npm run build-and-move   # Derler ve forum-backend/public/ klasörüne kopyalar
```
Sonrasında yalnızca backend (`node index.js`) çalıştırılarak uygulamaya `http://localhost:5000` üzerinden erişilebilir.

---

### 🔌 API Endpoint'leri

| Prefix | Açıklama |
|---|---|
| `POST /api/auth/register` | Kullanıcı kaydı |
| `POST /api/auth/login` | Giriş (access + refresh token döner) |
| `POST /api/auth/logout` | Çıkış (refresh token siler) |
| `POST /api/auth/refresh` | Yeni access token alımı |
| `POST /api/auth/forgot-password` | Şifre sıfırlama kodu gönderir |
| `POST /api/auth/reset-password` | Yeni şifre belirleme |
| `GET  /api/auth/settings/public` | Genel sistem ayarları |
| `/api/profile` | Profil okuma/güncelleme, takip, engelleme, çevrimiçi |
| `/api/posts` | Gönderi CRUD, resim yükleme |
| `/api/comments` | Yorum CRUD |
| `/api/likes` | Beğeni ekleme/kaldırma |
| `/api/messages` | DM gelen kutusu ve mesajlaşma |
| `/api/notifications` | Bildirimler |
| `/api/categories` | Kategori listesi |
| `GET /api/stats` | Forum istatistikleri |
| `/api/search` | Arama |
| `/api/members` | Üye listesi |
| `/api/reports` | İçerik raporlama |
| `/api/admin` | Admin yönetim paneli (yetkili kullanıcılar) |
| `GET /uploads/*` | Statik dosya sunumu (yüklenen görseller) |

---

### 🔒 Güvenlik

- JWT access token (1 gün) + refresh token (7 gün) ile kimlik doğrulama
- Kayıt ve giriş için rate limiting (5 dakikada maks. 5–10 istek)
- Şifreler bcrypt ile hashlenir
- isteğe bağlı Google reCAPTCHA v2 koruması
- DOMPurify ile XSS önleme
- Rol tabanlı yetkilendirme (user / admin)

---

---

## 🇬🇧 English

### 🚀 Features

| Feature | Description |
|---|---|
| **User Registration & Login** | Secure JWT access/refresh token authentication with rate limiting |
| **Email Verification & Password Reset** | 6-digit code sent via Nodemailer (valid for 10 minutes) |
| **reCAPTCHA Support** | Google reCAPTCHA v2 bot protection (optional, toggled via env) |
| **User Profiles** | Profile photo, bio, social media links, follower/following counts |
| **Follow & Block** | Follow and block other users |
| **Direct Messaging (DM)** | Inbox and conversation history; blocked users' messages are hidden |
| **Posts & Comments** | Rich text editor (Quill), categorized posts, image attachments (max 5MB) |
| **Like System** | Like/unlike posts and comments |
| **Notifications** | Real-time notification system |
| **Forum Statistics** | Total users/posts/comments, last registered member, online user count |
| **Online User Tracking** | Real-time online status via 10-second heartbeat |
| **Weather Bar** | Live weather for all 81 provinces of Turkey |
| **Search** | Search posts and users |
| **Members Page** | Full list of registered members |
| **Category Page** | Posts filtered by category |
| **Reporting** | Content report/complaint system |
| **Admin Panel** | User & content management, weekly/overall statistics, category management |
| **Dark / Light Theme** | Full dark and light mode support |
| **i18n Support** | Internationalization via i18next |
| **XSS Protection** | Content sanitization with DOMPurify |
| **Legal / Info Page** | Terms of use and privacy policy page |

---

### 🛠️ Tech Stack

**Frontend** (`forum-frontend/forum/`)
- [React 18](https://react.dev/) + [Vite 7](https://vitejs.dev/)
- [React Router DOM v7](https://reactrouter.com/)
- [Axios](https://axios-http.com/) — HTTP requests
- [React Icons](https://react-icons.github.io/react-icons/)
- [React Quill](https://zenoamaro.github.io/react-quill/) — Rich text editor
- [DOMPurify](https://github.com/cure53/DOMPurify) — XSS protection
- [i18next](https://www.i18next.com/) + [react-i18next](https://react.i18next.com/)
- [React Google reCAPTCHA](https://github.com/dozoisch/react-google-recaptcha)
- [Tailwind CSS](https://tailwindcss.com/)
- Context API (`AuthContext`, `ForumContext`, `SettingsContext`)

**Backend** (`forum-backend/`)
- [Node.js](https://nodejs.org/) + [Express.js 5](https://expressjs.com/)
- [mysql2](https://github.com/sidorares/node-mysql2) — MySQL connection
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) — JWT
- [bcrypt](https://github.com/kelektiv/node.bcrypt.js) — Password hashing
- [Multer](https://github.com/expressjs/multer) — File uploads
- [Nodemailer](https://nodemailer.com/) — Email delivery
- [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) — Rate limiting
- [dotenv](https://github.com/motdotla/dotenv), [cors](https://github.com/expressjs/cors)
- [nodemon](https://nodemon.io/) — Development auto-reload

**Database**
- MySQL

---

### 📁 Project Structure

```
ForumSitesi/
├── forum-backend/          # Node.js/Express REST API
│   ├── index.js            # App entry point, middleware & route definitions
│   ├── middleware/         # auth.js, adminAuth.js, authorizeRoles.js, errorHandler.js
│   ├── routes/             # auth, profile, posts, comments, likes, messages,
│   │                       # notifications, categories, stats, search, members,
│   │                       # reports, admin
│   ├── uploads/            # Uploaded files (profile_images, posts, forum_images)
│   └── public/             # Compiled React app (served as static files)
│
└── forum-frontend/forum/   # React + Vite SPA
    ├── src/
    │   ├── pages/          # Home, Login, Register, Profile, AccountDetails,
    │   │                   # PostPage, NewPostPage, DmMessenger, CategoryPage,
    │   │                   # SearchPage, MembersPage, AdminPage, LegalPage, ForgotPassword
    │   ├── components/     # Header, Footer, Sidebar, ForumStats, OnlineUsers,
    │   │                   # CommentBox, CommentList, WeatherBar, UserPreviewModal,
    │   │                   # PostDetails, ReportModal, etc.
    │   ├── context/        # AuthContext, ForumContext, SettingsContext
    │   └── utils/          # api.js (Axios instance), jwtDecode.js
    └── public/
```

---

### ⚙️ Setup & Running

#### Prerequisites
- Node.js >= 18
- MySQL

#### 1. Clone the Repository
```bash
git clone https://github.com/eyupsemihtemurok/ForumSitesi.git
cd ForumSitesi
```

#### 2. Backend Setup
```bash
cd forum-backend
npm install
```

Create a `.env` file inside `forum-backend/`:
```env
PORT=5000

# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_db_password
DB_NAME=forum_db

# JWT
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret

# Email (for password reset)
EMAIL_HOST=smtp.example.com
EMAIL_PORT=465
EMAIL_USER=your@email.com
EMAIL_PASS=your_email_password

# reCAPTCHA (optional)
ENABLE_CAPTCHA=false
RECAPTCHA_SECRET=your_recaptcha_secret
```

Start the backend:
```bash
npm run dev      # development mode with nodemon
# or
node index.js    # production mode
```

#### 3. Frontend Setup
```bash
cd forum-frontend/forum
npm install
npm run dev      # runs at http://localhost:5173
```

#### 4. Production Build (Frontend → Backend)
```bash
cd forum-frontend/forum
npm run build-and-move   # builds and copies output to forum-backend/public/
```
Then start only the backend (`node index.js`) and access the app at `http://localhost:5000`.

---

### 🔌 API Endpoints

| Prefix | Description |
|---|---|
| `POST /api/auth/register` | User registration |
| `POST /api/auth/login` | Login (returns access + refresh token) |
| `POST /api/auth/logout` | Logout (clears refresh token) |
| `POST /api/auth/refresh` | Obtain a new access token |
| `POST /api/auth/forgot-password` | Send password reset code via email |
| `POST /api/auth/reset-password` | Set new password with code |
| `GET  /api/auth/settings/public` | Read public system settings |
| `/api/profile` | Read/update profile, follow, block, online heartbeat |
| `/api/posts` | Post CRUD, image upload |
| `/api/comments` | Comment CRUD |
| `/api/likes` | Add/remove likes |
| `/api/messages` | DM inbox and messaging |
| `/api/notifications` | Notifications |
| `/api/categories` | Category list |
| `GET /api/stats` | Forum statistics |
| `/api/search` | Search |
| `/api/members` | Member list |
| `/api/reports` | Content reporting |
| `/api/admin` | Admin management panel (authorized users only) |
| `GET /uploads/*` | Static file serving for uploaded images |

---

### 🔒 Security

- JWT access token (1 day) + refresh token (7 days) for authentication
- Rate limiting on registration and login routes (max 5–10 requests per 5 minutes)
- Passwords hashed with bcrypt
- Optional Google reCAPTCHA v2 protection
- XSS prevention with DOMPurify
- Role-based authorization (user / admin)
