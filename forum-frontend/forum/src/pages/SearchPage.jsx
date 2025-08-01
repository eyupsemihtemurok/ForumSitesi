import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import api from "../utils/api";
import Sidebar from "../components/Sidebar";

// HTML taglerini kaldırmak için fonksiyon
function stripHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.textContent || div.innerText || "";
}

export default function SearchPage() {
  const [params] = useSearchParams();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const q = params.get("q") || "";

  useEffect(() => {
    if (!q) return;
    setLoading(true);
    api.get(`/search?q=${encodeURIComponent(q)}`)
      .then(res => setResults(res.data))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="search-page-container">
      <main className="search-main">
        <h2 className="search-title">Arama Sonuçları: "{q}"</h2>
        {loading && <div>Yükleniyor...</div>}
        {results.length === 0 && !loading && <div className="search-no-results">Sonuç bulunamadı.</div>}
        <div className="search-results-list">
          {results.map(post => (
            <div className="search-result-item" key={post.id}>
              {/* SOL: Konuyu açan */}
              <div className="search-result-user-left">
                <img src={`/${post.author_avatar || "default-avatar.png"}`} alt={post.author} className="result-avatar" />
                <div className="result-user-info">
                  <span className="result-username">{post.author}</span>
                  <span className="result-date">{new Date(post.created_at).toLocaleString("tr-TR")}</span>
                </div>
              </div>

              {/* ORTA: Başlık ve içerik */}
              <div className="search-result-main">
                <Link to={`/posts/${post.id}`} className="search-result-title">{post.title}</Link>
                <div className="search-result-desc">
                  {stripHtml(post.content).slice(0, 120)}...
                </div>
              </div>
              
              {/* SAĞ: Son yorum yapan */}
              <div className="search-result-user-right">
                <img src={`/${post.last_comment_avatar || "default-avatar.png"}`} alt={post.last_comment_user} className="result-avatar" />
                <div className="result-user-info">
                  <span className="result-username">{post.last_comment_user}</span>
                  <span className="result-date">Son yorum</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
      <aside>
        <Sidebar />
      </aside>
    </div>
  );
}
