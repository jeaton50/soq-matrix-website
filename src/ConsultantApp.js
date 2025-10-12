import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:4000/consultants";

export default function ConsultantApp() {
  const [consultants, setConsultants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState({
    firm: "",
    contact: "",
    email: "",
    phone: "",
    service: "",
    regions: "",
  });

  // Fetch all consultants on mount
  useEffect(() => {
    fetchConsultants();
  }, []);

  const fetchConsultants = async () => {
    setLoading(true);
    const res = await fetch(API_URL);
    const data = await res.json();
    setConsultants(data.sort((a, b) => a.firm.localeCompare(b.firm)));
    setLoading(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const openAddForm = () => {
    setEdit(null);
    setForm({
      firm: "",
      contact: "",
      email: "",
      phone: "",
      service: "",
      regions: "",
    });
    setShowForm(true);
  };

  const openEditForm = (consultant) => {
    setEdit(consultant);
    setForm({
      firm: consultant.firm,
      contact: consultant.contact,
      email: consultant.email,
      phone: consultant.phone,
      service: consultant.service,
      regions: consultant.regions ? consultant.regions.join(", ") : "",
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      regions: form.regions.split(",").map((r) => r.trim()).filter(Boolean),
    };
    if (edit) {
      await fetch(`${API_URL}/${edit.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    setShowForm(false);
    fetchConsultants();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this consultant?")) return;
    await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    fetchConsultants();
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ maxWidth: 700, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h2>Consultants Database</h2>
      <button onClick={openAddForm} style={{ marginBottom: 20 }}>Add Consultant</button>
      <table border={1} cellPadding={8} cellSpacing={0} width="100%">
        <thead>
          <tr>
            <th>Firm</th>
            <th>Contact</th>
            <th>Email</th>
            <th>Service</th>
            <th>Regions</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {consultants.map((c) => (
            <tr key={c.id}>
              <td>{c.firm}</td>
              <td>{c.contact}</td>
              <td>
                <a href={`mailto:${c.email}`}>{c.email}</a>
              </td>
              <td>{c.service}</td>
              <td>{Array.isArray(c.regions) ? c.regions.join(", ") : ""}</td>
              <td>
                <button onClick={() => openEditForm(c)}>Edit</button>{" "}
                <button onClick={() => handleDelete(c.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {showForm && (
        <div style={{
          position: "fixed", left: 0, top: 0, width: "100vw", height: "100vh",
          background: "rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          <form
            style={{ background: "#fff", padding: 24, borderRadius: 8, minWidth: 300 }}
            onSubmit={handleSubmit}
          >
            <h3>{edit ? "Edit" : "Add"} Consultant</h3>
            <div>
              <label>Firm: <input name="firm" value={form.firm} onChange={handleChange} required /></label>
            </div>
            <div>
              <label>Contact: <input name="contact" value={form.contact} onChange={handleChange} required /></label>
            </div>
            <div>
              <label>Email: <input name="email" value={form.email} onChange={handleChange} required /></label>
            </div>
            <div>
              <label>Phone: <input name="phone" value={form.phone} onChange={handleChange} /></label>
            </div>
            <div>
              <label>Service: <input name="service" value={form.service} onChange={handleChange} required /></label>
            </div>
            <div>
              <label>
                Regions (comma separated):<br />
                <input name="regions" value={form.regions} onChange={handleChange} />
              </label>
            </div>
            <div style={{ marginTop: 10 }}>
              <button type="submit">{edit ? "Update" : "Add"}</button>{" "}
              <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
