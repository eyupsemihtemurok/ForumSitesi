import { useState, useRef, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { SettingsContext } from "../context/SettingsContext";
import api from "../utils/api";
import ReCAPTCHA from "react-google-recaptcha";
import {
  FaUser, FaEnvelope, FaLock, FaEye, FaEyeSlash, FaArrowRight
} from "react-icons/fa";

export default function Register({ onSuccess, openLoginModal }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const [registeredEmail, setRegisteredEmail] = useState("");
  const { settings, fetchSettings } = useContext(SettingsContext);
  const recaptchaRef = useRef();
  const [captcha, setCaptcha] = useState(null);
  if (!settings.register_enabled) {
    return <div className="input-group"><label> Kayıtlar şu anda kapalıdır.</label></div>;
  }

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== password2) {
      setError("Şifreler uyuşmuyor!");
      return;
    }

    // Captcha kontrolü
    if (settings.enable_captcha && !captcha) {
      setError("Lütfen robot olmadığınızı doğrulayın.");
      return;
    }

    try {
      await api.post("auth/register", {
        username,
        email,
        password,
        captcha
      });

      setSuccess("Kayıt başarılı! Giriş yapabilirsiniz.");

      setTimeout(() => {
        if (onSuccess) onSuccess();
        else if (openLoginModal) openLoginModal();
      }, 500);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Kayıt başarısız! Lütfen bilgilerinizi kontrol edin."
      );
    }
  };

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      {error && <div className="login-error">{error}</div>}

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
      <div className="input-group">
        <label>Email</label>
        <div className="input-wrapper">
          <FaEnvelope className="input-icon" />
          <input
            type="email"
            placeholder="E-posta adresiniz"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </div>
      </div>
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
            minLength={6}
          />
          <span className="input-action" onClick={() => setShowPassword(v => !v)}>
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </span>
        </div>
      </div>
      <div className="input-group">
        <label>Şifre Tekrar</label>
        <div className="input-wrapper">
          <FaLock className="input-icon" />
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Şifrenizi tekrar girin"
            value={password2}
            onChange={e => setPassword2(e.target.value)}
            required
            minLength={6}
          />
        </div>
      </div>
      {settings.enable_captcha && (
        <div className="register-captcha">
          <ReCAPTCHA
            ref={recaptchaRef}
            sitekey="6LcQVZQrAAAAAJHAq86suhsR9V-Dj6oVDq3S0gVw"
            onChange={value => setCaptcha(value)}
          />
        </div>
      )}
      <button type="submit" className="login-btn btn-hover-scale btn-press">
        Kaydol <FaArrowRight />
      </button>
      <div className="footer-text">
        Zaten hesabın var mı? <span className="footer-link" style={{cursor:'pointer'}} onClick={openLoginModal}>Giriş yap</span>
      </div>
      {settings.email_verify && (
        <div className="register-info">
          Kayıt sonrası e-posta adresinizi doğrulamanız gerekecek.
        </div>
      )}
    </form>
  );
}
