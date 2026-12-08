// Contribution and verification record: ../../AI_ASSISTANCE.md.

type ApiOptions = RequestInit & {
  authenticated?: boolean;
  json?: unknown;
};

type ApiResponse<T> = {
  code: string;
  messages: string;
  data?: T;
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  path: `/${string}`,
  { authenticated = true, json, ...options }: ApiOptions = {},
): Promise<T | undefined> {
  const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(
    /\/+$/,
    "",
  );
  if (!baseUrl) {
    throw new Error("Set EXPO_PUBLIC_API_BASE_URL in Nep/.env.");
  }
  if (!path.startsWith("/v1/")) {
    throw new Error("The API path must start with /v1/.");
  }

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (authenticated) {
    const { supabase } = await import("./supabase");
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) {
      throw new ApiError(401, "UNAUTHORIZED", "Sign in to continue.");
    }
    headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }
  if (json !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
    body: json === undefined ? options.body : JSON.stringify(json),
  });
  if (response.status === 204) return undefined;

  const payload: ApiResponse<T> | null = await response
    .json()
    .catch(() => null);
  if (!response.ok || payload?.code !== "SUCCESS") {
    throw new ApiError(
      response.status,
      payload?.code ??
        (response.status === 404 ? "NOT_FOUND" : "INVALID_RESPONSE"),
      payload?.messages ?? `API request failed (${response.status}).`,
    );
  }
  return payload.data;
}
