import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import LoginPage from "./pages/LoginPage.jsx";

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [notesError, setNotesError] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteFormMessage, setNoteFormMessage] = useState("");
  const [noteFormError, setNoteFormError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [dashboardMessage, setDashboardMessage] = useState("");
  const [dashboardError, setDashboardError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      return;
    }

    async function loadCurrentUser() {
      try {
        const response = await fetch("http://localhost:3000/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          localStorage.removeItem("token");
          return;
        }

        const data = await response.json();
        setUser(data.user);
      } catch (error) {
        console.error("Could not restore user:", error.message);
      } finally {
        setCheckingAuth(false);
      }
    }

    loadCurrentUser();
  }, []);
useEffect(() => {
  if (!user) {
    return;
  }

  const token = localStorage.getItem("token");

  async function loadNotes() {
    try {
      setNotesError("");

      const response = await fetch("http://localhost:3000/api/notes", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load notes");
      }

      setNotes(data.notes);
    } catch (error) {
      setNotesError(error.message);
    } finally {
      setNotesLoading(false);
    }
  }

  loadNotes();
}, [user]);


  function handleLogin(userData, token) {
    localStorage.setItem("token", token);
    setNotes([]);
    setNotesError("");
    setNotesLoading(true);
    setUser(userData);
  }

  async function handleCreateNote(event) {
    event.preventDefault();

    setSavingNote(true);
    setNoteFormMessage("");
    setNoteFormError("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch("http://localhost:3000/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          content: newContent.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not create note");
      }

      setNotes((currentNotes) => [data.note, ...currentNotes]);
      setNewTitle("");
      setNewContent("");
      setNoteFormMessage("Note created successfully");
    } catch (error) {
      setNoteFormError(error.message);
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDeleteNote(note) {
    const confirmed = window.confirm(
      `Delete "${note.title}"? This cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(note.id);
    setDashboardMessage("");
    setDashboardError("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:3000/api/notes/${note.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete note");
      }

      setNotes((currentNotes) =>
        currentNotes.filter((currentNote) => currentNote.id !== note.id),
      );

      setDashboardMessage("Note deleted successfully");
    } catch (error) {
      setDashboardError(error.message);
    } finally {
      setDeletingId(null);
    }
  }

  function startEditing(note) {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setDashboardMessage("");
    setDashboardError("");
  }

  function cancelEditing() {
    setEditingId(null);
    setEditTitle("");
    setEditContent("");
  }

  async function handleUpdateNote(event, noteId) {
    event.preventDefault();

    setUpdatingId(noteId);
    setDashboardMessage("");
    setDashboardError("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:3000/api/notes/${noteId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: editTitle.trim(),
            content: editContent.trim(),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update note");
      }

      setNotes((currentNotes) =>
        currentNotes.map((note) => (note.id === noteId ? data.note : note)),
      );

      cancelEditing();
      setDashboardMessage("Note updated successfully");
    } catch (error) {
      setDashboardError(error.message);
    } finally {
      setUpdatingId(null);
    }
  }


  function handleLogout() {
    localStorage.removeItem("token");
    setUser(null);
    setNotes([]);
    setNotesError("");
    setNotesLoading(true);
    setNewTitle("");
    setNewContent("");
    setNoteFormMessage("");
    setNoteFormError("");
    setDashboardMessage("");
    setDashboardError("");
    setDeletingId(null);
    setEditingId(null);
    setEditTitle("");
    setEditContent("");
    setUpdatingId(null);
  }
  if (checkingAuth) {
    return (
      <main className="app-shell min-vh-100 d-flex align-items-center justify-content-center">
        <div className="text-center" role="status" aria-live="polite">
          <div className="spinner-border text-primary mb-3" aria-hidden="true" />
          <p className="mb-0 text-body-secondary">Checking session...</p>
        </div>
      </main>
    );
  }

  const notesPage = (
    <main className="app-shell min-vh-100 py-4">
      <div className="container">
        <nav className="navbar bg-white border rounded-4 shadow-sm px-3 px-md-4">
          <div className="container-fluid px-0 gap-3">
            <span className="navbar-brand fw-bold mb-0">Private Notes</span>
            <div className="d-flex align-items-center gap-3 ms-auto">
              <span className="d-none d-sm-inline text-body-secondary small">
                {user?.email}
              </span>
              <button
                className="btn btn-outline-danger"
                type="button"
                onClick={handleLogout}
              >
                Log out
              </button>
            </div>
          </div>
        </nav>

        <section className="card notes-card border-0 shadow-sm mt-4">
          <div className="card-body p-4 p-md-5">
            <p className="text-primary fw-semibold mb-2">YOUR WORKSPACE</p>
            <h1 className="h3 fw-bold mb-2">Welcome, {user?.name}</h1>
            <p className="text-body-secondary mb-4">
              Your private notes will appear here.
            </p>
            <form className="row g-3" onSubmit={handleCreateNote}>
              <div className="col-12">
                <label className="form-label fw-semibold" htmlFor="note-title">
                  Title
                </label>
                <input
                  className="form-control"
                  id="note-title"
                  type="text"
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  maxLength={150}
                  required
                />
              </div>

              <div className="col-12">
                <label
                  className="form-label fw-semibold"
                  htmlFor="note-content"
                >
                  Content
                </label>
                <textarea
                  className="form-control"
                  id="note-content"
                  value={newContent}
                  onChange={(event) => setNewContent(event.target.value)}
                  rows="4"
                  required
                />
              </div>

              <div className="col-12">
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={savingNote}
                >
                  {savingNote ? "Saving note..." : "Create note"}
                </button>
              </div>

              {noteFormError && (
                <div className="col-12">
                  <p className="alert alert-danger mb-0" role="alert">
                    {noteFormError}
                  </p>
                </div>
              )}

              {noteFormMessage && (
                <div className="col-12">
                  <p className="alert alert-success mb-0" role="status">
                    {noteFormMessage}
                  </p>
                </div>
              )}
            </form>

            <hr className="my-4" />
            {dashboardError && (
              <div className="alert alert-danger" role="alert">
                {dashboardError}
              </div>
            )}

            {dashboardMessage && (
              <div className="alert alert-success" role="status">
                {dashboardMessage}
              </div>
            )}
            {notesLoading ? (
              <div
                className="text-center py-4"
                role="status"
                aria-live="polite"
              >
                <div
                  className="spinner-border text-primary mb-3"
                  aria-hidden="true"
                />
                <p className="text-body-secondary mb-0">
                  Loading your notes...
                </p>
              </div>
            ) : notesError ? (
              <div className="alert alert-danger" role="alert">
                {notesError}
              </div>
            ) : notes.length === 0 ? (
              <div className="empty-state border rounded-4 p-4 text-center">
                <h2 className="h5">No notes yet</h2>
                <p className="text-body-secondary mb-0">
                  Create your first private note.
                </p>
              </div>
            ) : (
              <div className="row g-3">
                {notes.map((note) => (
                  <div className="col-12 col-md-6" key={note.id}>
                    <article className="card h-100 border">
                      <div className="card-body">
                        {editingId === note.id ? (
                          <form
                            className="d-grid gap-3"
                            onSubmit={(event) =>
                              handleUpdateNote(event, note.id)
                            }
                          >
                            <div>
                              <label
                                className="form-label fw-semibold"
                                htmlFor={`edit-title-${note.id}`}
                              >
                                Title
                              </label>
                              <input
                                className="form-control"
                                id={`edit-title-${note.id}`}
                                type="text"
                                value={editTitle}
                                onChange={(event) =>
                                  setEditTitle(event.target.value)
                                }
                                maxLength={150}
                                required
                              />
                            </div>

                            <div>
                              <label
                                className="form-label fw-semibold"
                                htmlFor={`edit-content-${note.id}`}
                              >
                                Content
                              </label>
                              <textarea
                                className="form-control"
                                id={`edit-content-${note.id}`}
                                value={editContent}
                                onChange={(event) =>
                                  setEditContent(event.target.value)
                                }
                                rows="4"
                                required
                              />
                            </div>

                            <div className="d-flex flex-wrap gap-2">
                              <button
                                className="btn btn-primary"
                                type="submit"
                                disabled={updatingId === note.id}
                              >
                                {updatingId === note.id
                                  ? "Saving..."
                                  : "Save changes"}
                              </button>

                              <button
                                className="btn btn-outline-secondary"
                                type="button"
                                onClick={cancelEditing}
                                disabled={updatingId === note.id}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <h2 className="h5">{note.title}</h2>

                            <p className="text-body-secondary text-break mb-3">
                              {note.content}
                            </p>

                            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                              <small className="text-body-secondary">
                                {new Date(note.updated_at).toLocaleDateString()}
                              </small>

                              <div className="d-flex gap-2">
                                <button
                                  className="btn btn-outline-primary btn-sm"
                                  type="button"
                                  onClick={() => startEditing(note)}
                                >
                                  Edit
                                </button>

                                <button
                                  className="btn btn-outline-danger btn-sm"
                                  type="button"
                                  onClick={() => handleDeleteNote(note)}
                                  disabled={deletingId === note.id}
                                >
                                  {deletingId === note.id
                                    ? "Deleting..."
                                    : "Delete"}
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );

  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? <Navigate to="/notes" replace /> : <LoginPage onLogin={handleLogin} />
        }
      />

      <Route
        path="/notes"
        element={user ? notesPage : <Navigate to="/login" replace />}
      />

      <Route
        path="*"
        element={<Navigate to={user ? "/notes" : "/login"} replace />}
      />
    </Routes>
  );
}

export default App;
