const API_BASE_URL = 'http://localhost:4000';

export async function getHealth() {
  const res = await fetch(`${API_BASE_URL}/v1/health`);
  return res.json();
}
