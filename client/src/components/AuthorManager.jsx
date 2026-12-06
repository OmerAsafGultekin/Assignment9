import { useState } from "react";
import { createAuthor, patchAuthor, deleteAuthor } from "../api/authors.js";

export default function AuthorManager({
  authors,
  isAdmin = false,
  onAuthorAdded,
  onAuthorUpdated,
  onAuthorDeleted,
}) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editBorn, setEditBorn] = useState("");
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setErrorDetails([]);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Author name is required");
      return;
    }

    const payload = {
      name: trimmedName,
    };
    if (born.trim() !== "") {
      const parsedBorn = Number.parseInt(born, 10);
      payload.born = isNaN(parsedBorn) ? born : parsedBorn;
    }

    setSubmitting(true);
    try {
      const created = await createAuthor(payload);
      setName("");
      setBorn("");
      if (onAuthorAdded) {
        onAuthorAdded(created);
      }
    } catch (err) {
      setError(err.message);
      if (err.details && Array.isArray(err.details)) {
        setErrorDetails(err.details);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (author) => {
    setError(null);
    setErrorDetails([]);
    setEditingId(author.id);
    setEditName(author.name);
    setEditBorn(author.born !== undefined && author.born !== null ? String(author.born) : "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
    setEditBorn("");
  };

  const handleUpdate = async (id) => {
    setError(null);
    setErrorDetails([]);

    const trimmedName = editName.trim();
    if (!trimmedName) {
      setError("Author name is required");
      return;
    }

    const payload = { name: trimmedName };
    if (editBorn.trim() !== "") {
      const parsedBorn = Number.parseInt(editBorn, 10);
      payload.born = isNaN(parsedBorn) ? editBorn : parsedBorn;
    }

    setSubmitting(true);
    try {
      const updated = await patchAuthor(id, payload);
      setEditingId(null);
      if (onAuthorUpdated) {
        onAuthorUpdated(updated);
      }
    } catch (err) {
      setError(err.message);
      if (err.details && Array.isArray(err.details)) {
        setErrorDetails(err.details);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, authorName) => {
    setError(null);
    setErrorDetails([]);
    try {
      await deleteAuthor(id);
      if (onAuthorDeleted) {
        onAuthorDeleted(id);
      }
    } catch (err) {
      setError(`Failed to delete "${authorName}": ${err.message}`);
      if (err.details && Array.isArray(err.details)) {
        setErrorDetails(err.details);
      }
    }
  };

  return (
    <section className="author-manager" aria-label="Author Management">
      <div className="author-manager-header">
        <h2>Authors ({authors.length})</h2>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="toggle-button"
        >
          {isOpen ? "Close Author Management" : "Manage Authors"}
        </button>
      </div>

      {isOpen && (
        <div className="author-manager-body">
          {error && (
            <div className="status-message error" role="alert">
              <p>{error}</p>
              {errorDetails.length > 0 && (
                <ul className="error-details-list">
                  {errorDetails.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <form className="author-form" onSubmit={handleSubmit}>
            <h3>Add New Author</h3>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="author-name">Name *</label>
                <input
                  id="author-name"
                  type="text"
                  placeholder="Author name..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label htmlFor="author-born">Born (Year)</label>
                <input
                  id="author-born"
                  type="number"
                  placeholder="e.g. 1920"
                  value={born}
                  onChange={(e) => setBorn(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group form-actions-inline">
                <button type="submit" className="primary" disabled={submitting}>
                  {submitting ? "Adding..." : "Add Author"}
                </button>
              </div>
            </div>
          </form>

          <div className="author-list">
            <h3>Existing Authors</h3>
            {authors.length === 0 ? (
              <p className="status-message empty">No authors found.</p>
            ) : (
              <ul className="author-items">
                {authors.map((author) => (
                  <li key={author.id} className="author-item">
                    {isAdmin && editingId === author.id ? (
                      <div
                        style={{
                          display: "flex",
                          gap: "0.5rem",
                          alignItems: "center",
                          flexWrap: "wrap",
                          width: "100%",
                        }}
                      >
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          disabled={submitting}
                          aria-label="Edit author name"
                        />
                        <input
                          type="number"
                          value={editBorn}
                          onChange={(e) => setEditBorn(e.target.value)}
                          placeholder="Born"
                          disabled={submitting}
                          style={{ width: "90px" }}
                          aria-label="Edit author birth year"
                        />
                        <button
                          type="button"
                          className="primary small"
                          onClick={() => handleUpdate(author.id)}
                          disabled={submitting}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="small"
                          onClick={cancelEdit}
                          disabled={submitting}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="author-info">
                          <strong>{author.name}</strong>
                          {author.born && (
                            <span className="author-born"> (b. {author.born})</span>
                          )}
                        </span>
                        {isAdmin && (
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            <button
                              type="button"
                              className="small"
                              onClick={() => startEdit(author)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="danger small"
                              onClick={() => handleDelete(author.id, author.name)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
