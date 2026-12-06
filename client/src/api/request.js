const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

let authToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function request(endpoint, options = {}) {
  const { body, headers = {}, signal, ...customConfig } = options;
  const sentToken = Boolean(authToken);

  const config = {
    ...customConfig,
    headers: {
      ...headers,
    },
    signal,
  };

  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }

  if (body !== undefined) {
    config.headers["Content-Type"] = "application/json";
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, config);

  if (response.status === 401 && sentToken && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (!response.ok) {
    let errorMessage = "Request failed";
    let errorDetails = [];
    try {
      const errorData = await response.json();
      if (errorData && errorData.error) {
        errorMessage = errorData.error;
      }
      if (errorData && Array.isArray(errorData.details)) {
        errorDetails = errorData.details;
      }
    } catch {
      errorMessage = response.statusText || errorMessage;
    }
    const err = new Error(errorMessage);
    err.status = response.status;
    err.details = errorDetails;
    throw err;
  }

  if (response.status === 204) {
    return null;
  }

  const totalCountHeader = response.headers.get("X-Total-Count");
  const data = await response.json();

  if (totalCountHeader !== null) {
    return {
      data,
      totalCount: Number.parseInt(totalCountHeader, 10),
    };
  }

  return data;
}
