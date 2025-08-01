import { useEffect, useState, useContext } from "react";
import { FaUserPlus, FaUserSlash, FaEnvelope } from "react-icons/fa";
import { AuthContext } from "../context/AuthContext";
import axios from "axios";

export default function UserPreviewModal({ user, onClose }) {
  const [following, setFollowing] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasBlockedMe, setHasBlockedMe] = useState(false);

  const { user: authUser } = useContext(AuthContext);
  const token =
    localStorage.getItem("token") ||
    authUser?.accessToken ||
    (typeof window !== "undefined" ? window.token : null);

  useEffect(() => {
    if (!user?.username || !token) return;

    // Takip ediyor muyum?
    axios
      .get(`/api/profile/${user.username}/is-following`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setFollowing(res.data.following))
      .catch(() => setFollowing(false));

    // Ben bu kullanıcıyı engelledim mi?
    axios
      .get(`/api/profile/${user.username}/is-blocked`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setBlocked(res.data.blocked))
      .catch(() => setBlocked(false));

    // Bu kullanıcı beni engellemiş mi?
    axios
      .get(`/api/profile/${user.username}/has-blocked-me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setHasBlockedMe(res.data.hasBlockedMe))
      .catch(() => setHasBlockedMe(false));

  }, [user, token]);

  // Takip/Çık butonu
  const handleFollow = async () => {
    setLoading(true);
    try {
      if (following) {
        // Takipten çık
        await axios.delete(
          `/api/profile/${user.username}/unfollow`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setFollowing(false);
      } else {
        // Takip et
        await axios.post(
          `/api/profile/${user.username}/follow`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setFollowing(true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Engelle/Kaldır butonu
  const handleBlock = async () => {
    setLoading(true);
    try {
      if (blocked) {
        await axios.delete(
          `/api/profile/${user.username}/unblock`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setBlocked(false);
      } else {
        await axios.post(
          `/api/profile/${user.username}/block`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setBlocked(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDM = () => {
    window.location.href = `/dm/inbox?to=${user.username}`;
  };

  if (!user) return null;

  return (
    <div
      className="user-modal-card"
      tabIndex={-1}
      onMouseLeave={onClose}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        className="user-modal-close"
        onClick={onClose}
        title="Kapat"
      >
        ×
      </button>
      <div className="user-modal-header">
        <img
          className="user-modal-avatar"
          src={
            user.avatar
              ? (user.avatar.startsWith("/") ? user.avatar : "/" + user.avatar)
              : user.profile_image
                ? (user.profile_image.startsWith("/") ? user.profile_image : "/" + user.profile_image)
                : "/default-avatar.png"
          }
          alt={user.username}
        />
        <div className="user-modal-main">
          <span className="user-modal-username">{user.username}</span>
          <span className="user-modal-role">{user.role || "Üye"}</span>
        </div>
      </div>
      <div className="user-modal-info">
        <span className="user-modal-location">
          📍 {user.location || "Bilinmiyor"}
        </span>
        <span className="user-modal-join">
          Katılım:{" "}
          {user.joinDate
            ? new Date(user.joinDate).toLocaleDateString("tr-TR")
            : "-"}
        </span>
      </div>
      <div className="user-modal-stats">
        <div>
          <span>Mesaj</span>
          <b>{user.stats?.posts ?? 0}</b>
        </div>
        <div>
          <span>Reaksiyon</span>
          <b>{user.stats?.likes ?? 0}</b>
        </div>
        <div>
            <span>Takipçi</span>
            <b>{user.stats?.followers ?? 0}</b>
        </div>
      </div>
      <div className="user-modal-actions">
        <button
          className="user-modal-btn btn-follow"
          title={following ? "Takipten Çık" : "Takip Et"}
          onClick={handleFollow}
          disabled={loading}
        >
          <FaUserPlus />
          {following ? "Takipten Çık" : "Takip Et"}
        </button>
        <button
          className="user-modal-btn btn-block"
          title={blocked ? "Engeli Kaldır" : "Engelle"}
          onClick={handleBlock}
          disabled={loading}
        >
          <FaUserSlash />
          {blocked ? "Engeli Kaldır" : "Engelle"}
        </button>
        <button
          className="user-modal-btn btn-dm"
          title="Mesaj gönder"
          onClick={handleDM}
        >
          <FaEnvelope /> Mesaj
        </button>
      </div>
    </div>
  );
}
