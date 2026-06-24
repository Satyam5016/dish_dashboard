const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(
  /\/$/,
  "",
);

async function readResponse(response) {
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail || `Request failed (${response.status})`);
  }
  return response.json();
}

export async function fetchDishes() {
  const response = await fetch(`${API_URL}/api/dishes`);
  return readResponse(response);
}

export async function toggleDish(dishId) {
  const response = await fetch(
    `${API_URL}/api/dishes/${encodeURIComponent(dishId)}/toggle`,
    { method: "PATCH" },
  );
  return readResponse(response);
}

export function createDishEventSource() {
  return new EventSource(`${API_URL}/api/dishes/stream`);
}
