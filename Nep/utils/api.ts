import type { AuthResponse, Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import {
  ApiCode,
  HttpStatus,
  ResponseKind,
  type ApiFailure,
  type ApiPath,
} from "../types/api";

type ApiOptions = RequestInit & {
  authenticated?: boolean;
  json?: unknown;
  responseType?: ResponseKind;
};

export class ApiError extends Error {
  constructor(
    public readonly status: number | null,
    public readonly code: string,
    message: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiFailure(error: unknown): ApiFailure {
  if (error instanceof ApiError) {
    const { status, code, message: messages, retryAfterSeconds } = error;
    return { status, code, messages, retryAfterSeconds };
  }

  return {
    status: null,
    code: ApiCode.NetworkError,
    messages: "Unable to reach Nep.",
  };
}

let refreshing: Promise<AuthResponse> | undefined;
let sessionRequests = new AbortController();

export function cancelSessionRequests() {
  sessionRequests.abort();
  sessionRequests = new AbortController();
  refreshing = undefined;
}

async function sessionForRequest() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session)
    throw new ApiError(
      HttpStatus.Unauthorized,
      ApiCode.Unauthorized,
      "Sign in to continue.",
    );

  return data.session;
}

async function refresh(previous: Session) {
  const current = await sessionForRequest();
  if (current.user.id !== previous.user.id)
    throw new ApiError(
      HttpStatus.Unauthorized,
      ApiCode.Unauthorized,
      "Account changed.",
    );
  if (current.access_token !== previous.access_token) return current;

  const request = (refreshing ??= supabase.auth.refreshSession(current));
  const { data, error } = await request.finally(() => {
    if (refreshing === request) refreshing = undefined;
  });

  if (
    error &&
    (!error.status ||
      error.status >= HttpStatus.InternalServerError ||
      error.status === HttpStatus.TooManyRequests)
  )
    throw error;
  if (
    error &&
    (await supabase.auth.getSession()).data.session?.access_token ===
      current.access_token
  ) {
    await supabase.auth.signOut({ scope: "local" });
  }

  if (!data.session || data.session.user.id !== previous.user.id) {
    throw new ApiError(
      HttpStatus.Unauthorized,
      ApiCode.Unauthorized,
      "Sign in to continue.",
    );
  }

  return data.session;
}

export async function apiRequest<T>(
  path: ApiPath,
  {
    authenticated = true,
    json,
    responseType = ResponseKind.Json,
    ...options
  }: ApiOptions = {},
): Promise<T> {
  const origin = process.env.EXPO_PUBLIC_API_BASE_URL?.trim()
    .replace(/\/+$/, "")
    .replace(/\/v1$/, "");
  if (!origin)
    throw new ApiError(
      null,
      ApiCode.ConfigError,
      "Set EXPO_PUBLIC_API_BASE_URL in Nep/.env.",
    );

  const headers = new Headers(options.headers);
  headers.set(
    "Accept",
    responseType === ResponseKind.Image
      ? "image/jpeg, image/png, application/json"
      : "application/json",
  );
  if (json !== undefined) headers.set("Content-Type", "application/json");

  const body = json === undefined ? options.body : JSON.stringify(json);
  const send = () => fetch(`${origin}${path}`, { ...options, headers, body });

  if (authenticated) options.signal = sessionRequests.signal;
  const session = authenticated ? await sessionForRequest() : null;
  if (session) headers.set("Authorization", `Bearer ${session.access_token}`);

  let response = await send();
  if (
    session &&
    response.status === HttpStatus.Unauthorized &&
    !options.signal?.aborted
  ) {
    const renewed = await refresh(session);
    headers.set("Authorization", `Bearer ${renewed.access_token}`);
    response = await send();
  }

  const invalid = () =>
    new ApiError(
      response.status,
      ApiCode.InvalidResponse,
      "Invalid Nep response.",
    );

  if (response.status === HttpStatus.NoContent) {
    if (responseType !== ResponseKind.Empty) throw invalid();
    return undefined as T;
  }

  if (response.ok && responseType === ResponseKind.Image) {
    if (
      !/^image\/(jpeg|png)(;|$)/i.test(
        response.headers.get("content-type") ?? "",
      )
    )
      throw invalid();
    return (await response.blob()) as T;
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const retry = response.headers.get("Retry-After");
    throw new ApiError(
      response.status,
      typeof payload?.code === "string" ? payload.code : ApiCode.HttpError,
      typeof payload?.messages === "string"
        ? payload.messages
        : `API request failed (${response.status}).`,
      retry && /^\d+$/.test(retry) ? Number(retry) : undefined,
    );
  }
  if (
    payload?.code !== ApiCode.Success ||
    payload.data == null ||
    responseType !== ResponseKind.Json
  )
    throw invalid();

  return payload.data;
}
