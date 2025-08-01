import DOMPurify from "dompurify";

const formatTime = date =>
  new Date(date).toLocaleString("tr-TR", {
    dateStyle: "short",
    timeStyle: "short"
  });

export default function PostDetails({ post }) {
  return (
    <div className="post-main">
      <h2>{post.title}</h2>
      <div className="post-user-bar">
        <span>{post.author}</span>
        <span className="comment-date">
          {post.created_at ? formatTime(post.created_at) : ""}
        </span>
      </div>
      {/* İçeriği HTML olarak güvenli şekilde render et */}
      <div
        className="post-content"
        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content) }}
      />
    </div>
  );
}
