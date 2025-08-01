import React, { useState, useEffect } from "react";

export default function ReportModal({ open, onClose, onSubmit, reasons, loading, error, darkMode }) {
  const [reasonId, setReasonId] = useState("");
  const [detail, setDetail] = useState("");

  useEffect(() => {
    if (open) {
      setReasonId("");
      setDetail("");
    }
  }, [open]);

  if (!open) return null;

  // Light ve dark için farklı class veriyoruz
  const modalClass = darkMode ? "report-modal report-modal-dark" : "report-modal report-modal-light";

  return (
    <div className="report-modal-backdrop">
      <div className={modalClass}>
        <div className="report-modal-titlebar">
          <h3>İçeriği rapor et</h3>
          <button className="report-modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="report-modal-fields">
          <label className="report-modal-label">
            Rapor nedeni
            <select
              value={reasonId}
              onChange={e => setReasonId(e.target.value)}
              required
              className="report-modal-select"
            >
              <option value="">Neden seçiniz...</option>
              {reasons.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </label>
          <label className="report-modal-label">
            Açıklama (isteğe bağlı)
            <textarea
              value={detail}
              onChange={e => setDetail(e.target.value)}
              className="report-modal-textarea"
              placeholder="Kısaca açıklayabilirsin..."
              rows={3}
            />
          </label>
          {error && <div className="report-modal-error">{error}</div>}
        </div>
        <div className="report-modal-actions">
          <button className="cancel-btn" onClick={onClose} disabled={loading}>İptal</button>
          <button
            className="report-btn"
            onClick={() => onSubmit(reasonId, detail)}
            disabled={!reasonId || loading}
          >
            Gönder
          </button>
        </div>
      </div>
    </div>
  );
}
