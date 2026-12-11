import express from "express";
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "./db.js";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Authentication token required",
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
}

app.get("/api/health", (req, res) => {
  res.json({ message: "Private Notes API is running" });
});


app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");

    res.json({
      message: "Database connected",
      time: result.rows[0].current_time,
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Database connection failed" });
  }
});
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email, and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email],
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        message: "Email is already registered",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash],
    );

    res.status(201).json({
      message: "Signup successful",
      user: result.rows[0],
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Signup failed" });
  }
});


app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const result = await pool.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const user = result.rows[0];

    const passwordMatches = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Login failed" });
  }
});

app.get("/api/auth/me", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, created_at
       FROM users
       WHERE id = $1`,
      [req.userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not get current user" });
  }
});


app.post("/api/notes", authenticateToken, async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({
        message: "Title and content are required",
      });
    }

    const result = await pool.query(
      `INSERT INTO notes (user_id, title, content)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, title, content, created_at, updated_at`,
      [req.userId, title.trim(), content.trim()],
    );

    res.status(201).json({
      message: "Note created",
      note: result.rows[0],
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not create note" });
  }
});

app.get("/api/notes", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, user_id, title, content, created_at, updated_at
       FROM notes
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.userId],
    );

    res.json({
      notes: result.rows,
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not get notes" });
  }
});

app.get("/api/notes/:id", authenticateToken, async (req, res) => {
  try {
    const noteId = Number(req.params.id);

    if (!Number.isInteger(noteId)) {
      return res.status(400).json({
        message: "Invalid note ID",
      });
    }

    const result = await pool.query(
      `SELECT id, user_id, title, content, created_at, updated_at
       FROM notes
       WHERE id = $1`,
      [noteId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    const note = result.rows[0];

    if (note.user_id !== req.userId) {
      return res.status(403).json({
        message: "You do not own this note",
      });
    }

    res.json({ note });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      message: "Could not get note",
    });
  }
});

app.put("/api/notes/:id", authenticateToken, async (req, res) => {
  try {
    const noteId = Number(req.params.id);
    const { title, content } = req.body;

    if (!Number.isInteger(noteId)) {
      return res.status(400).json({
        message: "Invalid note ID",
      });
    }

    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({
        message: "Title and content are required",
      });
    }

    const ownerResult = await pool.query(
      "SELECT user_id FROM notes WHERE id = $1",
      [noteId],
    );

    if (ownerResult.rows.length === 0) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    if (ownerResult.rows[0].user_id !== req.userId) {
      return res.status(403).json({
        message: "You do not own this note",
      });
    }

    const result = await pool.query(
      `UPDATE notes
       SET title = $1,
           content = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, user_id, title, content, created_at, updated_at`,
      [title.trim(), content.trim(), noteId],
    );

    res.json({
      message: "Note updated",
      note: result.rows[0],
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      message: "Could not update note",
    });
  }
});

app.delete("/api/notes/:id", authenticateToken, async (req, res) => {
  try {
    const noteId = Number(req.params.id);

    if (!Number.isInteger(noteId)) {
      return res.status(400).json({
        message: "Invalid note ID",
      });
    }

    const ownerResult = await pool.query(
      "SELECT user_id FROM notes WHERE id = $1",
      [noteId],
    );

    if (ownerResult.rows.length === 0) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    if (ownerResult.rows[0].user_id !== req.userId) {
      return res.status(403).json({
        message: "You do not own this note",
      });
    }

    await pool.query("DELETE FROM notes WHERE id = $1", [noteId]);

    res.json({
      message: "Note deleted",
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      message: "Could not delete note",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
