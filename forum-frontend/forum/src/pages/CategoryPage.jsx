import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";

export default function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    // Kategori bilgisi
    fetch(`/api/categories/${slug}`)
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => setCategory(data))
      .catch(() => setCategory(null));

    // Postlar
    fetch(`/api/categories/${slug}/posts`)
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => setPosts(data))
      .catch(() => setError("Postlar getirilemedi"))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="forum-content-row">
      <div className="forum-main-col">
        <div className="category-header">
          <h2>{category ? `${category.name} Kategorisi` : `${slug} Kategorisi`}</h2>
          {category && category.description && (
            <div className="category-desc">{category.description}</div>
          )}
        </div>
        <div className="category-posts-table">
          <div className="category-posts-header">
            <span>Başlık</span>
            <span>Yazan</span>
            <span>Cevap</span>
            <span>Hit</span>
            <span>Son Mesaj</span>
          </div>
          {loading ? (
            <div className="category-no-posts">Yükleniyor...</div>
          ) : error ? (
            <div className="category-no-posts">{error}</div>
          ) : posts.length === 0 ? (
            <div className="category-no-posts">Bu kategoride hiç post yok.</div>
          ) : (
            posts.map(post => (
              <div className="category-posts-row" key={post.id}>
                <span>
                  <Link to={`/posts/${post.id}`}>{post.title}</Link>
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  {/* PROFİL FOTO */}
                  <img
                    src={post.profile_image ? `/${post.profile_image}` : "/default-avatar.png"}
                    alt={post.username}
                    style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover" }}
                  />
                  {post.username}
                  </span>
                <span>{post.reply_count ?? 0}</span>
                <span>{post.view_count ?? 0}</span>
                <span>
                  {post.created_at
                    ? new Date(post.created_at).toLocaleString("tr-TR", {
                        dateStyle: "short",
                        timeStyle: "short"
                      })
                    : ""}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
      <Sidebar className="sidebar" />
    </div>
  );
}
