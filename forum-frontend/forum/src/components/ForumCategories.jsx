import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function ForumCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch("/api/categories")
      .then((res) => res.ok ? res.json() : Promise.reject())
      .then((data) => {
        setCategories(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Kategoriler yüklenemedi.");
        setLoading(false);
      });
  }, []);

  const icons = ["💻", "📱", "🖥️", "🎮", "🎧", "📝", "🛠️"];
  function getIcon(idx) {
    return icons[idx % icons.length];
  }

  return (
    <section className="forum-categories">
      {loading ? (
        <div className="category-card">Yükleniyor...</div>
      ) : categories.map((cat, i) => (
        <Link
          key={cat.id}
          to={`/category/${cat.slug}`}
          className="category-card card-animate"
        >
          <div className="cat-icon">{getIcon(i)}</div>
          <div>
            <div className="cat-title">{cat.name}</div>
            <div className="cat-desc">{cat.description}</div>
          </div>
        </Link>
      ))}
    </section>
  );
}
