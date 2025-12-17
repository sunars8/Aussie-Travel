import React from "react";
import { Link } from "react-router-dom";
import { Destination } from "../types/models";

interface Props {
  destination: Destination;
}

const DestinationCard: React.FC<Props> = ({ destination }) => (
  <article className="card card-hover">
    <img
      src={destination.imageUrl}
      alt={destination.title}
      className="card-img"
      loading="lazy"
    />
    <div className="card-body">
      <div className="spread">
        <h3>{destination.title}</h3>
        {destination.category && (
          <span className="badge">{destination.category}</span>
        )}
      </div>

      <p className="card-location">{destination.location}</p>
      <p className="muted" style={{ marginTop: 10 }}>
        {destination.summary}
      </p>

      <div className="badges">
        <span className="badge">⚡ Quick read</span>
        <span className="badge">🗺️ Local tips</span>
      </div>

      <Link
        to={`/destinations/${destination.id}`}
        className="btn-primary"
        style={{ marginTop: 12 }}
      >
        View details →
      </Link>
    </div>
  </article>
);

export default DestinationCard;
