import { request } from "./request.js";

export async function fetchBooks(params = {}, signal) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      continue;
    }

    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed === "" || trimmed.toLowerCase() === "all") {
        continue;
      }
      searchParams.set(key, trimmed);
    } else {
      searchParams.set(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  const endpoint = queryString ? `/api/books?${queryString}` : "/api/books";
  const res = await request(endpoint, { signal });

  return {
    books: res.data || res,
    totalCount: res.totalCount !== undefined ? res.totalCount : 0,
  };
}

export async function fetchBookById(id, signal) {
  return request(`/api/books/${id}`, { signal });
}

export async function createBook(bookData, signal) {
  return request("/api/books", {
    method: "POST",
    body: bookData,
    signal,
  });
}

export async function updateBook(id, bookData, signal) {
  return request(`/api/books/${id}`, {
    method: "PUT",
    body: bookData,
    signal,
  });
}

export async function patchBook(id, partialData, signal) {
  return request(`/api/books/${id}`, {
    method: "PATCH",
    body: partialData,
    signal,
  });
}

export async function deleteBook(id, signal) {
  return request(`/api/books/${id}`, {
    method: "DELETE",
    signal,
  });
}

export async function fetchStats(signal) {
  return request("/api/stats", { signal });
}
