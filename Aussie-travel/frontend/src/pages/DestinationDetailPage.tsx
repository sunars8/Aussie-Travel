import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Destination, Comment } from "../types/models";
import { api } from "../api/apiClient";

const DestinationDetailPage: React.FC = () => {
  const { id } = useParams();
  const [destination, setDestination] = useState<Destination | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.getDestination(id).then(setDestination).catch(console.error);
    api.getComments(id).then(setComments).catch(console.error);
  }, [id]);

  const handleAddComment = async () => {
    if (!id || !newComment.trim()) return;
    try {
      setPosting(true);
      const created = await api.addComment(id, newComment.trim());
      setComments((prev) => [created, ...prev]);
      setNewComment("");
    } finally {
      setPosting(false);
    }
  };

  if (!destination) return <main className="page">Loading...</main>;

  return (
    <main className="page">
      <section className="detail-hero">
        <div className="media card-hover">
          <img src={destination.imageUrl} alt={destination.title} />
        </div>

        <div className="card panel info">
          <span className="kicker">📍 {destination.location}</span>
          <h1 style={{ marginTop: 10 }}>{destination.title}</h1>
          <p className="muted" style={{ marginTop: 10 }}>
            {destination.description}
          </p>

          <hr className="soft" />

          <div className="hstack" style={{ flexWrap: "wrap" }}>
            {destination.category && (
              <span className="badge">🏷️ {destination.category}</span>
            )}
            <span className="badge">💡 Tips inside</span>
            <span className="badge">🧭 Explore</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="spread">
          <h2 style={{ fontSize: 20, letterSpacing: "-0.01em" }}>
            Traveller comments
          </h2>
          <span className="kicker">{comments.length} comments</span>
        </div>

        <div className="card panel" style={{ marginTop: 12 }}>
          <div className="comment-form">
            <textarea
              placeholder="Share your tips or experience..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <button
              className="btn-primary"
              onClick={handleAddComment}
              disabled={posting}
            >
              {posting ? "Posting..." : "Post comment"}
            </button>
          </div>
        </div>

        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.commentId} className="comment-item">
              <div className="comment-author">{c.authorName}</div>
              <div className="comment-text">{c.text}</div>
              <div className="comment-date">
                {new Date(c.createdAt).toLocaleString()}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
};

export default DestinationDetailPage;
