
import { useState } from "react";
import axios from "axios";
import "./App.css";

const API_URL = "/api/complaints";

const DEFAULT_CATEGORIES = [
  "Electricity",
  "Water",
  "Cleaning",
  "Classroom",
  "Other",
];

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

  const [categories, setCategories] = useState(() => {
    try {
      const savedCategories = localStorage.getItem("categories");

      if (savedCategories) {
        const parsed = JSON.parse(savedCategories);

        if (Array.isArray(parsed)) {
          return parsed;
        }
      }

      return DEFAULT_CATEGORIES;
    } catch {
      return DEFAULT_CATEGORIES;
    }
  });

  const [newCategory, setNewCategory] = useState("");
  const [categoryMessage, setCategoryMessage] = useState("");

  const addCategory = (e) => {
    e.preventDefault();

    const category = newCategory.trim();

    if (!category) {
      setCategoryMessage("Please enter a category name.");
      return;
    }

    const exists = categories.some(
      (item) => item.toLowerCase() === category.toLowerCase()
    );

    if (exists) {
      setCategoryMessage("Category already exists.");
      return;
    }

    const updatedCategories = [...categories, category];

    try {
      localStorage.setItem(
        "categories",
        JSON.stringify(updatedCategories)
      );

      setCategories(updatedCategories);
      setNewCategory("");
      setCategoryMessage("Category added successfully!");
    } catch {
      setCategoryMessage("Unable to save category.");
    }
  };

  
  const removeCategory = (categoryToRemove) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove "${categoryToRemove}"?`
    );

    if (!confirmed) return;

    const updatedCategories = categories.filter(
      (category) => category !== categoryToRemove
    );

    try {
      localStorage.setItem(
        "categories",
        JSON.stringify(updatedCategories)
      );

      setCategories(updatedCategories);

      if (formData.category === categoryToRemove) {
        setFormData((prev) => ({
          ...prev,
          category: "",
        }));
      }

      setCategoryMessage("Category removed successfully!");
    } catch {
      setCategoryMessage("Unable to remove category.");
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      await axios.post(API_URL, formData);

      setMessage("Complaint submitted successfully!");

      setFormData({
        title: "",
        description: "",
        category: "",
        location: "",
      });
    } catch (error) {
      console.error("Submission error:", error);

      setMessage(
        error.response?.data?.message ||
          "Unable to submit complaint. Please try again."
      );
    }
  };

  const getComplaints = async () => {
    setMessage("");

    try {
      const response = await axios.get(API_URL);
      setComplaints(response.data);
    } catch (error) {
      console.error("Fetching error:", error);

      setMessage(
        "Unable to load complaints. Backend may not be ready."
      );
    }
  };

  const openStudent = () => {
    setPage("student");
    setMessage("");
  };

  const openAdmin = () => {
    setPage("admin");
    setMessage("");
    setCategoryMessage("");
    getComplaints();
  };

  return (
    <div className="app">
      <header className="header">
        <h1>CampusCare</h1>

        <p>College Complaint Management System</p>

        <nav>
          <button
            className={page === "student" ? "active" : ""}
            onClick={openStudent}
          >
            Student
          </button>

          <button
            className={page === "admin" ? "active" : ""}
            onClick={openAdmin}
          >
            Admin / Committee
          </button>
        </nav>
      </header>

      <main className="container">
        {page === "student" ? (
          <section className="form-section">
            <h2>Register Your Complaint</h2>

            <form onSubmit={handleSubmit}>
              <label htmlFor="title">Complaint Title</label>

              <input
                id="title"
                type="text"
                name="title"
                placeholder="Enter complaint title"
                value={formData.title}
                onChange={handleChange}
                required
              />

              <label htmlFor="description">Description</label>

              <textarea
                id="description"
                name="description"
                placeholder="Describe your problem"
                value={formData.description}
                onChange={handleChange}
                required
              />

              <label htmlFor="category">Category</label>

              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              {categories.length === 0 && (
                <p className="empty-message">
                  No categories available. Contact the admin.
                </p>
              )}

              <label htmlFor="location">Location</label>

              <input
                id="location"
                type="text"
                name="location"
                placeholder="Enter complaint location"
                value={formData.location}
                onChange={handleChange}
                required
              />

              <button
                type="submit"
                disabled={categories.length === 0}
              >
                Submit Complaint
              </button>
            </form>

            {message && (
              <p className="message" role="status">
                {message}
              </p>
            )}
          </section>
        ) : (
          <section className="admin-section">
            <h2>Admin / Committee Dashboard</h2>

            {/* Category Management */}

            <div className="category-section">
              <h3>Manage Categories</h3>

              <form onSubmit={addCategory}>
                <input
                  type="text"
                  placeholder="Enter new category"
                  aria-label="New category name"
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value)
                  }
                  required
                />

                <button type="submit">
                  Add Category
                </button>
              </form>

              {categoryMessage && (
                <p className="message" role="status">
                  {categoryMessage}
                </p>
              )}

              <h4>
                Available Categories ({categories.length})
              </h4>

              {categories.length === 0 ? (
                <p className="empty-message">
                  No categories available.
                </p>
              ) : (
                <div className="category-list">
                  {categories.map((category) => (
                    <span
                      className="category-item"
                      key={category}
                    >
                      {category}

                      <button
                        type="button"
                        className="remove-category"
                        onClick={() => removeCategory(category)}
                        title={`Remove ${category}`}
                        aria-label={`Remove ${category}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Complaint Management */}

            <div className="complaint-header">
              <h3>
                Registered Complaints ({complaints.length})
              </h3>

              <button onClick={getComplaints}>
                Refresh Complaints
              </button>
            </div>

            {message && (
              <p className="message" role="status">
                {message}
              </p>
            )}

            {complaints.length === 0 ? (
              <p className="empty-message">
                No complaints available.
              </p>
            ) : (
              <div className="complaint-list">
                {complaints.map((complaint) => (
                  <div
                    className="complaint-card"
                    key={complaint._id}
                  >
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

                      <span
                        className={`status ${(
                          complaint.status || "Pending"
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {complaint.status || "Pending"}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <p>CampusCare | College Complaint Management System</p>
      </footer>
    </div>
  );
}

export default App;
