import { useParams } from "react-router-dom";
import { useEffect, useState, useContext, useRef } from "react";
import Sidebar from "../components/Sidebar";
import SimilarTopics from "../components/SimilarTopics";
import CommentBox from "../components/CommentBox";
import Breadcrumb from "../components/Breadcrumb";
import { AuthContext } from "../context/AuthContext";
import ReportModal from "../components/ReportModal";
import DOMPurify from "dompurify";
import axios from "axios";
import UserPreviewModal from "../components/UserPreviewModal";

// Kullanıcı Kartı
function UserCard({ user, onUserMouseEnter, onUserMouseLeave, onUserClick }) {
  const joinDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString("tr-TR", { year: "numeric", month: "long", day: "numeric" })
    : "";
  return (
    <div
      className="user-card"
      onMouseEnter={onUserMouseEnter}
      onMouseLeave={onUserMouseLeave}
      onClick={onUserClick}
      style={{ cursor: "pointer" }}
    >
      <img
        src={user?.avatar || user?.profile_image ? `/${user.avatar || user.profile_image}` : "/default-avatar.png"}
        alt="avatar"
        className="profile-avatar"
      />
      <div className="user-nick">{user.username || user.author}</div>
      <div className="user-info">
        <div className="user-info-item">Katılım: {joinDate}</div>
        <div className="user-info-item">Mesajlar: {user.message_count || 0}</div>
      </div>
    </div>
  );
}

export default function PostPage() {
  const { postId } = useParams();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [similarTopics, setSimilarTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user: authUser } = useContext(AuthContext);

  // Edit states
  const [editingPost, setEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState("");

  // ---- Rapor Modal State ----
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReasons, setReportReasons] = useState([]);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  // Profil modal
  const [previewUser, setPreviewUser] = useState(null);
  const [modalPos, setModalPos] = useState({ x: 0, y: 0 });
  const openTimer = useRef();
  const closeTimer = useRef();

  // Sayfa verilerini getir
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const postRes = await fetch(`/api/posts/${postId}`);
        const postData = await postRes.json();
        setPost(postData);

        const commentsRes = await fetch(`/api/comments/${postId}`);
        const commentsData = await commentsRes.json();
        setComments(commentsData);

        const similarRes = await fetch(`/api/posts/${postId}/similar`);
        const similarData = await similarRes.json();
        setSimilarTopics(similarData);
      } catch (err) {
        setPost(null);
        setComments([]);
        setSimilarTopics([]);
      }
      setLoading(false);
    }
    fetchData();
  }, [postId]);

  // Rapor nedenlerini modal açılınca getir
  useEffect(() => {
    if (reportOpen) {
      setReportLoading(true);
      fetch("/api/reports/reasons", {
        headers: { Authorization: `Bearer ${authUser?.accessToken}` }
      })
        .then(res => {
          if (!res.ok) throw new Error("Yetkisiz erişim");
          return res.json();
        })
        .then(data => {
          setReportReasons(data);
          setReportError("");
          setReportLoading(false);
        })
        .catch(() => {
          setReportError("Rapor nedenleri yüklenemedi");
          setReportLoading(false);
        });
    }
  }, [reportOpen, authUser]);

  if (loading) return <div className="forum-content-row"><div>Yükleniyor...</div></div>;
  if (!post) return <div className="forum-content-row"><div>Post bulunamadı.</div></div>;

  const formatTime = date =>
    new Date(date).toLocaleString("tr-TR", {
      dateStyle: "short",
      timeStyle: "short"
    });

  // Post Sil
  const handleDeletePost = async () => {
    if (!window.confirm("Konuyu silmek istediğine emin misin?")) return;
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authUser.accessToken}`
        }
      });
      if (res.ok) {
        window.location.href = "/";
      } else {
        const data = await res.json();
        alert(data.message || "Konu silinemedi!");
      }
    } catch (err) {
      alert("Sunucu hatası!");
    }
  };

  // Post Düzenle
  const handleEditPost = async e => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser.accessToken}`
        },
        body: JSON.stringify({
          title: editTitle,
          content: editContent,
          category_id: post.category_id,
          is_pinned: post.is_pinned,
          is_locked: post.is_locked
        })
      });
      if (res.ok) {
        setEditingPost(false);
        window.location.reload();
      } else {
        const data = await res.json();
        alert(data.message || "Düzenleme başarısız!");
      }
    } catch (err) {
      alert("Sunucu hatası!");
    }
  };

  // --- RAPOR ET (POST) ---
  const handleReportPost = () => setReportOpen(true);

  // --- Yorum Sil
  const handleDeleteComment = async commentId => {
    if (!window.confirm("Yorumu silmek istediğine emin misin?")) return;
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authUser.accessToken}`
        }
      });
      if (res.ok) {
        setComments(comments => comments.filter(c => c.id !== commentId));
      } else {
        const data = await res.json();
        alert(data.message || "Yorum silinemedi!");
      }
    } catch (err) {
      alert("Sunucu hatası!");
    }
  };

  // --- Yorum Düzenle
  const handleEditComment = async (e, commentId) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser.accessToken}`
        },
        body: JSON.stringify({ comment: editCommentText })
      });
      if (res.ok) {
        setComments(comments =>
          comments.map(c => (c.id === commentId ? { ...c, comment: editCommentText } : c))
        );
        setEditingCommentId(null);
        setEditCommentText("");
      } else {
        const data = await res.json();
        alert(data.message || "Yorum güncellenemedi!");
      }
    } catch (err) {
      alert("Sunucu hatası!");
    }
  };

  // --- Yorum Raporla (Sadece prompt'lu, dilersen modal ekleriz!)
  const handleReportComment = async commentId => {
    const reason = prompt("Yorumu raporla: Sebebinizi yazın");
    if (!reason) return;
    try {
      const res = await fetch(`/api/comments/${commentId}/report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser.accessToken}`
        },
        body: JSON.stringify({ reason })
      });
      if (res.ok) {
        alert("Rapor gönderildi!");
      } else {
        alert("Rapor gönderilemedi!");
      }
    } catch (err) {
      alert("Sunucu hatası!");
    }
  };

  // Profil modal event 
  const handleUserMouseEnter = (username, e) => {
    clearTimeout(closeTimer.current);
    clearTimeout(openTimer.current);

    const rect = e.currentTarget.getBoundingClientRect();
    setModalPos({
      x: rect.left + rect.width / 2,
      y: rect.bottom + window.scrollY + 8,
    });

    openTimer.current = setTimeout(async () => {
      try {
        // api.js kullanıyorsan: const res = await api.get(`/profile/${username}`);
        const res = await axios.get(`/api/profile/${username}`);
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

  const handleUserClick = username => {
    setPreviewUser(null);
    window.location.href = `/profile/${username}`;
    // veya: navigate(`/profile/${username}`); (kullandığın yapıya göre)
  };

  // Profil modal event end
  return (
    <div className="forum-content-row">

      {/* === RAPOR MODAL === */}
      <ReportModal
        open={reportOpen}
        onClose={() => { setReportOpen(false); setReportError(""); }}
        reasons={reportReasons}
        loading={reportLoading}
        error={reportError}
        onSubmit={async (reasonId, detail) => {
          setReportLoading(true);
          setReportError("");
          try {
            const res = await fetch(`/api/reports/${post.id}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${authUser.accessToken}`,
              },
              body: JSON.stringify({ reason_id: reasonId, detail }),
            });
            if (!res.ok) {
              const data = await res.json();
              setReportError(data.message || "Rapor gönderilemedi");
              setReportLoading(false);
              return;
            }
            setReportOpen(false);
            alert("Rapor iletildi!");
          } catch {
            setReportError("Sunucu hatası!");
          }
          setReportLoading(false);
        }}
      />

      {/* === ANA ALAN === */}
      <div className="forum-main-col">
        <Breadcrumb categoryName={post.category_name} />
        <div className="forum-card forum-post-card">
          <div className="post-user-row">
            <UserCard
              user={post}
              onUserMouseEnter={e => handleUserMouseEnter(post.username || post.author, e)}
              onUserMouseLeave={handleUserMouseLeave}
              onUserClick={() => handleUserClick(post.username || post.author)}
            />
            <div className="post-main-box">
            <div className="post-title">
              {editingPost ? (
                <>
                  {/* Kullanıcı ve tarih üstte */}
                  <div className="edit-meta-bar">
                    <span className="author">{post.username || post.author}</span>
                    <span className="date">{formatTime(post.created_at)}</span>
                  </div>
                  <form className="edit-form" onSubmit={handleEditPost}>
                    <input
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      className="edit-title-input"
                      placeholder="Konu başlığı"
                    />
                    <textarea
                      value={editContent}
                      onChange={e => setEditContent(e.target.value)}
                      className="edit-content-input"
                      rows={5}
                      placeholder="Konu içeriği"
                    />
                    <div className="edit-form-actions">
                      <button type="submit" className="save-btn">Kaydet</button>
                      <button type="button" onClick={() => setEditingPost(false)} className="cancel-btn">İptal</button>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  {post.title}
                  {/* Meta bilgi normalde burada */}
                  <div className="post-meta">
                    <span className="author">{post.username || post.author}</span>
                    <span className="date">{formatTime(post.created_at)}</span>
                  </div>
                </>
              )}
            </div>
              <div
                className="post-content-txt"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content || "") }}
              />
              {post.files && post.files.length > 0 && (
                <div className="post-images">
                  {post.files.map(file => (
                    <img
                      key={file.file_path}
                      src={`/uploads/posts/${file.file_path}`}
                      alt={file.file_name}
                      style={{ maxWidth: "300px", marginRight: "10px", marginTop: "10px" }}
                    />
                  ))}
                </div>
              )}
              <div className="post-actions">
                <button className="report" onClick={handleReportPost}>Rapor et</button>
                {authUser?.username === (post.username || post.author) && (
                  <>
                    <button
                      className="edit"
                      onClick={() => {
                        setEditTitle(post.title);
                        setEditContent(post.content);
                        setEditingPost(true);
                      }}
                    >Düzenle</button>
                    <button className="delete" onClick={handleDeletePost}>Sil</button>
                  </>
                )}
              </div>
            </div>
          </div>
          {/* Yorumlar */}
          <div className="forum-comments-section">
            {comments.length === 0 && <div></div>}
            {comments.map(comment => (
              <div className="comment-user-row" key={comment.id}>
                <UserCard
                  user={comment}
                  onUserMouseEnter={e => handleUserMouseEnter(comment.username, e)}
                  onUserMouseLeave={handleUserMouseLeave}
                  onUserClick={() => handleUserClick(comment.username)}
                />
                <div className="comment-main-box">
                  <div className="comment-meta">
                    <span className="author">{comment.username}</span>
                    <span className="date">{formatTime(comment.created_at)}</span>
                  </div>
                  <div className="comment-text">
                    {editingCommentId === comment.id ? (
                      <form
                        className="edit-form"
                        onSubmit={e => handleEditComment(e, comment.id)}
                      >
                        <textarea
                          value={editCommentText}
                          onChange={e => setEditCommentText(e.target.value)}
                          className="edit-content-input"
                          rows={3}
                          style={{ width: "100%" }}
                        />
                        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                          <button type="submit" className="save-btn">Kaydet</button>
                          <button
                            type="button"
                            onClick={() => setEditingCommentId(null)}
                            className="cancel-btn"
                          >İptal</button>
                        </div>
                      </form>
                    ) : (
                      <>
                        {comment.comment}
                        {comment.file && (
                          <div style={{ marginTop: 8 }}>
                            <img
                              src={`/uploads/posts/${comment.file}`}
                              alt="Yorum Dosyası"
                              style={{ maxWidth: 180, borderRadius: 7, display: "block" }}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <div className="comment-actions">
                    <button className="report" onClick={handleReportPost}>Rapor et</button>
                    {(authUser?.username === comment.username || authUser?.role === "admin" || authUser?.role === "moderator") && (
                      <>
                        {authUser?.username === comment.username && (
                          <button
                            className="edit"
                            onClick={() => {
                              setEditingCommentId(comment.id);
                              setEditCommentText(comment.comment);
                            }}
                          >Düzenle</button>
                        )}
                        <button className="delete" onClick={() => handleDeleteComment(comment.id)}>Sil</button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* Yorum kutusu */}
          <CommentBox postId={postId} onCommentAdded={c => setComments([...comments, c])} />
          <SimilarTopics topics={similarTopics} />
        </div>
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
      <Sidebar className="sidebar" />
    </div>
  );
}