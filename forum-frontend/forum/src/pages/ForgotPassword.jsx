import { useState } from "react";
import api from "../utils/api";

export default function ForgotPassword({ onClose }) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState(1);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const handleSendCode = async e => {
    e.preventDefault();
    setMsg("");
    try {
      await api.post("auth/forgot-password", { email });
      setStep(2);
      setMsg("Kod e-posta adresinize gönderildi.");
    } catch (err) {
      setMsg(err.response?.data?.message || err.message || "Kod gönderilemedi.");
    }
  };

  const handleReset = async e => {
    e.preventDefault();
    setMsg("");
    try {
      await api.post("auth/reset-password", { email, code, password });
      setMsg("Şifre değiştirildi! Giriş yapabilirsiniz.");
      setStep(3);
    } catch (err) {
      setMsg("Kod yanlış veya süresi dolmuş.");
    }
  };

  return (
    <div>
      <button className="modal-close-btn" onClick={onClose} aria-label="Kapat" type="button">&times;</button>
      {step === 1 && (
        <form className="forgot-form" onSubmit={handleSendCode}>
          <h2>Şifremi Unuttum</h2>
          <input type="email" placeholder="E-posta adresi" value={email}
            onChange={e => setEmail(e.target.value)} required />
          <button type="submit" className="login-btn">Kodu Gönder</button>
          <p>{msg}</p>
        </form>
      )}
      {step === 2 && (
        <form className="forgot-form" onSubmit={handleReset}>
        <h2 className="login-title">Kod ve Yeni Şifre</h2>
        <input
            type="text"
            placeholder="Kod"
            value={code}
            onChange={e => setCode(e.target.value)}
            required
        />
        <input
            type="password"
            placeholder="Yeni şifre"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
        />
        <button type="submit" className="login-btn">Şifreyi Değiştir</button>
        {msg && <div className="form-message error">{msg}</div>}
        </form>
      )}
        {step === 3 && (
        <div className="forgot-success">
            <b>Şifreniz başarıyla değiştirildi!</b>
            <button className="login-btn" onClick={onClose}>Kapat</button>
        </div>
        )}
    </div>
  );
}
