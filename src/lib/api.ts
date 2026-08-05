// Scaffolding for future backend integration; no endpoints are called yet.
export type ApiResult<T> = { data: T } | { error: string };

export async function apiRequest<T>(_path: string, _init?: RequestInit): Promise<ApiResult<T>> {
  return { error: "API integration not implemented yet" };
}
