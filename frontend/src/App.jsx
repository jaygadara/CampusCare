
import { useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [page, setPage] = useState("student");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    location: "",
  });

  const [message, setMessage] = useState("");

  const [complaints, setComplaints] = useState([]);

  // Handle form input
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Submit complaint
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(
        "http://localhost:5000/api/complaints",
        formData
      );

      setMessage("Complaint submitted successfully!");

      setFormData({
        title: "",
        description: "",
        category: "",
        location: "",
      });

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to submit complaint. Please try again."
      );
    }
  };

  // Get complaints for Admin
  const getComplaints = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5000/api/complaints"
      );

      setComplaints(response.data);

    } catch (error) {
      setMessage("Unable to load complaints. Backend may not be ready.");
    }
  };

  // Change page
  const openAdmin = () => {
    setPage("admin");
    getComplaints();
  };

  return (
    <div className="app">

      <header className="header">
        <h1>CampusCare</h1>
        <p>College Complaint Management System</p>

        <nav>
          <button onClick={() => setPage("student")}>
            Student
          </button>

          <button onClick={openAdmin}>
            Admin / Committee
          </button>
        </nav>
      </header>

      <main className="container">

        {page === "student" ? (

          <section className="form-section">
            <h2>Register Your Complaint</h2>

            <form onSubmit={handleSubmit}>

              <label>Complaint Title</label>
              <input
                type="text"
                name="title"
                placeholder="Enter complaint title"
                value={formData.title}
                onChange={handleChange}
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                placeholder="Describe your problem"
                value={formData.description}
                onChange={handleChange}
                required
              />

              <label>Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>
                <option value="Electricity">Electricity</option>
                <option value="Water">Water</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Classroom">Classroom</option>
                <option value="Other">Other</option>
              </select>

              <label>Location</label>
              <input
                type="text"
                name="location"
                placeholder="Enter complaint location"
                value={formData.location}
                onChange={handleChange}
                required
              />

              <button type="submit">
                Submit Complaint
              </button>

            </form>

            {message && <p className="message">{message}</p>}
          </section>

        ) : (

          <section className="admin-section">
            <h2>Admin / Committee Dashboard</h2>

            <button onClick={getComplaints}>
              Refresh Complaints
            </button>

            {message && <p className="message">{message}</p>}

            {complaints.length === 0 ? (
              <p>No complaints available.</p>
            ) : (

              <div className="complaint-list">

                {complaints.map((complaint) => (
                  <div className="complaint-card" key={complaint._id}>

                    <h3>{complaint.title}</h3>

                    <p>{complaint.description}</p>

                    <p>
                      <strong>Category:</strong>{" "}
                      {complaint.category}
                    </p>

                    <p>
                      <strong>Location:</strong>{" "}
                      {complaint.location}
                    </p>

                    <p>
                      <strong>Status:</strong>{" "}
                      {complaint.status}
                    </p>

                  </div>
                ))}

              </div>
            )}

          </section>

        )}

      </main>

    </div>
  );
}

export default App;
  