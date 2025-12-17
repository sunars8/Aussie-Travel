import React, { useEffect, useState } from "react";
import { Destination } from "../types/models";
import { api } from "../api/apiClient";
import DestinationCard from "../components/DestinationCard";
import { Link } from "react-router-dom";

const HomePage: React.FC = () => {
  const [featured, setFeatured] = useState<Destination[]>([]);

  useEffect(() => {
    api
      .getDestinations()
      .then((items) => setFeatured(items.slice(0, 3)))
      .catch(console.error);
  }, []);

  return (
    <main className="page">
      <section className="hero">
        <div className="blob one" />
        <div className="blob two" />
        <div className="hero-content">
          <span className="kicker">✨ Plan smarter. Travel deeper.</span>
          <h1 className="title">Discover Australia your way</h1>
          <p className="subtitle">
            Browse destinations, save ideas, and read real traveller tips. Clean
            design, fast browsing, and a modern admin manager for your content.
          </p>

          <div className="hero-actions">
            {/* <a href="/destinations" className="btn-primary">
              Explore destinations
            </a> */}
            {/* <Link to="/account" className="btn-secondary">
              Create account
            </Link> */}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="spread">
          <div>
            <h2 style={{ fontSize: 22, letterSpacing: "-0.01em" }}>
              Featured destinations
            </h2>
            <p className="muted">A quick shortlist to get you inspired.</p>
          </div>
          <Link to="/destinations" className="btn secondary btn-secondary">
            View all
          </Link>
        </div>

        <div className="grid">
          {featured.map((d) => (
            <DestinationCard key={d.id} destination={d} />
          ))}
        </div>
      </section>
    </main>
  );
};

export default HomePage;
