const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const WHATSAPP = import.meta.env.VITE_WHATSAPP || "2348000000000";
export const naira = (n) => "₦" + Number(n || 0).toLocaleString();
export const CITIES = {
  Warri: 1500,
  Lagos: 2000,
  "Port Harcourt": 1800,
  Abuja: 2500,
};
export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("wk_token");
  const res = await fetch(BASE + "/api" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(data.error || "Something went wrong. Try again.");
  return data;
}
