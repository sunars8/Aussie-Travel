import React, { useEffect, useMemo, useState } from "react";
import { Destination } from "../types/models";
import { api } from "../api/apiClient";
import DestinationCard from "../components/DestinationCard";

const DestinationsPage: React.FC = () => {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.getDestinations().then(setDestinations).catch(console.error);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return destinations;
    return destinations.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q) ||
        (d.category || "").toLowerCase().includes(q)
    );
  }, [destinations, search]);

  return (
    <main className="page">
      <div className="card panel">
        <div className="spread">
          <div>
            <h1 style={{ fontSize: 26, letterSpacing: "-0.02em" }}>
              All destinations
            </h1>
            <p className="muted">Search by name, location, or category.</p>
          </div>
          <span className="kicker">{filtered.length} places</span>
        </div>

        <div className="searchbar">
          <input
            className="search"
            placeholder="Search… (e.g., Sydney / Beach / Queensland)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn-secondary" onClick={() => setSearch("")}>
            Clear
          </button>
        </div>
      </div>

      <div className="grid">
        {filtered.map((d) => (
          <DestinationCard key={d.id} destination={d} />
        ))}
      </div>
    </main>
  );
};

export default DestinationsPage;
