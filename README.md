# Veraca.store Terminal — Local Running Guide

Welcome to the local development setup for the **Veraca.store Terminal**. Follow this guide to download, configure, and boot the application perfectly on your local machine.

---

## 🚀 Step-by-Step Local Setup

### 1. Prerequisites
Ensure you have the following installed on your machine:
* [Node.js](https://nodejs.org/) (Version 18 or higher recommended)
* [npm](https://www.npmjs.com/) (Node Package Manager, bundled with Node.js)

---

### 2. Local Environment Configuration
1. Clone or extract the project files into a folder on your drive.
2. Inside the root directory, copy `.env.example` and rename the copy to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Open the `.env` file in your favorite text editor (VS Code, Notepad, etc.) and customize your secrets:
   ```env
   # Secure Worker and Admin authenticate keys
   WORKER_PASSWORD="your_worker_secret"
   ADMIN_PASSWORD="your_admin_secret"
   ```
   *If these variables are omitted, the terminal will dynamically fallback to the default standard keys: `worker123` for employees and `admin123` for the administrator.*

---

### 3. Install Dependencies
Open your terminal inside the project root folder and run:
```bash
npm install
```
This downloads and caches all required modules including React 19, Express, Vite, Multer, TypeScript, and Tailwind CSS.

---

### 4. Direct Development Run
To boot the full-stack system in interactive development mode, run:
```bash
npm run dev
```
* **Engine Output:** The Express server will launch, compile Vite assets on-the-fly, and bind successfully.
* **Access Link:** Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

### 5. Production Build & Execution
To bundle and optimize the application for maximum production performance, issue:
```bash
# 1. Compile the React client and esbuild-bundle the backend server
npm run build

# 2. Fire up the compiled standalone bundle
npm start
```

---

## 🗄️ Understanding Storage & Databases

To guarantee absolute confidentiality and support local execution without heavy cloud dependencies, all assets are managed directly on your disk:

1. **Daily Spreadsheet Database (`db_services.json`)**:
   * **Location:** Located at the root of your project folder.
   * **Purpose:** Acts as a lightweight relational transactional database. Both client orders and worker payment ledger entries are saved as structured JSON objects.
   
2. **Customer Files & Mock Uploads (`/uploads/`)**:
   * **Location:** Stored in the `/uploads/` directory inside the project root.
   * **Purpose:** Any files dropped or submitted by customers through the order portal get safely transferred here using **Multer**. Name-collisions are auto-avoided by prepending unique cryptographic timestamps.

---

## 👑 Credentials Recap
* **Standard Employee Access:** `worker123` (or your configured `WORKER_PASSWORD`)
* **Standard Administrator Access:** `admin123` (or your configured `ADMIN_PASSWORD`)
