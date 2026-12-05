/* ==========================================================================
   وَرَق (WARAQ.DB) — Real SQLite Backend Server (Zero Dependencies)
   Uses Node.js built-in node:sqlite (DatabaseSync) + ACID Transactions
   ========================================================================== */

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const PORT = Number(process.env.PORT || 3000);
const HOST = "127.0.0.1";
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const DB_PATH = path.join(DATA_DIR, "waraq.db");
const AUDIT_PATH = path.join(DATA_DIR, "sql_audit.log");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA foreign_keys = ON;");

// ---------------- Schema Initialization (3NF) ----------------
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      category_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS publishers (
      publisher_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      contact_person TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS employees (
      employee_id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('Manager', 'Salesperson', 'Cashier')),
      phone TEXT NOT NULL UNIQUE,
      hire_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS books (
      book_id INTEGER PRIMARY KEY AUTOINCREMENT,
      isbn TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      publisher_id INTEGER NOT NULL,
      publish_year INTEGER CHECK (publish_year >= 1900 AND publish_year <= 2100),
      edition TEXT DEFAULT 'الطبعة 1',
      unit_price REAL NOT NULL CHECK (unit_price > 0),
      cost_price REAL NOT NULL CHECK (cost_price > 0),
      stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
      min_stock_level INTEGER NOT NULL DEFAULT 5 CHECK (min_stock_level >= 0),
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT ON UPDATE CASCADE,
      FOREIGN KEY (publisher_id) REFERENCES publishers(publisher_id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customers (
      customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      loyalty_points INTEGER NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS invoices (
      invoice_id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER NULL,
      employee_id INTEGER NOT NULL,
      invoice_date TEXT DEFAULT (datetime('now', 'localtime')),
      subtotal REAL NOT NULL CHECK (subtotal >= 0),
      discount_percent REAL NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
      tax_amount REAL NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
      total_amount REAL NOT NULL CHECK (total_amount >= 0),
      payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'Card', 'Wallet')),
      status TEXT NOT NULL DEFAULT 'Completed' CHECK (status IN ('Completed', 'Refunded')),
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL ON UPDATE CASCADE,
      FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      book_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price REAL NOT NULL CHECK (unit_price > 0),
      line_total REAL NOT NULL CHECK (line_total >= 0),
      UNIQUE (invoice_id, book_id),
      FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (book_id) REFERENCES books(book_id) ON DELETE RESTRICT ON UPDATE CASCADE
    );
  `);
}

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) AS cnt FROM categories").get().cnt;
  if (count > 0) return;

  db.exec("BEGIN IMMEDIATE;");
  try {
    const insCat = db.prepare("INSERT INTO categories (name, description) VALUES (?, ?)");
    [
      ["الأدب والروايات", "الروايات العربية والعالمية والمجموعات القصصية"],
      ["علوم الحاسب والبرمجة", "قواعد البيانات، الخوارزميات، وهندسة البرمجيات"],
      ["التاريخ والحضارة", "كتب التاريخ الإسلامي والعالمي والسير"],
      ["التنمية وإدارة الأعمال", "ريادة الأعمال، القيادة، والإنتاجية"],
      ["العلوم والرياضيات", "الفيزياء، الفلك، والرياضيات التطبيقية"],
      ["كتب الأطفال والناشئة", "قصص تعليمية وموسوعات مصورة للنشء"]
    ].forEach(r => insCat.run(...r));

    const insPub = db.prepare("INSERT INTO publishers (name, contact_person, phone, email, address) VALUES (?, ?, ?, ?, ?)");
    [
      ["دار الشروق", "طارق المنشاوي", "01011223344", "sales@shorouk.eg", "مدينة نصر، القاهرة"],
      ["عصير الكتب للنشر", "سلمى عبد الرحمن", "01122334455", "orders@aseeralkotob.eg", "الدقي، الجيزة"],
      ["O'Reilly & Pearson Tech", "كريم نبيل", "01233445566", "dist@techbooks.eg", "المعادي، القاهرة"],
      ["دار التنوير", "ياسمين فؤاد", "01544556677", "info@tanweer.eg", "وسط البلد، القاهرة"]
    ].forEach(r => insPub.run(...r));

    const insEmp = db.prepare("INSERT INTO employees (full_name, role, phone, hire_date) VALUES (?, ?, ?, ?)");
    [
      ["أ. محمد أبو السيد", "Manager", "01000111222", "2024-03-01"],
      ["سارة محمود", "Salesperson", "01000333444", "2025-01-15"],
      ["عمر حسن", "Cashier", "01000555666", "2025-06-10"]
    ].forEach(r => insEmp.run(...r));

    const insCust = db.prepare("INSERT INTO customers (full_name, phone, email, address, loyalty_points) VALUES (?, ?, ?, ?, ?)");
    [
      ["محمود حواس", "01098765432", "mahmoud@mail.com", "القاهرة الجديدة", 145],
      ["ندى أحمد علي", "01187654321", "nada@mail.com", "المهندسين، الجيزة", 90],
      ["خالد سعيد مصطفى", "01276543210", "", "سموحة، الإسكندرية", 35],
      ["ريم حسن إبراهيم", "01565432109", "reem@mail.com", "الزمالك، القاهرة", 220]
    ].forEach(r => insCust.run(...r));

    const insBook = db.prepare(`
      INSERT INTO books (isbn, title, author, category_id, publisher_id, publish_year, edition, unit_price, cost_price, stock_qty, min_stock_level)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    [
      ["978-977-09-3411-1", "ثلاثية غرناطة", "رضوى عاشور", 1, 1, 2018, "الطبعة 12", 240, 165, 28, 8],
      ["978-0-13-397077-7", "Fundamentals of Database Systems", "Elmasri & Navathe", 2, 3, 2016, "7th Ed", 680, 510, 14, 5],
      ["978-977-85-4120-5", "أرض زيكولا", "عمرو عبد الحميد", 1, 2, 2020, "الطبعة 20", 135, 90, 4, 10],
      ["978-1-49-195035-7", "Designing Data-Intensive Applications", "Martin Kleppmann", 2, 3, 2017, "1st Ed", 750, 560, 11, 4],
      ["978-977-09-2190-6", "فجر الضمير", "جيمس هنري برستد", 3, 1, 2015, "الطبعة 5", 210, 145, 19, 6],
      ["978-977-64-1288-0", "العادات الذرية (Atomic Habits)", "جيمس كلير", 4, 4, 2021, "الطبعة 9", 195, 130, 3, 10],
      ["978-977-09-3880-5", "تاريخ موجز للزمن", "ستيفن هوكينج", 5, 1, 2019, "الطبعة 7", 175, 120, 22, 6],
      ["978-977-85-7712-9", "مغامرات في عالم البرمجة للناشئة", "د. هبة شريف", 6, 2, 2024, "الطبعة 2", 110, 72, 30, 8]
    ].forEach(r => insBook.run(...r));

    const insInv = db.prepare(`
      INSERT INTO invoices (invoice_number, customer_id, employee_id, invoice_date, subtotal, discount_percent, tax_amount, total_amount, payment_method, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    [
      ["INV-2026-0001", 1, 1, "2026-12-01 11:15:00", 920, 0, 46, 966, "Card", "Completed"],
      ["INV-2026-0002", 2, 2, "2026-12-02 15:40:00", 330, 5, 15.68, 329.18, "Cash", "Completed"],
      ["INV-2026-0003", 4, 2, "2026-12-03 19:10:00", 750, 10, 33.75, 708.75, "Wallet", "Completed"]
    ].forEach(r => insInv.run(...r));

    const insItem = db.prepare("INSERT INTO invoice_items (invoice_id, book_id, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?)");
    [
      [1, 1, 1, 240, 240],
      [1, 2, 1, 680, 680],
      [2, 3, 1, 135, 135],
      [2, 6, 1, 195, 195],
      [3, 4, 1, 750, 750]
    ].forEach(r => insItem.run(...r));

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

initSchema();
seedIfEmpty();

// ---------------- Helpers ----------------
function appendAudit(sql) {
  const ts = new Date().toISOString().replace("T", " ").slice(0, 19);
  const line = `[${ts}] ${sql}\n`;
  fs.appendFileSync(AUDIT_PATH, line, "utf8");
}

function getAuditTail(limit = 40) {
  if (!fs.existsSync(AUDIT_PATH)) return [];
  const lines = fs.readFileSync(AUDIT_PATH, "utf8").trim().split("\n").filter(Boolean);
  return lines.reverse().slice(0, limit);
}

function getBootstrapData() {
  return {
    categories: db.prepare("SELECT * FROM categories ORDER BY category_id").all(),
    publishers: db.prepare("SELECT * FROM publishers ORDER BY publisher_id").all(),
    employees: db.prepare("SELECT * FROM employees ORDER BY employee_id").all(),
    books: db.prepare("SELECT * FROM books ORDER BY book_id").all(),
    customers: db.prepare("SELECT * FROM customers ORDER BY customer_id").all(),
    invoices: db.prepare("SELECT * FROM invoices ORDER BY invoice_id").all(),
    invoice_items: db.prepare("SELECT * FROM invoice_items ORDER BY item_id").all()
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => {
      data += chunk;
      if (data.length > 1e6) reject(new Error("Payload too large"));
    });
    req.on("end", () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); }
      catch { reject(new Error("Invalid JSON body")); }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(body);
}

// ---------------- HTTP Router ----------------
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".sql": "text/plain; charset=utf-8"
};

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  const method = (req.method || "GET").toUpperCase();

  try {
    // API Routes
    if (urlPath === "/api/bootstrap" && method === "GET") {
      return sendJson(res, 200, { ok: true, engine: "sqlite", data: getBootstrapData(), audit: getAuditTail() });
    }

    if (urlPath === "/api/reset" && method === "POST") {
      db.exec("PRAGMA foreign_keys = OFF; DROP TABLE IF EXISTS invoice_items; DROP TABLE IF EXISTS invoices; DROP TABLE IF EXISTS books; DROP TABLE IF EXISTS customers; DROP TABLE IF EXISTS employees; DROP TABLE IF EXISTS publishers; DROP TABLE IF EXISTS categories; PRAGMA foreign_keys = ON;");
      if (fs.existsSync(AUDIT_PATH)) fs.unlinkSync(AUDIT_PATH);
      initSchema();
      seedIfEmpty();
      appendAudit("-- DATABASE RESET TO INITIAL 3NF SEED DATA");
      return sendJson(res, 200, { ok: true, data: getBootstrapData(), audit: getAuditTail() });
    }

    // BOOKS
    if (urlPath === "/api/books" && method === "POST") {
      const b = await readJsonBody(req);
      const isbn = String(b.isbn || "").trim();
      const title = String(b.title || "").trim();
      const author = String(b.author || "").trim();
      if (!isbn || !title || !author) throw new Error("NOT NULL Constraint: isbn, title, and author are required.");
      const info = db.prepare(`
        INSERT INTO books (isbn, title, author, category_id, publisher_id, publish_year, edition, unit_price, cost_price, stock_qty, min_stock_level)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        isbn, title, author, Number(b.category_id), Number(b.publisher_id),
        Number(b.publish_year || new Date().getFullYear()), String(b.edition || "الطبعة 1").trim(),
        Number(b.unit_price), Number(b.cost_price), Number(b.stock_qty), Number(b.min_stock_level ?? 5)
      );
      appendAudit(`INSERT INTO books (isbn, title, author, unit_price, stock_qty) VALUES ('${isbn}', '${title}', '${author}', ${Number(b.unit_price)}, ${Number(b.stock_qty)});`);
      const created = db.prepare("SELECT * FROM books WHERE book_id = ?").get(info.lastInsertRowid);
      return sendJson(res, 201, { ok: true, data: created });
    }

    if (urlPath.startsWith("/api/books/")) {
      const id = Number(urlPath.split("/").pop());
      if (method === "PUT") {
        const cur = db.prepare("SELECT * FROM books WHERE book_id = ?").get(id);
        if (!cur) return sendJson(res, 404, { ok: false, error: "Book not found." });
        const b = await readJsonBody(req);
        const next = {
          isbn: b.isbn !== undefined ? String(b.isbn).trim() : cur.isbn,
          title: b.title !== undefined ? String(b.title).trim() : cur.title,
          author: b.author !== undefined ? String(b.author).trim() : cur.author,
          category_id: b.category_id !== undefined ? Number(b.category_id) : cur.category_id,
          publisher_id: b.publisher_id !== undefined ? Number(b.publisher_id) : cur.publisher_id,
          publish_year: b.publish_year !== undefined ? Number(b.publish_year) : cur.publish_year,
          edition: b.edition !== undefined ? String(b.edition).trim() : cur.edition,
          unit_price: b.unit_price !== undefined ? Number(b.unit_price) : cur.unit_price,
          cost_price: b.cost_price !== undefined ? Number(b.cost_price) : cur.cost_price,
          stock_qty: b.stock_qty !== undefined ? Number(b.stock_qty) : cur.stock_qty,
          min_stock_level: b.min_stock_level !== undefined ? Number(b.min_stock_level) : cur.min_stock_level
        };
        db.prepare(`
          UPDATE books SET isbn=?, title=?, author=?, category_id=?, publisher_id=?, publish_year=?, edition=?, unit_price=?, cost_price=?, stock_qty=?, min_stock_level=?
          WHERE book_id=?
        `).run(next.isbn, next.title, next.author, next.category_id, next.publisher_id, next.publish_year, next.edition, next.unit_price, next.cost_price, next.stock_qty, next.min_stock_level, id);
        appendAudit(`UPDATE books SET title='${next.title}', unit_price=${next.unit_price}, stock_qty=${next.stock_qty} WHERE book_id=${id};`);
        return sendJson(res, 200, { ok: true, data: db.prepare("SELECT * FROM books WHERE book_id = ?").get(id) });
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM books WHERE book_id = ?").run(id);
        appendAudit(`DELETE FROM books WHERE book_id=${id};`);
        return sendJson(res, 200, { ok: true });
      }
    }

    // PUBLISHERS
    if (urlPath === "/api/publishers" && method === "POST") {
      const b = await readJsonBody(req);
      const name = String(b.name || "").trim();
      const contact = String(b.contact_person || "").trim();
      const phone = String(b.phone || "").trim();
      if (!name || !contact || !phone) throw new Error("NOT NULL Constraint: name, contact_person, and phone are required.");
      const info = db.prepare("INSERT INTO publishers (name, contact_person, phone, email, address) VALUES (?, ?, ?, ?, ?)").run(
        name, contact, phone, String(b.email || "").trim(), String(b.address || "").trim()
      );
      appendAudit(`INSERT INTO publishers (name, contact_person, phone) VALUES ('${name}', '${contact}', '${phone}');`);
      return sendJson(res, 201, { ok: true, data: db.prepare("SELECT * FROM publishers WHERE publisher_id = ?").get(info.lastInsertRowid) });
    }

    if (urlPath.startsWith("/api/publishers/")) {
      const id = Number(urlPath.split("/").pop());
      if (method === "PUT") {
        const cur = db.prepare("SELECT * FROM publishers WHERE publisher_id = ?").get(id);
        if (!cur) return sendJson(res, 404, { ok: false, error: "Publisher not found." });
        const b = await readJsonBody(req);
        const name = b.name !== undefined ? String(b.name).trim() : cur.name;
        const contact = b.contact_person !== undefined ? String(b.contact_person).trim() : cur.contact_person;
        const phone = b.phone !== undefined ? String(b.phone).trim() : cur.phone;
        const email = b.email !== undefined ? String(b.email).trim() : cur.email;
        const address = b.address !== undefined ? String(b.address).trim() : cur.address;
        db.prepare("UPDATE publishers SET name=?, contact_person=?, phone=?, email=?, address=? WHERE publisher_id=?").run(name, contact, phone, email, address, id);
        appendAudit(`UPDATE publishers SET name='${name}', phone='${phone}' WHERE publisher_id=${id};`);
        return sendJson(res, 200, { ok: true, data: db.prepare("SELECT * FROM publishers WHERE publisher_id = ?").get(id) });
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM publishers WHERE publisher_id = ?").run(id);
        appendAudit(`DELETE FROM publishers WHERE publisher_id=${id};`);
        return sendJson(res, 200, { ok: true });
      }
    }

    // CUSTOMERS
    if (urlPath === "/api/customers" && method === "POST") {
      const b = await readJsonBody(req);
      const full_name = String(b.full_name || "").trim();
      const phone = String(b.phone || "").trim();
      if (!full_name || !phone) throw new Error("NOT NULL Constraint: full_name and phone are required.");
      const pts = Number(b.loyalty_points || 0);
      const info = db.prepare("INSERT INTO customers (full_name, phone, email, address, loyalty_points) VALUES (?, ?, ?, ?, ?)").run(
        full_name, phone, String(b.email || "").trim(), String(b.address || "").trim(), pts
      );
      appendAudit(`INSERT INTO customers (full_name, phone, loyalty_points) VALUES ('${full_name}', '${phone}', ${pts});`);
      return sendJson(res, 201, { ok: true, data: db.prepare("SELECT * FROM customers WHERE customer_id = ?").get(info.lastInsertRowid) });
    }

    if (urlPath.startsWith("/api/customers/")) {
      const id = Number(urlPath.split("/").pop());
      if (method === "PUT") {
        const cur = db.prepare("SELECT * FROM customers WHERE customer_id = ?").get(id);
        if (!cur) return sendJson(res, 404, { ok: false, error: "Customer not found." });
        const b = await readJsonBody(req);
        const full_name = b.full_name !== undefined ? String(b.full_name).trim() : cur.full_name;
        const phone = b.phone !== undefined ? String(b.phone).trim() : cur.phone;
        const email = b.email !== undefined ? String(b.email).trim() : cur.email;
        const address = b.address !== undefined ? String(b.address).trim() : cur.address;
        const pts = b.loyalty_points !== undefined ? Number(b.loyalty_points) : cur.loyalty_points;
        db.prepare("UPDATE customers SET full_name=?, phone=?, email=?, address=?, loyalty_points=? WHERE customer_id=?").run(full_name, phone, email, address, pts, id);
        appendAudit(`UPDATE customers SET full_name='${full_name}', loyalty_points=${pts} WHERE customer_id=${id};`);
        return sendJson(res, 200, { ok: true, data: db.prepare("SELECT * FROM customers WHERE customer_id = ?").get(id) });
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM customers WHERE customer_id = ?").run(id);
        appendAudit(`DELETE FROM customers WHERE customer_id=${id}; -- ON DELETE SET NULL applied to invoices`);
        return sendJson(res, 200, { ok: true });
      }
    }

    // INVOICES (REAL ACID TRANSACTION)
    if (urlPath === "/api/invoices" && method === "POST") {
      const b = await readJsonBody(req);
      const customerId = b.customer_id ? Number(b.customer_id) : null;
      const employeeId = Number(b.employee_id || 1);
      const discountPct = Number(b.discount_percent || 0);
      const paymentMethod = b.payment_method || "Cash";
      if (!Array.isArray(b.items) || b.items.length === 0) throw new Error("الفاتورة فارغة — اختر كتاباً واحداً على الأقل.");
      if (discountPct < 0 || discountPct > 100) throw new Error("CHECK Constraint: discount_percent must be 0..100.");

      db.exec("BEGIN IMMEDIATE;");
      try {
        let subtotal = 0;
        const staged = [];
        for (const raw of b.items) {
          const bookId = Number(raw.book_id);
          const qty = Number(raw.quantity);
          if (qty <= 0) throw new Error("CHECK Constraint: quantity must be > 0.");
          const book = db.prepare("SELECT * FROM books WHERE book_id = ?").get(bookId);
          if (!book) throw new Error(`FOREIGN KEY Violation: Book #${bookId} not found.`);
          if (book.stock_qty < qty) throw new Error(`الكمية المتاحة من '${book.title}' هي ${book.stock_qty} فقط.`);
          const lineTotal = Math.round(book.unit_price * qty * 100) / 100;
          subtotal += lineTotal;
          staged.push({ book_id: bookId, quantity: qty, unit_price: book.unit_price, line_total: lineTotal });
        }

        const afterDisc = subtotal * (1 - discountPct / 100);
        const taxAmount = Math.round(afterDisc * 0.05 * 100) / 100;
        const totalAmount = Math.round((afterDisc + taxAmount) * 100) / 100;
        const maxId = db.prepare("SELECT COALESCE(MAX(invoice_id), 0) + 1 AS next_id FROM invoices").get().next_id;
        const invNum = `INV-${new Date().getFullYear()}-${String(maxId).padStart(4, "0")}`;

        const invInfo = db.prepare(`
          INSERT INTO invoices (invoice_number, customer_id, employee_id, subtotal, discount_percent, tax_amount, total_amount, payment_method, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Completed')
        `).run(invNum, customerId, employeeId, subtotal, discountPct, taxAmount, totalAmount, paymentMethod);
        const invoiceId = invInfo.lastInsertRowid;

        const insItem = db.prepare("INSERT INTO invoice_items (invoice_id, book_id, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?)");
        const updStock = db.prepare("UPDATE books SET stock_qty = stock_qty - ? WHERE book_id = ?");
        for (const si of staged) {
          insItem.run(invoiceId, si.book_id, si.quantity, si.unit_price, si.line_total);
          updStock.run(si.quantity, si.book_id);
        }

        if (customerId) {
          const earned = Math.floor(totalAmount / 15);
          db.prepare("UPDATE customers SET loyalty_points = loyalty_points + ? WHERE customer_id = ?").run(earned, customerId);
        }

        db.exec("COMMIT;");
        appendAudit(`BEGIN TRANSACTION; INSERT INTO invoices ('${invNum}', ${totalAmount}); -- ${staged.length} items committed to SQLite`);
        const created = db.prepare("SELECT * FROM invoices WHERE invoice_id = ?").get(invoiceId);
        return sendJson(res, 201, { ok: true, data: created });
      } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
      }
    }

    if (urlPath.startsWith("/api/invoices/") && method === "DELETE") {
      const id = Number(urlPath.split("/").pop());
      db.exec("BEGIN IMMEDIATE;");
      try {
        const inv = db.prepare("SELECT * FROM invoices WHERE invoice_id = ?").get(id);
        if (!inv) { db.exec("ROLLBACK;"); return sendJson(res, 404, { ok: false, error: "Invoice not found." }); }
        const items = db.prepare("SELECT * FROM invoice_items WHERE invoice_id = ?").all(id);
        if (inv.status === "Completed") {
          const restore = db.prepare("UPDATE books SET stock_qty = stock_qty + ? WHERE book_id = ?");
          for (const ii of items) restore.run(ii.quantity, ii.book_id);
        }
        db.prepare("DELETE FROM invoices WHERE invoice_id = ?").run(id);
        db.exec("COMMIT;");
        appendAudit(`DELETE FROM invoices WHERE invoice_id=${id}; -- ON DELETE CASCADE (${items.length} items) & stock restored`);
        return sendJson(res, 200, { ok: true });
      } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
      }
    }

    // LIVE SQL CONSOLE (REAL SQLITE READ QUERIES)
    if (urlPath === "/api/sql" && method === "POST") {
      const b = await readJsonBody(req);
      let q = String(b.query || "").trim().replace(/;+$/, "").trim();
      if (!q) throw new Error("Empty SQL query.");

      if (q.toLowerCase() === "show tables") {
        q = "SELECT name AS table_name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name";
      } else if (!/^(SELECT|WITH|PRAGMA)\b/i.test(q)) {
        throw new Error("Live SQL Console accepts read-only SELECT / WITH / PRAGMA / SHOW TABLES queries.");
      }

      const rows = db.prepare(q).all();
      const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
      appendAudit(q + ";");
      return sendJson(res, 200, { ok: true, columns, rows });
    }

    // Static Files
    const filePath = path.join(ROOT_DIR, urlPath === "/" ? "index.html" : urlPath);
    if (!filePath.startsWith(ROOT_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      return res.end("Not Found");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`WARAQ.DB SQLite Server running at http://${HOST}:${PORT}`);
  console.log(`Database file: ${DB_PATH}`);
});
