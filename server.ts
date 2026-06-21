/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { createServer as createViteServer } from "vite";
import { ClientOrder, WorkerLogEntry } from "./src/types";

// Constant Passwords loadable securely from environment variables
const WORKER_PASSWORD = process.env.WORKER_PASSWORD || "worker123";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

const PORT = 3000;
const DATA_FILE = path.join(process.cwd(), "db_services.json");
const UPLOAD_DIR = path.join(process.cwd(), "uploads");

// Ensure required directories and databases exist
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Initial structure for local JSON database
const defaultData = {
  orders: [] as ClientOrder[],
  logs: [] as WorkerLogEntry[],
};

function readDB() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
      return defaultData;
    }
    const content = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    console.error("Database read error, resetting database:", error);
    return defaultData;
  }
}

function writeDB(data: typeof defaultData) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Database write error:", error);
  }
}

const app = express();
app.use(express.json());

// Set up secure file storage using multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // Escape filename and add timestamp to avoid collisions
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, "_");
    cb(null, `${Date.now()}_${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // Max 50MB file
});

// Serve uploaded files statically with download support
app.use("/api/uploads", (req, res, next) => {
  // Simple auth check could be here, but let's allow downloading files directly via link
  next();
}, express.static(UPLOAD_DIR));

// === API ROUTES ===

// Simple Healthcheck
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", time: new Date().toISOString() });
});

// Authentication Endpoint
app.post("/api/auth/login", (req, res) => {
  const { password } = req.body;
  
  if (!password) {
    res.status(400).json({ error: "Password is required" });
    return;
  }

  if (password === ADMIN_PASSWORD) {
    res.json({ success: true, role: "admin", token: "admin-session-token" });
    return;
  } else if (password === WORKER_PASSWORD) {
    res.json({ success: true, role: "worker", token: "worker-session-token" });
    return;
  } else {
    res.status(401).json({ error: "Incorrect password" });
    return;
  }
});

// Client placing an order (with optional file upload)
app.post("/api/client/orders", upload.single("file"), (req, res) => {
  try {
    const { clientName, clientContact, serviceType, description } = req.body;

    if (!clientName || !serviceType) {
      res.status(400).json({ error: "Client Name and Service Type are required" });
      return;
    }

    const file = req.file;
    const db = readDB();

    const newOrder: ClientOrder = {
      id: "ord_" + Math.random().toString(36).substr(2, 9),
      clientName: clientName.trim(),
      clientContact: (clientContact || "").trim(),
      serviceType: serviceType,
      description: (description || "").trim(),
      fileName: file ? file.filename : "",
      originalFileName: file ? file.originalname : "",
      fileUrl: file ? `/api/uploads/${file.filename}` : "",
      fileType: file ? file.mimetype : "",
      fileSize: file ? file.size : 0,
      status: "Pending",
      notes: "",
      priceLogged: 0,
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(newOrder);
    writeDB(db);

    res.status(201).json({ success: true, order: newOrder });
  } catch (error) {
    console.error("Order placing error:", error);
    res.status(500).json({ error: "Could not create order" });
  }
});

// Middleware to authorize server endpoints
function authenticateRequest(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader === "admin-session-token" || authHeader === "worker-session-token") {
    next();
  } else {
    res.status(403).json({ error: "Access denied. Please log in." });
  }
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader === "admin-session-token") {
    next();
  } else {
    res.status(403).json({ error: "Admin access required." });
  }
}

// Get all orders (Authorized)
app.get("/api/orders", authenticateRequest, (req, res) => {
  const db = readDB();
  res.json(db.orders);
});

// Update order status/notes/priceLogged (Authorized)
app.put("/api/orders/:id", authenticateRequest, (req, res) => {
  const { id } = req.params;
  const { status, notes, priceLogged } = req.body;

  const db = readDB();
  const orderIndex = db.orders.findIndex((o: ClientOrder) => o.id === id);

  if (orderIndex === -1) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const order = db.orders[orderIndex];
  if (status) order.status = status;
  if (notes !== undefined) order.notes = notes;
  if (priceLogged !== undefined) order.priceLogged = Number(priceLogged);

  db.orders[orderIndex] = order;
  writeDB(db);

  res.json({ success: true, order });
});

// Delete order (Admin only)
app.delete("/api/orders/:id", requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = readDB();
  
  const order = db.orders.find((o: ClientOrder) => o.id === id);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  // Delete attached file if it exists
  if (order.fileName) {
    const filePath = path.join(UPLOAD_DIR, order.fileName);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.error("Failed to delete local file:", err);
      }
    }
  }

  db.orders = db.orders.filter((o: ClientOrder) => o.id !== id);
  writeDB(db);

  res.json({ success: true, message: "Order and file deleted" });
});

// Get worker daily sheet logs (Authorized)
app.get("/api/logs", authenticateRequest, (req, res) => {
  const db = readDB();
  res.json(db.logs);
});

// Log a worker entry (Authorized)
app.post("/api/logs", authenticateRequest, (req, res) => {
  const { workerName, clientName, amount, workDescription, category, date } = req.body;

  if (!workerName || !amount || !workDescription) {
    res.status(400).json({ error: "Worker Name, Amount, and Work Description are required" });
    return;
  }

  const db = readDB();
  const newLog: WorkerLogEntry = {
    id: "log_" + Math.random().toString(36).substr(2, 9),
    workerName: workerName.trim(),
    clientName: (clientName || "General Walk-in").trim(),
    amount: Number(amount),
    workDescription: workDescription.trim(),
    category: category || "Printing",
    date: date || new Date().toISOString().split("T")[0],
    createdAt: new Date().toISOString(),
  };

  db.logs.unshift(newLog);
  writeDB(db);

  res.status(201).json({ success: true, log: newLog });
});

// Delete worker log (Admin only)
app.delete("/api/logs/:id", requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = readDB();

  db.logs = db.logs.filter((l: WorkerLogEntry) => l.id !== id);
  writeDB(db);

  res.json({ success: true, message: "Log entry deleted" });
});

// Admin Stats
app.get("/api/admin/stats", requireAdmin, (req, res) => {
  const db = readDB();
  
  const totalRevenue = db.logs.reduce((sum: number, log: WorkerLogEntry) => sum + log.amount, 0);
  const ordersCount = db.orders.length;
  const pendingOrders = db.orders.filter((o: ClientOrder) => o.status === "Pending").length;
  const logsCount = db.logs.length;

  // Breakdown of earnings by worker
  const workerBreakdown: Record<string, number> = {};
  db.logs.forEach((log: WorkerLogEntry) => {
    workerBreakdown[log.workerName] = (workerBreakdown[log.workerName] || 0) + log.amount;
  });

  // Breakdown of log entries by category
  const categoryBreakdown: Record<string, number> = {};
  db.logs.forEach((log: WorkerLogEntry) => {
    categoryBreakdown[log.category] = (categoryBreakdown[log.category] || 0) + log.amount;
  });

  // Last 7 days financial logs summary
  const last7Days: Record<string, number> = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    last7Days[dateStr] = 0;
  }

  db.logs.forEach((log: WorkerLogEntry) => {
    if (last7Days[log.date] !== undefined) {
      last7Days[log.date] += log.amount;
    }
  });

  res.json({
    stats: {
      totalRevenue,
      ordersCount,
      pendingOrders,
      logsCount,
    },
    workerBreakdown,
    categoryBreakdown,
    last7Days,
  });
});

// Direct link or quick download wrapper of file
app.get("/api/download/:fileName", (req, res) => {
  const { fileName } = req.params;
  const filePath = path.join(UPLOAD_DIR, fileName);

  if (!fs.existsSync(filePath)) {
    res.status(404).send("File not found");
    return;
  }

  res.download(filePath);
});

// === MIDDLEWARE FOR INTEGRATED DEV SERVER & PRODUCTION ===

async function startServer() {
  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Veraca Store server running at http://localhost:${PORT}`);
  });
}

startServer();
