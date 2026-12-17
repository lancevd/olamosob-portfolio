export async function send<T>(path: string, method: string, input: unknown): Promise<T> {
  const response = await fetch("/api/admin/" + path, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(response.status === 401 ? "Sign in again to continue." : result.error);
  return result;
}

export function move<T>(items: T[], from: number, to: number) {
  const copy = [...items];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}
