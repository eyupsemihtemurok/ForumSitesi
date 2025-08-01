import React, { useEffect, useState } from "react";
import { FaChartPie } from "react-icons/fa";
import axios from "axios";

export default function ForumStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("/api/stats")
      .then(res => setStats(res.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="forum-stats">Yükleniyor...</div>;
  if (!stats) return <div className="forum-stats">Veriler alınamadı.</div>;

return (
  <div >
    <h4>
      <FaChartPie style={{ marginRight: 7, color: "#7eb6f9" }} />
      Forum İstatistikleri
    </h4>
    <div className="forum-stats-row">
      <span>Toplam Üye:</span>
      <span>{Number(stats.total_users).toLocaleString("tr-TR")}</span>
    </div>
    <div className="forum-stats-row">
      <span>Toplam Gönderi:</span>
      <span>{Number(stats.total_posts).toLocaleString("tr-TR")}</span>
    </div>
    <div className="forum-stats-row">
      <span>Toplam Yorum:</span>
      <span>{Number(stats.total_comments).toLocaleString("tr-TR")}</span>
    </div>
    <div className="forum-stats-row">
      <span>Son Üye:</span>
      <span className="forum-stats-last-user">{stats.last_user?.username}</span>
    </div>
  </div>
);

}
