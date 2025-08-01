import { useState, useContext, useRef } from "react";
import { SettingsContext } from "../context/SettingsContext";
import ReCAPTCHA from "react-google-recaptcha";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";
import { AuthContext } from "../context/AuthContext";
import {
  FaUser, FaLock, FaEye, FaEyeSlash, FaArrowRight, FaGoogle, FaGithub
} from "react-icons/fa";


export default function Login({ onSuccess, openRegisterModal, openForgotModal}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const { settings } = useContext(SettingsContext);
  const [captcha, setCaptcha] = useState(null);
  const recaptchaRef = useRef();
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (settings.enable_captcha && !captcha) {
      setError("Lütfen robot olmadığınızı doğrulayın.");
      return;
    }

    try {
      const response = await api.post("auth/login", {
        username,
        password,
        captcha,
      });
      const { accessToken, refreshToken, user} = response.data;
      // Burada context'in login fonksiyonunu çağırıyoruz!
      login(accessToken);
      localStorage.setItem("refreshToken", refreshToken);
      
      if (onSuccess) onSuccess();
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Giriş başarısız! Kullanıcı adı veya şifre hatalı."
      );
    }
  };

  return (
      <form className="login-form" onSubmit={handleSubmit}>

        {/* Hata Mesajı */}
        {error && (
          <div className="login-error">{error}</div>
        )}

        {/* Kullanıcı Adı alanı */}
        <div className="input-group">
          <label>Kullanıcı Adı</label>
          <div className="input-wrapper">
            <FaUser className="input-icon" />
            <input
              type="text"
              placeholder="Kullanıcı adınızı girin"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Şifre alanı */}
        <div className="input-group">
          <label>Şifre</label>
          <div className="input-wrapper">
            <FaLock className="input-icon" />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Şifrenizi girin"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <span className="input-action" onClick={() => setShowPassword(v => !v)}>
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </span>
          </div>
        </div>

        {/* Hatırla + Şifremi unuttum */}
        <div className="login-form-row">
          <label>
            <input
              type="checkbox"
              className="login-checkbox"
              checked={remember}
              onChange={() => setRemember(!remember)}
            />
            Beni hatırla
          </label>
          <a href="#" className="forgot-link" onClick={e => {
              e.preventDefault();
              if (openForgotModal) openForgotModal();
            }}>
              Şifremi unuttum?
            </a>
        </div>
        {settings.enable_captcha && (
          <div className="login-captcha">
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey="6LcQVZQrAAAAAJHAq86suhsR9V-Dj6oVDq3S0gVw"
              onChange={value => setCaptcha(value)}
            />
          </div>
        )}
        {/* Giriş Butonu */}
        <button type="submit" className="login-btn btn-hover-scale btn-press">
          Giriş Yap <FaArrowRight />
        </button>

        {/* Divider */}
        <div className="divider">
          <span className="divider-line"></span>
          <span>veya</span>
          <span className="divider-line"></span>
        </div>

        {/* Sosyal giriş butonları */}
        <button type="button" className="social-btn google btn-hover-scale btn-press">
          <img src="g-logo.png" alt="google-logo" className="social-icon google-logo"/>
          Google ile devam et
        </button>
        <button type="button" className="social-btn github btn-hover-scale btn-press">
          <FaGithub className="social-icon" />
          GitHub ile devam et
        </button>

        <div className="footer-text">
          Hesabın yok mu?{" "}
          <span
            className="footer-link"
            style={{ cursor: "pointer" }}
            onClick={openRegisterModal}
          >
            Hemen oluştur
          </span>
        </div>
        <div className="footer-text" style={{ fontSize: "0.93rem", marginTop: 3 }}>
          Giriş yaparak
          <a href="#" className="footer-link">Kullanım Şartları</a>
          ve
          <a href="#" className="footer-link">Gizlilik Politikası</a>
          'nı kabul etmiş olursunuz.
        </div>
      </form>
  );
}
