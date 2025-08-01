import { useState, useContext, useRef } from "react";
import { AuthContext } from "../context/AuthContext";

export default function CommentBox({ postId, onCommentAdded }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const { user } = useContext(AuthContext);
  const fileInputRef = useRef();

  // Dosya seçildiğinde:
  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) {
      if (!["image/png", "image/jpeg", "image/jpg"].includes(f.type)) {
        alert("Sadece PNG veya JPG dosya seçebilirsin!");
        return;
      }
      setFile(f);
      setPreview(URL.createObjectURL(f));
    }
  };

  // Dosya butonuna tıklandığında inputu aç:
  const handleFileBtnClick = () => {
    fileInputRef.current.click();
  };

  // Dosya önizlemesini kaldır
  const handleRemoveFile = () => {
    setFile(null);
    setPreview(null);
    fileInputRef.current.value = "";
  };

  // Yorum gönder
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;
    setLoading(true);
    try {
      let res, data;
      if (!file) {
        // Dosyasız gönder
        res = await fetch(`/api/comments`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user?.accessToken}`,
          },
          body: JSON.stringify({ post_id: postId, comment: text }),
        });
      } else {
        // Dosyalı gönder
        const formData = new FormData();
        formData.append("post_id", postId);
        formData.append("comment", text);
        formData.append("file", file);
        res = await fetch(`/api/comments`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${user?.accessToken}`,
            // FormData kullandığında Content-Type belirtme!
          },
          body: formData,
        });
      }
      data = await res.json();
      if (res.ok) {
        onCommentAdded(data);
        setText("");
        setFile(null);
        setPreview(null);
        fileInputRef.current.value = "";
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="comment-box-row" onSubmit={handleSubmit}>
      <div className="comment-user-col">
        <img
          src={user?.profile_image ? `/${user.profile_image}` : "/default-avatar.png"}
          alt="avatar"
          className="profile-avatar"
        />
        <div className="comment-user-nick">{user?.username || "Kullanıcı"}</div>
      </div>
      <div className="comment-input-col">
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Yorum yaz..."
          className="comment-textarea"
        />

        {/* Seçili dosya önizlemesi */}
        {preview && (
          <div className="comment-image-preview-row">
            <div className="comment-image-preview">
              <img src={preview} alt="Eklenen dosya" />
              <button
                type="button"
                className="remove-preview-btn"
                onClick={handleRemoveFile}
              >
                Kaldır
              </button>
            </div>
          </div>
        )}

        <div className="comment-box-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="file-btn"
            tabIndex={-1}
            title="Dosya ekle"
            onClick={handleFileBtnClick}
            disabled={!!file}
          >
            📎 Dosya ekle
          </button>
          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? "Gönderiliyor..." : (
              <>
                <span style={{ marginRight: 4, fontSize: 18 }}>↩️</span>
                Gönder
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
