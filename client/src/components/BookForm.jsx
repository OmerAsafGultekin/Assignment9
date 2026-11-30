import { useState, useEffect } from "react";

export default function BookForm({
  initialBook,
  authors = [],
  onSubmit,
  onCancel,
  submitting,
}) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [genre, setGenre] = useState("fiction");
  const [read, setRead] = useState(false);
  const [rating, setRating] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState([]);

  useEffect(() => {
    if (initialBook) {
      setTitle(initialBook.title || "");
      const authorId =
        typeof initialBook.author === "object"
          ? initialBook.author?.id
          : initialBook.author || "";
      setAuthor(authorId || (authors[0]?.id ?? ""));
      setYear(initialBook.year || new Date().getFullYear());
      setGenre(initialBook.genre || "fiction");
      setRead(Boolean(initialBook.read));
      setRating(
        initialBook.rating !== null && initialBook.rating !== undefined
          ? String(initialBook.rating)
          : ""
      );
      setTagsInput(
        Array.isArray(initialBook.tags) ? initialBook.tags.join(", ") : ""
      );
    } else {
      setTitle("");
      setAuthor(authors[0]?.id ?? "");
      setYear(new Date().getFullYear());
      setGenre("fiction");
      setRead(false);
      setRating("");
      setTagsInput("");
    }
    setError(null);
    setErrorDetails([]);
  }, [initialBook, authors]);

  const handleReadChange = (e) => {
    const isChecked = e.target.checked;
    setRead(isChecked);
    if (!isChecked) {
      setRating("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setErrorDetails([]);

    const parsedYear = Number.parseInt(year, 10);
    const parsedRating =
      read && rating !== "" ? Number.parseInt(rating, 10) : null;
    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    const payload = {
      title,
      author,
      year: isNaN(parsedYear) ? year : parsedYear,
      genre,
      read,
      rating: parsedRating,
      tags: parsedTags,
    };

    try {
      await onSubmit(payload);
      if (!initialBook) {
        setTitle("");
        setAuthor(authors[0]?.id ?? "");
        setYear(new Date().getFullYear());
        setGenre("fiction");
        setRead(false);
        setRating("");
        setTagsInput("");
      }
    } catch (err) {
      setError(err.message);
      if (err.details && Array.isArray(err.details)) {
        setErrorDetails(err.details);
      }
    }
  };

  return (
    <form className="book-form" onSubmit={handleSubmit}>
      <h2>{initialBook ? "Edit Book" : "Add a New Book"}</h2>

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

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="form-title">Title *</label>
          <input
            id="form-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor="form-author">Author *</label>
          <select
            id="form-author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            disabled={submitting}
          >
            <option value="">Select an author...</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="form-year">Year *</label>
          <input
            id="form-year"
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            disabled={submitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor="form-genre">Genre</label>
          <select
            id="form-genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            disabled={submitting}
          >
            <option value="fiction">Fiction</option>
            <option value="non-fiction">Non-Fiction</option>
            <option value="science">Science</option>
            <option value="history">History</option>
            <option value="fantasy">Fantasy</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="form-tags">Tags (comma-separated, max 5)</label>
          <input
            id="form-tags"
            type="text"
            placeholder="e.g. classic, sci-fi"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            disabled={submitting}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group checkbox-group">
          <label htmlFor="form-read">
            <input
              id="form-read"
              type="checkbox"
              checked={read}
              onChange={handleReadChange}
              disabled={submitting}
            />
            <span>Mark as Read</span>
          </label>
        </div>

        {read && (
          <div className="form-group">
            <label htmlFor="form-rating">Rating (1–5)</label>
            <select
              id="form-rating"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              disabled={submitting}
            >
              <option value="">No rating</option>
              <option value="1">1 Star</option>
              <option value="2">2 Stars</option>
              <option value="3">3 Stars</option>
              <option value="4">4 Stars</option>
              <option value="5">5 Stars</option>
            </select>
          </div>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="primary" disabled={submitting}>
          {submitting ? "Saving..." : initialBook ? "Save Changes" : "Add Book"}
        </button>
        {initialBook && (
          <button type="button" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
