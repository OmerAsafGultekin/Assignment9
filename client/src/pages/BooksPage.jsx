import { useState, useEffect } from "react";
import {
  fetchBooks,
  createBook,
  updateBook,
  patchBook,
  deleteBook,
  fetchStats,
} from "../api/books.js";
import { fetchAuthors } from "../api/authors.js";
import { useAuth } from "../AuthContext.jsx";
import BookList from "../components/BookList.jsx";
import FilterBar from "../components/FilterBar.jsx";
import BookForm from "../components/BookForm.jsx";
import StatsPanel from "../components/StatsPanel.jsx";
import AuthorManager from "../components/AuthorManager.jsx";
import Pagination from "../components/Pagination.jsx";

export default function BooksPage() {
  const { user, logout } = useAuth();
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState([]);
  const [editingBook, setEditingBook] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({
    q: "",
    author: "",
    genre: "",
    read: "",
    sort: "createdAt",
    order: "asc",
    page: 1,
    limit: 10,
  });

  const loadBooks = (signal) => {
    setLoading(true);
    setError(null);
    setErrorDetails([]);
    return fetchBooks(filters, signal)
      .then(({ books, totalCount }) => {
        setBooks(books);
        setTotalCount(totalCount);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message);
          setErrorDetails(err.details || []);
          setLoading(false);
        }
      });
  };

  const loadAuthors = (signal) => {
    return fetchAuthors(signal)
      .then((data) => setAuthors(data))
      .catch((err) => {
        if (err.name !== "AbortError") {
          console.error("Failed to load authors:", err.message);
        }
      });
  };

  const loadStats = (signal) => {
    return fetchStats(signal)
      .then((data) => setStats(data))
      .catch((err) => {
        if (err.name !== "AbortError") {
          console.error("Failed to load stats:", err.message);
        }
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    loadBooks(controller.signal);
    loadAuthors(controller.signal);
    loadStats(controller.signal);

    return () => {
      controller.abort();
    };
  }, [filters]);

  const handleFilterChange = (newFilters) => {
    setFilters({
      ...newFilters,
      page: 1,
      limit: 10,
    });
  };

  const handlePageChange = (newPage) => {
    setFilters((prev) => ({
      ...prev,
      page: newPage,
    }));
  };

  const handleFormSubmit = async (formData) => {
    setSubmitting(true);
    try {
      if (editingBook) {
        const updated = await updateBook(editingBook.id, formData);
        setBooks((prev) =>
          prev.map((b) => (b.id === updated.id ? updated : b))
        );
        setEditingBook(null);
      } else {
        await createBook(formData);
        loadBooks();
      }
      loadStats();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRead = async (book) => {
    try {
      const nextRead = !book.read;
      const payload = nextRead ? { read: true } : { read: false, rating: null };
      const updated = await patchBook(book.id, payload);
      setBooks((prev) =>
        prev.map((b) => (b.id === updated.id ? updated : b))
      );
      loadStats();
    } catch (err) {
      alert(`Failed to update read status: ${err.message}`);
    }
  };

  const handleRateBook = async (id, rating) => {
    try {
      const updated = await patchBook(id, { rating });
      setBooks((prev) =>
        prev.map((b) => (b.id === updated.id ? updated : b))
      );
      loadStats();
    } catch (err) {
      alert(`Failed to update rating: ${err.message}`);
    }
  };

  const handleDeleteBook = async (id) => {
    try {
      await deleteBook(id);
      if (editingBook && editingBook.id === id) {
        setEditingBook(null);
      }
      loadStats();

      if (filters.page > 1 && books.length === 1) {
        setFilters((prev) => ({
          ...prev,
          page: prev.page - 1,
        }));
      } else {
        loadBooks();
      }
    } catch (err) {
      alert(`Failed to delete book: ${err.message}`);
    }
  };

  const handleEditBook = (book) => {
    setEditingBook(book);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingBook(null);
  };

  const handleAuthorAdded = (newAuthor) => {
    setAuthors((prev) =>
      [...prev, newAuthor].sort((a, b) => a.name.localeCompare(b.name))
    );
  };

  const handleAuthorUpdated = (updatedAuthor) => {
    setAuthors((prev) =>
      prev
        .map((a) => (a.id === updatedAuthor.id ? updatedAuthor : a))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
    loadBooks();
  };

  const handleAuthorDeleted = (deletedId) => {
    setAuthors((prev) => prev.filter((a) => a.id !== deletedId));
    if (filters.author === deletedId) {
      setFilters((prev) => ({ ...prev, author: "", page: 1 }));
    }
  };

  const handleLogout = () => {
    setBooks([]);
    setAuthors([]);
    setStats(null);
    setTotalCount(0);
    setEditingBook(null);
    setError(null);
    setErrorDetails([]);
    logout();
  };

  return (
    <div className="app-container">
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <h1>Reading List</h1>
        {user && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <span className="user-badge">
              Signed in as <strong>{user.email}</strong> ({user.role})
            </span>
            <button type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </header>
      <main>
        <StatsPanel stats={stats} />
        <AuthorManager
          authors={authors}
          isAdmin={user?.role === "admin"}
          onAuthorAdded={handleAuthorAdded}
          onAuthorUpdated={handleAuthorUpdated}
          onAuthorDeleted={handleAuthorDeleted}
        />
        <BookForm
          initialBook={editingBook}
          authors={authors}
          onSubmit={handleFormSubmit}
          onCancel={handleCancelEdit}
          submitting={submitting}
        />
        <FilterBar
          filters={filters}
          onFilterChange={handleFilterChange}
          authors={authors}
        />
        <BookList
          books={books}
          loading={loading}
          error={error}
          errorDetails={errorDetails}
          onEdit={handleEditBook}
          onToggleRead={handleToggleRead}
          onRate={handleRateBook}
          onDelete={handleDeleteBook}
        />
        <Pagination
          page={filters.page || 1}
          totalCount={totalCount}
          limit={10}
          onPageChange={handlePageChange}
        />
      </main>
    </div>
  );
}
