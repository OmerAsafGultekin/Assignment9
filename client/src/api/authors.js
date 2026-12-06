import { request } from "./request.js";

export async function fetchAuthors(signal) {
  return request("/api/authors", { signal });
}

export async function fetchAuthorById(id, signal) {
  return request(`/api/authors/${id}`, { signal });
}

export async function createAuthor(authorData, signal) {
  return request("/api/authors", {
    method: "POST",
    body: authorData,
    signal,
  });
}

export async function patchAuthor(id, partialData, signal) {
  return request(`/api/authors/${id}`, {
    method: "PATCH",
    body: partialData,
    signal,
  });
}

export async function deleteAuthor(id, signal) {
  return request(`/api/authors/${id}`, {
    method: "DELETE",
    signal,
  });
}
