const API_URL = process.env.REACT_APP_API_URL || "https://consultant-backend-production.up.railway.app/api";

export async function getConsultants() {
  const res = await fetch(`${API_URL}/consultants`);
  if (!res.ok) throw new Error("Failed to fetch consultants");
  return res.json();
}

// ...other functions unchanged


export async function addConsultant(data) {
  const res = await fetch(`${API_URL}/consultants`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to add consultant");
  return res.json();
}

export async function updateConsultant(id, data) {
  const res = await fetch(`${API_URL}/consultants/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to update consultant");
  return res.json();
}

export async function deleteConsultant(id) {
  const res = await fetch(`${API_URL}/consultants/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete consultant");
  return res.json();
}
