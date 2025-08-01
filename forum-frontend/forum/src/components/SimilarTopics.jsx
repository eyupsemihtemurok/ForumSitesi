export default function SimilarTopics({ topics }) {
  return (
    <div className="similar-topics">
      <h4>Benzer Konular</h4>
      <ul className="similar-topic-list">
        {topics.length === 0 && <li>Benzer konu bulunamadı.</li>}
        {topics.map(topic => (
          <li className="forum-topic-row" key={topic.id}>
            {/* Sol: Avatar + İsim */}
            <div className="forum-topic-avatar-user">
                <img
                className="forum-topic-avatar"
                src={topic.profile_image ? "/" + topic.profile_image : "/default-avatar.png"}
                alt={topic.username}
                />
            </div>

            {/* Orta: Başlık ve meta */}
            <div className="forum-topic-info">
              <a className="forum-topic-title" href={`/posts/${topic.id}`}>{topic.title}</a>
              <div className="forum-topic-meta">
                {topic.author || topic.username}
                {" · "}
                {topic.created_at ? new Date(topic.created_at).toLocaleDateString("tr-TR", {
                  year: "numeric", month: "short", day: "numeric"
                }) : ""}
                {topic.category ? ` · ${topic.category}` : ""}
              </div>
            </div>

            {/* Sağ: Cevap/Hit, Tarih, Son Yazar */}
            <div className="forum-topic-stats">
              <div>
                <span className="stat-label">Cevaplar:</span> {topic.reply_count ?? 0}
              </div>
              <div>
                <span className="stat-label">Hit:</span> {topic.view_count ?? 0}
              </div>
            </div>
            <div className="forum-topic-date">
              {topic.created_at ? new Date(topic.created_at).toLocaleDateString("tr-TR", {
                year: "numeric", month: "long", day: "numeric"
              }) : ""}
            </div>
            <div className="forum-topic-last-user">
                <img
                    className="forum-topic-avatar-mini"
                    src={topic.profile_image ? "/" + topic.profile_image : "/default-avatar.png"}
                    alt={topic.username}
                />
              <span>{topic.last_user}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
