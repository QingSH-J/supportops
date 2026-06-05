export type User = {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  created_at: string;
};

export type AuthToken = {
  access_token: string;
  token_type: string;
};

export type DocumentRecord = {
  id: number;
  user_id: number;
  original_filename: string;
  display_filename: string;
  store_key: string;
  mime_type: string;
  file_size: number;
  sha256_hash: string;
  source_type: string;
  parse_status: string;
  parser_used: string | null;
  page_count: number | null;
  language: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string | null;
};

export type DocumentChunkRecord = {
  id: number;
  document_id: number;
  user_id: number;
  chunk_index: number;
  content: string;
  page_number: number | null;
  section_title: string | null;
  token_count: number | null;
};

export type RegisterPayload = {
  username: string;
  email: string;
  password: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export const AUTH_TOKEN_KEY = "supportops_access_token";

async function readError(response: Response) {
  try {
    const body = await response.json();
    if (typeof body.detail === "string") {
      return body.detail;
    }
    return JSON.stringify(body.detail ?? body);
  } catch {
    return response.statusText || "Request failed";
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
) {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  return (await response.json()) as T;
}

export function registerUser(payload: RegisterPayload) {
  return apiRequest<User>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload: LoginPayload) {
  return apiRequest<AuthToken>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser(token: string) {
  return apiRequest<User>("/auth/me", { token });
}

export async function uploadDocument(token: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/documents/document`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  return (await response.json()) as DocumentRecord;
}

export function getDocumentChunks(token: string, documentId: number) {
  return apiRequest<DocumentChunkRecord[]>(`/documents/${documentId}/chunks`, {
    token,
  });
}

export function saveToken(token: string) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function readToken() {
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function clearToken() {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
}
