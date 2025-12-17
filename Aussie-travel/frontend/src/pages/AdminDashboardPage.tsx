import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, Destination, getAdminAuth } from "../api/apiClient";

type FormState = {
  id?: string;
  title: string;
  location: string;
  category: string;
  summary: string;
  description: string;
  imageUrl: string;
};

const emptyForm: FormState = {
  title: "",
  location: "",
  category: "",
  summary: "",
  description: "",
  imageUrl: "",
};

const AdminDashboardPage: React.FC = () => {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    if (!getAdminAuth()) navigate("/admin/login");
  }, [navigate]);

  const loadDestinations = async () => {
    try {
      setLoading(true);
      const data = (await api.getDestinations()) as Destination[];
      setDestinations(data);
    } catch (err: any) {
      setError(err.message || "Failed to load destinations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDestinations();
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return destinations;
    return destinations.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q) ||
        (d.category || "").toLowerCase().includes(q)
    );
  }, [destinations, query]);

  const startCreate = () => {
    setForm(emptyForm);
    setSelectedFile(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startEdit = (dest: Destination) => {
    setForm({
      id: dest.id,
      title: dest.title,
      location: dest.location,
      category: dest.category || "",
      summary: dest.summary,
      description: dest.description,
      imageUrl: dest.imageUrl || "",
    });
    setSelectedFile(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
  };

  const handleUploadImage = async () => {
    if (!selectedFile) {
      alert("Choose an image file first.");
      return;
    }
    try {
      setUploading(true);
      const ext = selectedFile.name.split(".").pop() || "jpg";

      const { uploadUrl, publicUrl } = (await api.getUploadUrl(
        selectedFile.type,
        ext
      )) as any;

      await fetch(uploadUrl, {
        method: "PUT",
        body: selectedFile,
        headers: { "Content-Type": selectedFile.type },
      });

      setForm((f) => ({ ...f, imageUrl: publicUrl }));
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.title || !form.location || !form.summary || !form.description) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        title: form.title,
        location: form.location,
        category: form.category || undefined,
        summary: form.summary,
        description: form.description,
        imageUrl: form.imageUrl || undefined,
      };

      if (form.id) await api.updateDestination(form.id, payload);
      else await api.createDestination(payload);

      await loadDestinations();
      setForm(emptyForm);
      setSelectedFile(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setError(err.message || "Failed to save destination");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this destination?")) return;
    try {
      await api.deleteDestination(id);
      await loadDestinations();
    } catch (err: any) {
      setError(err.message || "Failed to delete destination");
    }
  };

  return (
    <main className="admin-page">
      <section className="card panel">
        <div className="spread">
          <div>
            <h1 style={{ fontSize: 28, letterSpacing: "-0.02em" }}>
              Destination Manager
            </h1>
            <p className="muted">
              Create, edit, upload a hero image, and publish destinations with a
              clean workflow.
            </p>
          </div>
          <button className="btn primary" onClick={startCreate}>
            + New destination
          </button>
        </div>

        <div className="stats">
          <div className="stat">
            <div className="label">Total destinations</div>
            <div className="value">{destinations.length}</div>
          </div>
          <div className="stat">
            <div className="label">Visible in list</div>
            <div className="value">{filtered.length}</div>
          </div>
          <div className="stat">
            <div className="label">Image uploads</div>
            <div className="value">
              {destinations.filter((d) => d.imageUrl).length}
            </div>
          </div>
        </div>
      </section>

      <section className="admin-layout section">
        {/* Left: Form */}
        <section className="card panel">
          <div className="spread">
            <div className="hstack" style={{ flexWrap: "wrap" }}>
              <span className="kicker">
                {form.id ? "✏️ Edit mode" : "✨ Create mode"}
              </span>
              <span className="text-muted small">
                Fields with * are required
              </span>
            </div>
            <button
              className="btn ghost"
              onClick={startCreate}
              disabled={saving}
            >
              Clear
            </button>
          </div>

          <hr className="soft" />

          <form className="form" onSubmit={handleSave}>
            <div className="hstack" style={{ gap: 12, flexWrap: "wrap" }}>
              <label style={{ flex: 1, minWidth: 240 }}>
                Title *
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Great Ocean Road"
                />
              </label>

              <label style={{ flex: 1, minWidth: 240 }}>
                Location *
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Victoria, Australia"
                />
              </label>
            </div>

            <label>
              Category
              <input
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="Beach, Outback, City..."
              />
            </label>

            <label>
              Short summary *
              <input
                name="summary"
                value={form.summary}
                onChange={handleChange}
                placeholder="One–line teaser shown on the card."
              />
            </label>

            <label>
              Description *
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={6}
                placeholder="Describe why this place is special, how to get there, best time to visit, etc."
              />
            </label>

            <div className="hstack" style={{ gap: 12, flexWrap: "wrap" }}>
              <label style={{ flex: 1, minWidth: 260 }}>
                Hero image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </label>

              <button
                type="button"
                className="btn"
                onClick={handleUploadImage}
                disabled={!selectedFile || uploading}
              >
                {uploading ? "Uploading..." : "Upload image"}
              </button>
            </div>

            <div className="image-preview">
              {form.imageUrl ? (
                <img src={form.imageUrl} alt="Preview" />
              ) : (
                <span className="text-muted small">No image selected</span>
              )}
            </div>

            {error && <p className="error-message">{error}</p>}

            <div className="hstack" style={{ marginTop: 6, flexWrap: "wrap" }}>
              <button type="submit" className="btn primary" disabled={saving}>
                {form.id ? "Save changes" : "Create destination"}
              </button>
              {form.id && (
                <button
                  type="button"
                  className="btn ghost"
                  onClick={startCreate}
                  disabled={saving}
                >
                  Exit edit mode
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Right: List */}
        <section className="card panel">
          <div className="spread">
            <div>
              <h2 style={{ fontSize: 18, letterSpacing: "-0.01em" }}>
                All destinations
              </h2>
              <p className="muted small">Search and manage quickly.</p>
            </div>
            <span className="kicker">
              {loading ? "Loading…" : `${filtered.length} items`}
            </span>
          </div>

          <div className="searchbar" style={{ marginTop: 12 }}>
            <input
              className="search"
              placeholder="Search title, location, category…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="btn-secondary" onClick={() => setQuery("")}>
              Clear
            </button>
          </div>

          {loading ? (
            <p className="muted" style={{ marginTop: 12 }}>
              Loading…
            </p>
          ) : filtered.length === 0 ? (
            <p className="muted" style={{ marginTop: 12 }}>
              No destinations found.
            </p>
          ) : (
            <ul className="admin-destination-list">
              {filtered.map((d) => (
                <li key={d.id} className="admin-destination-item card-hover">
                  <div className="admin-destination-main">
                    <h3>{d.title}</h3>
                    <p className="text-muted small" style={{ marginTop: 4 }}>
                      {d.location} {d.category && <>• {d.category}</>}
                    </p>
                    <p className="muted" style={{ marginTop: 8 }}>
                      {d.summary}
                    </p>
                  </div>

                  <div className="admin-destination-actions">
                    <button className="btn small" onClick={() => startEdit(d)}>
                      Edit
                    </button>
                    <button
                      className="btn small danger"
                      onClick={() => handleDelete(d.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </main>
  );
};

export default AdminDashboardPage;
