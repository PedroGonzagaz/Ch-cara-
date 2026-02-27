import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("bookings.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    startDate TEXT NOT NULL,
    endDate TEXT NOT NULL,
    customerName TEXT,
    notes TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Auth Route
  app.post("/api/auth", (req, res) => {
    const { password } = req.body;
    const adminPassword = process.env.ADMIN_PASSWORD || "202431holiday";
    
    if (password === adminPassword) {
      res.json({ success: true });
    } else {
      res.status(401).json({ error: "Senha incorreta" });
    }
  });

  // API Routes
  app.get("/api/bookings", (req, res) => {
    try {
      const bookings = db.prepare("SELECT * FROM bookings ORDER BY startDate ASC").all();
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.post("/api/bookings", (req, res) => {
    const { startDate, endDate, customerName, notes } = req.body;
    if (!startDate || !endDate) {
      return res.status(400).json({ error: "Datas de início e fim são obrigatórias" });
    }

    if (new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({ error: "A data de fim não pode ser anterior à data de início" });
    }

    try {
      // Check for overlaps
      const overlap = db.prepare(`
        SELECT COUNT(*) as count FROM bookings 
        WHERE (startDate <= ? AND endDate >= ?)
      `).get(endDate, startDate) as { count: number };

      if (overlap.count > 0) {
        return res.status(400).json({ error: "Já existe uma reserva para este período" });
      }

      const info = db.prepare(
        "INSERT INTO bookings (startDate, endDate, customerName, notes) VALUES (?, ?, ?, ?)"
      ).run(startDate, endDate, customerName, notes);
      res.json({ id: info.lastInsertRowid, startDate, endDate, customerName, notes });
    } catch (error) {
      console.error("Error creating booking:", error);
      res.status(500).json({ error: "Falha ao criar reserva" });
    }
  });

  app.delete("/api/bookings/:id", (req, res) => {
    const { id } = req.params;
    console.log(`Attempting to delete booking with ID: ${id}`);
    try {
      const result = db.prepare("DELETE FROM bookings WHERE id = ?").run(id);
      if (result.changes > 0) {
        console.log(`Successfully deleted booking with ID: ${id}`);
        res.json({ success: true });
      } else {
        console.warn(`No booking found with ID: ${id}`);
        res.status(404).json({ error: "Reserva não encontrada" });
      }
    } catch (error) {
      console.error(`Error deleting booking with ID: ${id}:`, error);
      res.status(500).json({ error: "Erro interno ao excluir reserva" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
