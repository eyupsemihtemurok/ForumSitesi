const formatTime = date =>
  new Date(date).toLocaleString("tr-TR", {
    dateStyle: "short",
    timeStyle: "short"
  });

export default function CommentList({ comments }) {
  return (
    <div className="comments-section">
      <h3>Yorumlar</h3>
      {comments.map(comment => (
        <div className="comment-card" key={comment.id}>
          <div className="comment-body">
            <div>
              <span className="comment-user">{comment.username}</span>
              <span className="comment-date">
                {comment.created_at ? formatTime(comment.created_at) : ""}
              </span>
            </div>
            <div>{comment.comment}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
