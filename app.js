/* ==========================================================================
   وَرَق (WARAQ.DB) — Bookstore Relational DBMS Controller
   ========================================================================== */

const LOCAL_DB_KEY = "waraq_os_db_v1";
const LOCAL_AUDIT_KEY = "waraq_os_audit_v1";
const THEME_KEY = "waraq_os_theme_v1";

const state = {
  db: null,
  audit: [],
  useRemoteApi: false,
  currentView: "home",
  catalogMode: "cards", // "cards" | "table"
  partnersTab: "publishers", // "publishers" | "customers" | "employees"
  studioTab: "erd", // "erd" | "mapping" | "schema" | "sql"
  posCart: [],
  filters: {
    bookQuery: "",
    bookCategory: "",
    bookStock: "all",
    pubQuery: "",
    custQuery: ""
  }
};

// ---------------- Backend API Bridge (Real SQLite + Local Fallback) ----------------
async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const json = await res.json();
  if (!res.ok || !json.ok) {
    throw new Error(json.error || `HTTP ${res.status}`);
  }
  return json;
}

async function syncFromServer() {
  const res = await apiRequest("/api/bootstrap");
  state.useRemoteApi = true;
  state.db = res.data;
  state.audit = res.audit || [];
  const label = document.getElementById("engineStatusText");
  if (label) label.textContent = "SQLite Real DB Connected · data/waraq.db · 3NF";
}

async function refreshData() {
  if (state.useRemoteApi) {
    await syncFromServer();
  }
  renderCurrentView();
}

// ---------------- Seed Relational Database (3NF) ----------------
function getSeedDb() {
  return {
    next_category_id: 7,
    next_publisher_id: 5,
    next_employee_id: 4,
    next_customer_id: 5,
    next_book_id: 9,
    next_invoice_id: 4,
    next_item_id: 7,
    categories: [
      { category_id: 1, name: "الأدب والروايات", description: "الروايات العربية والعالمية والمجموعات القصصية" },
      { category_id: 2, name: "علوم الحاسب والبرمجة", description: "قواعد البيانات، الخوارزميات، وهندسة البرمجيات" },
      { category_id: 3, name: "التاريخ والحضارة", description: "كتب التاريخ الإسلامي والعالمي والسير" },
      { category_id: 4, name: "التنمية وإدارة الأعمال", description: "ريادة الأعمال، القيادة، والإنتاجية" },
      { category_id: 5, name: "العلوم والرياضيات", description: "الفيزياء، الفلك، والرياضيات التطبيقية" },
      { category_id: 6, name: "كتب الأطفال والناشئة", description: "قصص تعليمية وموسوعات مصورة للنشء" }
    ],
    publishers: [
      { publisher_id: 1, name: "دار الشروق", contact_person: "طارق المنشاوي", phone: "01011223344", email: "sales@shorouk.eg", address: "مدينة نصر، القاهرة", created_at: "2026-11-01 09:00:00" },
      { publisher_id: 2, name: "عصير الكتب للنشر", contact_person: "سلمى عبد الرحمن", phone: "01122334455", email: "orders@aseeralkotob.eg", address: "الدقي، الجيزة", created_at: "2026-11-01 09:10:00" },
      { publisher_id: 3, name: "O'Reilly & Pearson Tech", contact_person: "كريم نبيل", phone: "01233445566", email: "dist@techbooks.eg", address: "المعادي، القاهرة", created_at: "2026-11-01 09:20:00" },
      { publisher_id: 4, name: "دار التنوير", contact_person: "ياسمين فؤاد", phone: "01544556677", email: "info@tanweer.eg", address: "وسط البلد، القاهرة", created_at: "2026-11-01 09:30:00" }
    ],
    employees: [
      { employee_id: 1, full_name: "أ. محمد أبو السيد", role: "Manager", phone: "01000111222", hire_date: "2024-03-01" },
      { employee_id: 2, full_name: "سارة محمود", role: "Salesperson", phone: "01000333444", hire_date: "2025-01-15" },
      { employee_id: 3, full_name: "عمر حسن", role: "Cashier", phone: "01000555666", hire_date: "2025-06-10" }
    ],
    customers: [
      { customer_id: 1, full_name: "محمود حواس", phone: "01098765432", email: "mahmoud@mail.com", address: "القاهرة الجديدة", loyalty_points: 145, created_at: "2026-11-05 11:00:00" },
      { customer_id: 2, full_name: "ندى أحمد علي", phone: "01187654321", email: "nada@mail.com", address: "المهندسين، الجيزة", loyalty_points: 90, created_at: "2026-11-10 14:20:00" },
      { customer_id: 3, full_name: "خالد سعيد مصطفى", phone: "01276543210", email: "", address: "سموحة، الإسكندرية", loyalty_points: 35, created_at: "2026-11-14 16:45:00" },
      { customer_id: 4, full_name: "ريم حسن إبراهيم", phone: "01565432109", email: "reem@mail.com", address: "الزمالك، القاهرة", loyalty_points: 220, created_at: "2026-11-18 18:30:00" }
    ],
    books: [
      { book_id: 1, isbn: "978-977-09-3411-1", title: "ثلاثية غرناطة", author: "رضوى عاشور", category_id: 1, publisher_id: 1, publish_year: 2018, edition: "الطبعة 12", unit_price: 240.00, cost_price: 165.00, stock_qty: 28, min_stock_level: 8, created_at: "2026-11-02 10:00:00" },
      { book_id: 2, isbn: "978-0-13-397077-7", title: "Fundamentals of Database Systems", author: "Elmasri & Navathe", category_id: 2, publisher_id: 3, publish_year: 2016, edition: "7th Ed", unit_price: 680.00, cost_price: 510.00, stock_qty: 14, min_stock_level: 5, created_at: "2026-11-02 10:05:00" },
      { book_id: 3, isbn: "978-977-85-4120-5", title: "أرض زيكولا", author: "عمرو عبد الحميد", category_id: 1, publisher_id: 2, publish_year: 2020, edition: "الطبعة 20", unit_price: 135.00, cost_price: 90.00, stock_qty: 4, min_stock_level: 10, created_at: "2026-11-02 10:10:00" },
      { book_id: 4, isbn: "978-1-49-195035-7", title: "Designing Data-Intensive Applications", author: "Martin Kleppmann", category_id: 2, publisher_id: 3, publish_year: 2017, edition: "1st Ed", unit_price: 750.00, cost_price: 560.00, stock_qty: 11, min_stock_level: 4, created_at: "2026-11-02 10:15:00" },
      { book_id: 5, isbn: "978-977-09-2190-6", title: "فجر الضمير", author: "جيمس هنري برستد", category_id: 3, publisher_id: 1, publish_year: 2015, edition: "الطبعة 5", unit_price: 210.00, cost_price: 145.00, stock_qty: 19, min_stock_level: 6, created_at: "2026-11-02 10:20:00" },
      { book_id: 6, isbn: "978-977-64-1288-0", title: "العادات الذرية (Atomic Habits)", author: "جيمس كلير", category_id: 4, publisher_id: 4, publish_year: 2021, edition: "الطبعة 9", unit_price: 195.00, cost_price: 130.00, stock_qty: 3, min_stock_level: 10, created_at: "2026-11-02 10:25:00" },
      { book_id: 7, isbn: "978-977-09-3880-5", title: "تاريخ موجز للزمن", author: "ستيفن هوكينج", category_id: 5, publisher_id: 1, publish_year: 2019, edition: "الطبعة 7", unit_price: 175.00, cost_price: 120.00, stock_qty: 22, min_stock_level: 6, created_at: "2026-11-02 10:30:00" },
      { book_id: 8, isbn: "978-977-85-7712-9", title: "مغامرات في عالم البرمجة للناشئة", author: "د. هبة شريف", category_id: 6, publisher_id: 2, publish_year: 2024, edition: "الطبعة 2", unit_price: 110.00, cost_price: 72.00, stock_qty: 30, min_stock_level: 8, created_at: "2026-11-02 10:35:00" }
    ],
    invoices: [
      { invoice_id: 1, invoice_number: "INV-2026-0001", customer_id: 1, employee_id: 1, invoice_date: "2026-12-01 11:15:00", subtotal: 920.00, discount_percent: 0.00, tax_amount: 46.00, total_amount: 966.00, payment_method: "Card", status: "Completed" },
      { invoice_id: 2, invoice_number: "INV-2026-0002", customer_id: 2, employee_id: 2, invoice_date: "2026-12-02 15:40:00", subtotal: 330.00, discount_percent: 5.00, tax_amount: 15.68, total_amount: 329.18, payment_method: "Cash", status: "Completed" },
      { invoice_id: 3, invoice_number: "INV-2026-0003", customer_id: 4, employee_id: 2, invoice_date: "2026-12-03 19:10:00", subtotal: 750.00, discount_percent: 10.00, tax_amount: 33.75, total_amount: 708.75, payment_method: "Wallet", status: "Completed" }
    ],
    invoice_items: [
      { item_id: 1, invoice_id: 1, book_id: 1, quantity: 1, unit_price: 240.00, line_total: 240.00 },
      { item_id: 2, invoice_id: 1, book_id: 2, quantity: 1, unit_price: 680.00, line_total: 680.00 },
      { item_id: 3, invoice_id: 2, book_id: 3, quantity: 1, unit_price: 135.00, line_total: 135.00 },
      { item_id: 4, invoice_id: 2, book_id: 6, quantity: 1, unit_price: 195.00, line_total: 195.00 },
      { item_id: 5, invoice_id: 3, book_id: 4, quantity: 1, unit_price: 750.00, line_total: 750.00 }
    ]
  };
}

// ---------------- Persistence & Audit ----------------
function loadDb() {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.books)) return parsed;
    }
  } catch {}
  const seed = getSeedDb();
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(seed));
  return seed;
}

function saveDb(db) {
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  state.db = db;
}

function loadAudit() {
  try {
    const raw = localStorage.getItem(LOCAL_AUDIT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function pushAudit(sql) {
  const arr = loadAudit();
  arr.unshift(`[${nowStamp()}] ${sql}`);
  const trimmed = arr.slice(0, 40);
  localStorage.setItem(LOCAL_AUDIT_KEY, JSON.stringify(trimmed));
  state.audit = trimmed;
}

function nowStamp() {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}

// ---------------- Relational Engine (3NF & Constraints) ----------------
const dbEngine = {
  createBook(body) {
    const db = state.db;
    const isbn = String(body.isbn || "").trim();
    const title = String(body.title || "").trim();
    const author = String(body.author || "").trim();
    if (!isbn || !title || !author) throw new Error("NOT NULL Constraint: isbn, title, and author are required.");
    if (db.books.some(b => b.isbn.toLowerCase() === isbn.toLowerCase())) throw new Error(`UNIQUE Constraint Violation: ISBN '${isbn}' already exists.`);
    const categoryId = Number(body.category_id);
    const publisherId = Number(body.publisher_id);
    if (!db.categories.some(c => c.category_id === categoryId)) throw new Error("FOREIGN KEY Violation: Invalid category_id.");
    if (!db.publishers.some(p => p.publisher_id === publisherId)) throw new Error("FOREIGN KEY Violation: Invalid publisher_id.");
    const unitPrice = Number(body.unit_price);
    const costPrice = Number(body.cost_price);
    const stockQty = Number(body.stock_qty);
    const minStock = Number(body.min_stock_level ?? 5);
    const publishYear = Number(body.publish_year || new Date().getFullYear());
    if (unitPrice <= 0 || costPrice <= 0) throw new Error("CHECK Constraint: unit_price and cost_price must be > 0.");
    if (stockQty < 0 || minStock < 0) throw new Error("CHECK Constraint: stock_qty and min_stock_level must be >= 0.");
    if (publishYear < 1900 || publishYear > 2100) throw new Error("CHECK Constraint: publish_year must be 1900..2100.");

    const book = {
      book_id: db.next_book_id++, isbn, title, author,
      category_id: categoryId, publisher_id: publisherId, publish_year: publishYear,
      edition: String(body.edition || "الطبعة 1").trim(),
      unit_price: unitPrice, cost_price: costPrice, stock_qty: stockQty, min_stock_level: minStock,
      created_at: nowStamp()
    };
    db.books.push(book);
    saveDb(db);
    pushAudit(`INSERT INTO books (isbn, title, author, category_id, publisher_id, unit_price, stock_qty) VALUES ('${isbn}', '${title}', '${author}', ${categoryId}, ${publisherId}, ${unitPrice}, ${stockQty});`);
    return book;
  },

  updateBook(id, body) {
    const db = state.db;
    const book = db.books.find(b => b.book_id === id);
    if (!book) throw new Error("Book not found.");
    if (body.isbn !== undefined) {
      const isbn = String(body.isbn).trim();
      if (!isbn) throw new Error("NOT NULL Constraint: isbn cannot be empty.");
      if (db.books.some(b => b.book_id !== id && b.isbn.toLowerCase() === isbn.toLowerCase())) throw new Error(`UNIQUE Constraint: ISBN '${isbn}' already exists.`);
      book.isbn = isbn;
    }
    if (body.unit_price !== undefined && Number(body.unit_price) <= 0) throw new Error("CHECK Constraint: unit_price > 0.");
    if (body.cost_price !== undefined && Number(body.cost_price) <= 0) throw new Error("CHECK Constraint: cost_price > 0.");
    if (body.stock_qty !== undefined && Number(body.stock_qty) < 0) throw new Error("CHECK Constraint: stock_qty >= 0.");
    Object.assign(book, {
      title: body.title ?? book.title,
      author: body.author ?? book.author,
      category_id: body.category_id !== undefined ? Number(body.category_id) : book.category_id,
      publisher_id: body.publisher_id !== undefined ? Number(body.publisher_id) : book.publisher_id,
      publish_year: body.publish_year !== undefined ? Number(body.publish_year) : book.publish_year,
      edition: body.edition ?? book.edition,
      unit_price: body.unit_price !== undefined ? Number(body.unit_price) : book.unit_price,
      cost_price: body.cost_price !== undefined ? Number(body.cost_price) : book.cost_price,
      stock_qty: body.stock_qty !== undefined ? Number(body.stock_qty) : book.stock_qty,
      min_stock_level: body.min_stock_level !== undefined ? Number(body.min_stock_level) : book.min_stock_level
    });
    saveDb(db);
    pushAudit(`UPDATE books SET title='${book.title}', unit_price=${book.unit_price}, stock_qty=${book.stock_qty} WHERE book_id=${id};`);
    return book;
  },

  deleteBook(id) {
    const db = state.db;
    const book = db.books.find(b => b.book_id === id);
    if (!book) throw new Error("Book not found.");
    const refCount = db.invoice_items.filter(ii => ii.book_id === id).length;
    if (refCount > 0) throw new Error(`ON DELETE RESTRICT: لا يمكن حذف '${book.title}' لارتباطه بـ ${refCount} عنصر في الفواتير.`);
    db.books = db.books.filter(b => b.book_id !== id);
    saveDb(db);
    pushAudit(`DELETE FROM books WHERE book_id=${id};`);
  },

  createPublisher(body) {
    const db = state.db;
    const name = String(body.name || "").trim();
    const contact = String(body.contact_person || "").trim();
    const phone = String(body.phone || "").trim();
    if (!name || !contact || !phone) throw new Error("NOT NULL Constraint: name, contact_person, and phone are required.");
    if (db.publishers.some(p => p.name.toLowerCase() === name.toLowerCase())) throw new Error("UNIQUE Constraint: Publisher name already exists.");
    if (db.publishers.some(p => p.phone === phone)) throw new Error("UNIQUE Constraint: Publisher phone already exists.");
    const pub = { publisher_id: db.next_publisher_id++, name, contact_person: contact, phone, email: String(body.email || "").trim(), address: String(body.address || "").trim(), created_at: nowStamp() };
    db.publishers.push(pub);
    saveDb(db);
    pushAudit(`INSERT INTO publishers (name, contact_person, phone) VALUES ('${name}', '${contact}', '${phone}');`);
    return pub;
  },

  updatePublisher(id, body) {
    const db = state.db;
    const pub = db.publishers.find(p => p.publisher_id === id);
    if (!pub) throw new Error("Publisher not found.");
    if (body.name && db.publishers.some(p => p.publisher_id !== id && p.name.toLowerCase() === String(body.name).toLowerCase())) throw new Error("UNIQUE Constraint: Publisher name already exists.");
    if (body.phone && db.publishers.some(p => p.publisher_id !== id && p.phone === body.phone)) throw new Error("UNIQUE Constraint: Phone already exists.");
    Object.assign(pub, { name: body.name ?? pub.name, contact_person: body.contact_person ?? pub.contact_person, phone: body.phone ?? pub.phone, email: body.email ?? pub.email, address: body.address ?? pub.address });
    saveDb(db);
    pushAudit(`UPDATE publishers SET name='${pub.name}', phone='${pub.phone}' WHERE publisher_id=${id};`);
    return pub;
  },

  deletePublisher(id) {
    const db = state.db;
    const pub = db.publishers.find(p => p.publisher_id === id);
    if (!pub) throw new Error("Publisher not found.");
    const cnt = db.books.filter(b => b.publisher_id === id).length;
    if (cnt > 0) throw new Error(`ON DELETE RESTRICT: لا يمكن حذف '${pub.name}' لوجود ${cnt} كتاب مرتبط بها.`);
    db.publishers = db.publishers.filter(p => p.publisher_id !== id);
    saveDb(db);
    pushAudit(`DELETE FROM publishers WHERE publisher_id=${id};`);
  },

  createCustomer(body) {
    const db = state.db;
    const full_name = String(body.full_name || "").trim();
    const phone = String(body.phone || "").trim();
    if (!full_name || !phone) throw new Error("NOT NULL Constraint: full_name and phone are required.");
    if (db.customers.some(c => c.phone === phone)) throw new Error("UNIQUE Constraint: Customer phone already exists.");
    const pts = Number(body.loyalty_points || 0);
    if (pts < 0) throw new Error("CHECK Constraint: loyalty_points >= 0.");
    const cust = { customer_id: db.next_customer_id++, full_name, phone, email: String(body.email || "").trim(), address: String(body.address || "").trim(), loyalty_points: pts, created_at: nowStamp() };
    db.customers.push(cust);
    saveDb(db);
    pushAudit(`INSERT INTO customers (full_name, phone, loyalty_points) VALUES ('${full_name}', '${phone}', ${pts});`);
    return cust;
  },

  updateCustomer(id, body) {
    const db = state.db;
    const cust = db.customers.find(c => c.customer_id === id);
    if (!cust) throw new Error("Customer not found.");
    if (body.phone && db.customers.some(c => c.customer_id !== id && c.phone === body.phone)) throw new Error("UNIQUE Constraint: Phone already exists.");
    if (body.loyalty_points !== undefined && Number(body.loyalty_points) < 0) throw new Error("CHECK Constraint: loyalty_points >= 0.");
    Object.assign(cust, { full_name: body.full_name ?? cust.full_name, phone: body.phone ?? cust.phone, email: body.email ?? cust.email, address: body.address ?? cust.address, loyalty_points: body.loyalty_points !== undefined ? Number(body.loyalty_points) : cust.loyalty_points });
    saveDb(db);
    pushAudit(`UPDATE customers SET full_name='${cust.full_name}', loyalty_points=${cust.loyalty_points} WHERE customer_id=${id};`);
    return cust;
  },

  deleteCustomer(id) {
    const db = state.db;
    const cust = db.customers.find(c => c.customer_id === id);
    if (!cust) throw new Error("Customer not found.");
    db.invoices.forEach(i => { if (i.customer_id === id) i.customer_id = null; });
    db.customers = db.customers.filter(c => c.customer_id !== id);
    saveDb(db);
    pushAudit(`DELETE FROM customers WHERE customer_id=${id}; -- ON DELETE SET NULL applied to invoices`);
  },

  createInvoice(body) {
    const db = state.db;
    const customerId = body.customer_id ? Number(body.customer_id) : null;
    const employeeId = Number(body.employee_id || 1);
    const discountPct = Number(body.discount_percent || 0);
    const paymentMethod = body.payment_method || "Cash";

    if (customerId && !db.customers.some(c => c.customer_id === customerId)) throw new Error("FOREIGN KEY Violation: Invalid customer_id.");
    if (!db.employees.some(e => e.employee_id === employeeId)) throw new Error("FOREIGN KEY Violation: Invalid employee_id.");
    if (discountPct < 0 || discountPct > 100) throw new Error("CHECK Constraint: discount_percent must be 0..100.");
    if (!Array.isArray(body.items) || body.items.length === 0) throw new Error("الفاتورة فارغة — اختر كتاباً واحداً على الأقل.");

    let subtotal = 0;
    const staged = [];
    const seen = new Set();
    for (const raw of body.items) {
      const bookId = Number(raw.book_id);
      const qty = Number(raw.quantity);
      if (qty <= 0) throw new Error("CHECK Constraint: quantity > 0.");
      if (seen.has(bookId)) throw new Error("UNIQUE(invoice_id, book_id) Violation.");
      seen.add(bookId);
      const book = db.books.find(b => b.book_id === bookId);
      if (!book) throw new Error(`FOREIGN KEY Violation: Book #${bookId} not found.`);
      if (book.stock_qty < qty) throw new Error(`الكمية المتاحة من '${book.title}' هي ${book.stock_qty} فقط.`);
      const lineTotal = Math.round(book.unit_price * qty * 100) / 100;
      subtotal += lineTotal;
      staged.push({ book_id: bookId, quantity: qty, unit_price: book.unit_price, line_total: lineTotal });
    }

    const afterDisc = subtotal * (1 - discountPct / 100);
    const taxAmount = Math.round(afterDisc * 0.05 * 100) / 100;
    const totalAmount = Math.round((afterDisc + taxAmount) * 100) / 100;
    const newId = db.next_invoice_id++;
    const invNum = `INV-${new Date().getFullYear()}-${String(newId).padStart(4, "0")}`;

    const inv = {
      invoice_id: newId, invoice_number: invNum, customer_id: customerId, employee_id: employeeId,
      invoice_date: nowStamp(), subtotal, discount_percent: discountPct, tax_amount: taxAmount,
      total_amount: totalAmount, payment_method: paymentMethod, status: "Completed"
    };

    db.invoices.push(inv);
    for (const si of staged) {
      db.invoice_items.push({ item_id: db.next_item_id++, invoice_id: newId, ...si });
      const book = db.books.find(b => b.book_id === si.book_id);
      book.stock_qty -= si.quantity;
    }
    if (customerId) {
      const cust = db.customers.find(c => c.customer_id === customerId);
      if (cust) cust.loyalty_points += Math.floor(totalAmount / 15);
    }
    saveDb(db);
    pushAudit(`START TRANSACTION; INSERT INTO invoices ('${invNum}', ${totalAmount}); -- ${staged.length} items & stock updated`);
    return inv;
  },

  deleteInvoice(id) {
    const db = state.db;
    const inv = db.invoices.find(i => i.invoice_id === id);
    if (!inv) throw new Error("Invoice not found.");
    const items = db.invoice_items.filter(ii => ii.invoice_id === id);
    if (inv.status === "Completed") {
      for (const ii of items) {
        const book = db.books.find(b => b.book_id === ii.book_id);
        if (book) book.stock_qty += ii.quantity;
      }
    }
    db.invoice_items = db.invoice_items.filter(ii => ii.invoice_id !== id);
    db.invoices = db.invoices.filter(i => i.invoice_id !== id);
    saveDb(db);
    pushAudit(`DELETE FROM invoices WHERE invoice_id=${id}; -- ON DELETE CASCADE (${items.length} items) & stock restored`);
  },

  runSql(queryText) {
    const db = state.db;
    const q = String(queryText || "").trim().replace(/;+$/, "").trim();
    if (!q) throw new Error("Empty SQL query.");
    if (q.toLowerCase() === "show tables") {
      const tables = ["categories", "publishers", "employees", "books", "customers", "invoices", "invoice_items"];
      return { columns: ["table_name", "row_count"], rows: tables.map(t => ({ table_name: t, row_count: (db[t] || []).length })) };
    }
    const m = q.match(/^SELECT\s+(.+?)\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+ORDER\s+BY\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i);
    if (!m) throw new Error("SQL Console supports: SHOW TABLES; or SELECT <cols|*> FROM <table> [ORDER BY <col> ASC|DESC] [LIMIT n];");
    const colsRaw = m[1].trim();
    const table = m[2].trim().toLowerCase();
    const orderCol = m[3];
    const orderDir = (m[4] || "ASC").toUpperCase();
    const limit = m[5] ? Number(m[5]) : 100;
    const rawRows = db[table];
    if (!Array.isArray(rawRows)) throw new Error(`Table '${table}' does not exist.`);
    let working = [...rawRows];
    if (orderCol) {
      working.sort((a, b) => {
        const av = a[orderCol], bv = b[orderCol];
        if (av === bv) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
        return orderDir === "DESC" ? -cmp : cmp;
      });
    }
    const sliced = working.slice(0, limit);
    if (sliced.length === 0) return { columns: [], rows: [] };
    const cols = colsRaw === "*" ? Object.keys(sliced[0]) : colsRaw.split(",").map(c => c.trim()).filter(Boolean);
    const projected = sliced.map(r => {
      const o = {};
      cols.forEach(c => { o[c] = r[c] !== undefined ? r[c] : null; });
      return o;
    });
    pushAudit(q + ";");
    return { columns: cols, rows: projected };
  }
};

// ---------------- Utilities ----------------
const fmtMoney = n => `${Number(n || 0).toFixed(2)} ج.م`;
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const getCategoryName = id => state.db.categories.find(c => c.category_id === id)?.name || "—";
const getPublisherName = id => state.db.publishers.find(p => p.publisher_id === id)?.name || "—";
const getCustomerName = id => !id ? "عميل عابر" : (state.db.customers.find(c => c.customer_id === id)?.full_name || "عميل محذوف");
const getEmployeeName = id => state.db.employees.find(e => e.employee_id === id)?.full_name || "—";

const SPINE_COLORS = ["#9a3412", "#15803d", "#1d4ed8", "#7e22ce", "#b45309", "#0f766e"];
const getSpineColor = catId => SPINE_COLORS[(catId - 1) % SPINE_COLORS.length];

function toast(msg, isError = false) {
  const box = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = `toast ${isError ? "error" : ""}`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

function openModal(title, html) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML = html;
  document.getElementById("modalBackdrop").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.add("hidden");
}

function switchView(view) {
  state.currentView = view;
  document.querySelectorAll(".top-tab").forEach(btn => btn.classList.toggle("active", btn.dataset.view === view));
  document.querySelectorAll(".view").forEach(sec => sec.classList.toggle("active", sec.id === `view-${view}`));
  renderCurrentView();
}

function renderCurrentView() {
  switch (state.currentView) {
    case "home": renderHome(); break;
    case "catalog": renderCatalog(); break;
    case "pos": renderPos(); break;
    case "partners": renderPartners(); break;
    case "studio": renderStudio(); break;
  }
  applyStaggeredMotion();
}

// ---------------- 1. HOME (BENTO STOREFRONT & ANALYTICS) ----------------
function renderHome() {
  const { books, invoices, publishers, customers, categories } = state.db;
  const revenue = invoices.filter(i => i.status === "Completed").reduce((a, b) => a + Number(b.total_amount), 0);
  const totalCopies = books.reduce((a, b) => a + Number(b.stock_qty), 0);
  const lowStock = books.filter(b => b.stock_qty <= b.min_stock_level);

  const catStats = categories.map(c => {
    const copies = books.filter(b => b.category_id === c.category_id).reduce((a, b) => a + Number(b.stock_qty), 0);
    return { name: c.name, copies };
  }).sort((a, b) => b.copies - a.copies);
  const maxCopies = Math.max(1, ...catStats.map(c => c.copies));

  document.getElementById("view-home").innerHTML = `
    <div class="hero-banner">
      <div>
        <h1 class="hero-title">أهلاً بك في مكتبة وَرَق</h1>
        <p class="hero-sub">منظومة إدارة مبيعات الكتب والمخزون المبنية على قاعدة بيانات علائقية (7 جداول · 3NF)</p>
      </div>
      <div class="hero-metrics">
        <div class="mini-stat"><div class="mini-stat-label">إجمالي المبيعات</div><div class="mini-stat-val mono">${fmtMoney(revenue)}</div></div>
        <div class="mini-stat"><div class="mini-stat-label">العناوين / النسخ</div><div class="mini-stat-val mono">${books.length} / ${totalCopies}</div></div>
        <div class="mini-stat"><div class="mini-stat-label">دور النشر / العملاء</div><div class="mini-stat-val mono">${publishers.length} / ${customers.length}</div></div>
      </div>
    </div>

    <div class="bento-grid">
      <div class="bento-col">
        <div class="card">
          <div class="card-head">
            <h2>رف الكتب السريع (أضف مباشرة للكاشير)</h2>
            <button class="btn btn-sm" onclick="switchView('catalog')">عرض الكل ←</button>
          </div>
          <div class="card-body">
            <div class="book-grid">
              ${books.slice(0, 6).map(b => `
                <div class="book-card" style="border-right-color:${getSpineColor(b.category_id)}">
                  <div class="book-card-top">
                    <span class="badge">${esc(getCategoryName(b.category_id))}</span>
                    <span class="badge ${b.stock_qty <= b.min_stock_level ? "badge-danger" : "badge-sage"}">${b.stock_qty} نسخة</span>
                  </div>
                  <div class="book-title">${esc(b.title)}</div>
                  <div class="book-author">${esc(b.author)}</div>
                  <div class="book-meta">
                    <span class="book-price">${fmtMoney(b.unit_price)}</span>
                    <button class="btn btn-primary btn-sm" ${b.stock_qty === 0 ? "disabled" : ""} onclick="quickAddToPos(${b.book_id})">+ بيع</button>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2>توزيع المخزون حسب التصنيف</h2>
            <span class="mono-tag">GROUP BY category_id</span>
          </div>
          <div class="card-body">
            <div class="bar-list">
              ${catStats.map(c => `
                <div class="bar-row">
                  <span>${esc(c.name)}</span>
                  <div class="bar-track"><div class="bar-fill" style="width:${Math.round((c.copies / maxCopies) * 100)}%"></div></div>
                  <span class="mono">${c.copies} نسخة</span>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>

      <div class="bento-col">
        <div class="card">
          <div class="card-head">
            <h2>تنبيهات إعادة التوريد (${lowStock.length})</h2>
            <span class="mono-tag">stock &lt;= min</span>
          </div>
          <div class="card-body">
            ${lowStock.length === 0 ? `<p style="color:var(--muted);margin:0">كل الكتب متوفرة بكميات آمنة.</p>` : `
              <div class="table-wrap">
                <table>
                  <thead><tr><th>الكتاب</th><th>المتاح</th><th>إجراء</th></tr></thead>
                  <tbody>
                    ${lowStock.map(b => `
                      <tr>
                        <td><strong>${esc(b.title)}</strong><div style="font-size:11px;color:var(--muted)">${esc(getPublisherName(b.publisher_id))}</div></td>
                        <td><span class="badge badge-danger">${b.stock_qty} / ${b.min_stock_level}</span></td>
                        <td><button class="btn btn-sm" onclick="quickRestock(${b.book_id})">+10 نسخ</button></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2>سجل SQL المباشر (Live Stream)</h2>
            <span class="mono-tag">AUDIT LOG</span>
          </div>
          <div class="card-body">
            <div class="terminal-box">
              ${state.audit.length === 0
                ? `<div class="terminal-line">-- Waiting for SQL mutations (INSERT / UPDATE / DELETE / SELECT)...</div>`
                : state.audit.map(l => `<div class="terminal-line">${esc(l)}</div>`).join("")}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function quickRestock(bookId) {
  try {
    const b = state.db.books.find(x => x.book_id === bookId);
    if (!b) return;
    if (state.useRemoteApi) {
      await apiRequest(`/api/books/${bookId}`, { method: "PUT", body: JSON.stringify({ stock_qty: b.stock_qty + 10 }) });
    } else {
      dbEngine.updateBook(bookId, { stock_qty: b.stock_qty + 10 });
    }
    toast(`تم توريد +10 نسخ لـ "${b.title}"`);
    await refreshData();
  } catch (err) { toast(err.message, true); }
}

function quickAddToPos(bookId) {
  const b = state.db.books.find(x => x.book_id === bookId);
  if (!b || b.stock_qty <= 0) return toast("الكتاب غير متوفر حالياً", true);
  const existing = state.posCart.find(i => i.book_id === bookId);
  if (existing) {
    if (existing.quantity + 1 > b.stock_qty) return toast(`المتاح ${b.stock_qty} نسخة فقط`, true);
    existing.quantity++;
  } else {
    state.posCart.push({ book_id: bookId, quantity: 1 });
  }
  toast(`تمت إضافة "${b.title}" إلى فاتورة الكاشير`);
  switchView("pos");
}

// ---------------- 2. CATALOG (CARDS / TABLE TOGGLE + CHIPS) ----------------
function renderCatalog() {
  const { books, categories } = state.db;
  const { bookQuery, bookCategory, bookStock } = state.filters;

  const filtered = books.filter(b => {
    const q = bookQuery.trim().toLowerCase();
    const matchQ = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q);
    const matchCat = !bookCategory || b.category_id === Number(bookCategory);
    const matchStock = bookStock === "all" || (bookStock === "low" && b.stock_qty <= b.min_stock_level);
    return matchQ && matchCat && matchStock;
  });

  document.getElementById("view-catalog").innerHTML = `
    <div class="card">
      <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
        <div class="filter-bar">
          <div style="display:flex;gap:8px;flex-wrap:wrap;flex:1">
            <input type="text" id="catSearch" placeholder="ابحث بالعنوان، المؤلف، أو ISBN..." value="${esc(bookQuery)}" style="min-width:250px;flex:1;max-width:360px" />
            <select id="catStockSelect">
              <option value="all" ${bookStock === "all" ? "selected" : ""}>كل المخزون</option>
              <option value="low" ${bookStock === "low" ? "selected" : ""}>النواقص فقط</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <button class="btn ${state.catalogMode === "cards" ? "btn-primary" : ""}" onclick="state.catalogMode='cards';renderCatalog()">بطاقات</button>
            <button class="btn ${state.catalogMode === "table" ? "btn-primary" : ""}" onclick="state.catalogMode='table';renderCatalog()">جدول</button>
            <button class="btn btn-primary" onclick="openBookModal()">+ كتاب جديد</button>
          </div>
        </div>
        <div class="chip-row">
          <button class="chip ${!bookCategory ? "active" : ""}" onclick="state.filters.bookCategory='';renderCatalog()">الكل (${books.length})</button>
          ${categories.map(c => `
            <button class="chip ${Number(bookCategory) === c.category_id ? "active" : ""}" onclick="state.filters.bookCategory='${c.category_id}';renderCatalog()">${esc(c.name)}</button>
          `).join("")}
        </div>
      </div>
    </div>

    ${state.catalogMode === "cards" ? `
      <div class="book-grid">
        ${filtered.length === 0 ? `<div class="card"><div class="card-body">لا توجد كتب مطابقة للبحث.</div></div>` : filtered.map(b => `
          <div class="book-card" style="border-right-color:${getSpineColor(b.category_id)}">
            <div class="book-card-top">
              <span class="badge">${esc(getCategoryName(b.category_id))}</span>
              <span class="badge ${b.stock_qty <= b.min_stock_level ? "badge-danger" : "badge-sage"}">${b.stock_qty} نسخة</span>
            </div>
            <div class="book-title">${esc(b.title)}</div>
            <div class="book-author">${esc(b.author)} · ${esc(getPublisherName(b.publisher_id))}</div>
            <div class="mono" style="font-size:11px;color:var(--muted)">ISBN: ${esc(b.isbn)}</div>
            <div class="book-meta">
              <span class="book-price">${fmtMoney(b.unit_price)}</span>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm" onclick="openBookModal(${b.book_id})">تعديل</button>
                <button class="btn btn-danger btn-sm" onclick="handleDeleteBook(${b.book_id})">حذف</button>
              </div>
            </div>
          </div>
        `).join("")}
      </div>
    ` : `
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>ISBN</th><th>الكتاب والمؤلف</th><th>التصنيف</th><th>دار النشر</th><th>السعر</th><th>المخزون</th><th>إجراءات</th></tr></thead>
            <tbody>
              ${filtered.map(b => `
                <tr>
                  <td class="mono" style="font-size:12px">${esc(b.isbn)}</td>
                  <td><strong>${esc(b.title)}</strong><div style="font-size:11.5px;color:var(--muted)">${esc(b.author)}</div></td>
                  <td><span class="badge">${esc(getCategoryName(b.category_id))}</span></td>
                  <td>${esc(getPublisherName(b.publisher_id))}</td>
                  <td class="mono">${fmtMoney(b.unit_price)}</td>
                  <td><span class="badge ${b.stock_qty <= b.min_stock_level ? "badge-danger" : "badge-sage"}">${b.stock_qty}</span></td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm" onclick="openBookModal(${b.book_id})">تعديل</button>
                      <button class="btn btn-danger btn-sm" onclick="handleDeleteBook(${b.book_id})">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `}
  `;

  document.getElementById("catSearch").addEventListener("input", e => { state.filters.bookQuery = e.target.value; renderCatalog(); });
  document.getElementById("catStockSelect").addEventListener("change", e => { state.filters.bookStock = e.target.value; renderCatalog(); });
}

function openBookModal(bookId = null) {
  const book = bookId ? state.db.books.find(b => b.book_id === bookId) : null;
  const { categories, publishers } = state.db;
  openModal(book ? `تعديل: ${book.title}` : "إضافة كتاب جديد", `
    <form id="bookForm">
      <div class="form-grid">
        <div class="form-field"><label>ISBN (فريد) *</label><input type="text" name="isbn" required value="${esc(book?.isbn || "")}" class="mono" placeholder="978-977-..." /></div>
        <div class="form-field"><label>عنوان الكتاب *</label><input type="text" name="title" required value="${esc(book?.title || "")}" /></div>
        <div class="form-field"><label>المؤلف *</label><input type="text" name="author" required value="${esc(book?.author || "")}" /></div>
        <div class="form-field"><label>التصنيف *</label><select name="category_id">${categories.map(c => `<option value="${c.category_id}" ${book?.category_id === c.category_id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
        <div class="form-field"><label>دار النشر *</label><select name="publisher_id">${publishers.map(p => `<option value="${p.publisher_id}" ${book?.publisher_id === p.publisher_id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
        <div class="form-field"><label>سنة النشر</label><input type="number" name="publish_year" min="1900" max="2100" value="${book?.publish_year ?? 2025}" /></div>
        <div class="form-field"><label>الطبعة</label><input type="text" name="edition" value="${esc(book?.edition || "الطبعة 1")}" /></div>
        <div class="form-field"><label>سعر البيع (ج.م) *</label><input type="number" step="0.01" min="0.01" name="unit_price" required value="${book?.unit_price ?? ""}" /></div>
        <div class="form-field"><label>سعر التكلفة (ج.م) *</label><input type="number" step="0.01" min="0.01" name="cost_price" required value="${book?.cost_price ?? ""}" /></div>
        <div class="form-field"><label>الكمية المتاحة *</label><input type="number" min="0" name="stock_qty" required value="${book?.stock_qty ?? 10}" /></div>
        <div class="form-field"><label>الحد الأدنى للتنبيه</label><input type="number" min="0" name="min_stock_level" value="${book?.min_stock_level ?? 5}" /></div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="closeModal()">إلغاء</button>
        <button type="submit" class="btn btn-primary">${book ? "حفظ التعديلات" : "إضافة الكتاب"}</button>
      </div>
    </form>
  `);
  document.getElementById("bookForm").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      if (state.useRemoteApi) {
        if (book) { await apiRequest(`/api/books/${book.book_id}`, { method: "PUT", body: JSON.stringify(payload) }); toast("تم تحديث بيانات الكتاب في SQLite"); }
        else { await apiRequest("/api/books", { method: "POST", body: JSON.stringify(payload) }); toast("تم حفظ الكتاب في قاعدة البيانات"); }
      } else {
        if (book) { dbEngine.updateBook(book.book_id, payload); toast("تم تحديث بيانات الكتاب"); }
        else { dbEngine.createBook(payload); toast("تمت إضافة الكتاب بنجاح"); }
      }
      closeModal(); await refreshData();
    } catch (err) { toast(err.message, true); }
  });
}

async function handleDeleteBook(id) {
  try {
    if (state.useRemoteApi) await apiRequest(`/api/books/${id}`, { method: "DELETE" });
    else dbEngine.deleteBook(id);
    toast("تم حذف الكتاب");
    await refreshData();
  }
  catch (err) { toast(err.message, true); }
}

// ---------------- 3. POS & INVOICES (VISUAL PICKER + THERMAL RECEIPT) ----------------
function renderPos() {
  const { books, customers, employees, invoices } = state.db;
  const subtotal = state.posCart.reduce((acc, item) => {
    const b = books.find(x => x.book_id === item.book_id);
    return acc + (b ? b.unit_price * item.quantity : 0);
  }, 0);

  document.getElementById("view-pos").innerHTML = `
    <div class="pos-split">
      <div class="card">
        <div class="card-head">
          <h2>اختر الكتب لإضافتها للإيصال</h2>
          <span class="mono-tag">CLICK TO ADD</span>
        </div>
        <div class="card-body">
          <div class="book-grid">
            ${books.map(b => `
              <div class="book-card" style="border-right-color:${getSpineColor(b.category_id)};cursor:pointer" onclick="stepCart(${b.book_id}, 1)">
                <div class="book-card-top">
                  <span class="badge">${esc(getCategoryName(b.category_id))}</span>
                  <span class="badge ${b.stock_qty === 0 ? "badge-danger" : "badge-sage"}">${b.stock_qty}</span>
                </div>
                <div class="book-title">${esc(b.title)}</div>
                <div class="book-author">${esc(b.author)}</div>
                <div class="book-meta">
                  <span class="book-price">${fmtMoney(b.unit_price)}</span>
                  <span style="font-size:11.5px;color:var(--primary);font-weight:700">+ أضف</span>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>

      <div class="receipt-paper">
        <div class="receipt-header">
          <div class="serif" style="font-size:22px;font-weight:700">إيصال مبيعات — مكتبة وَرَق</div>
          <div class="mono" style="font-size:11px;color:var(--muted)">ACID TRANSACTION · AUTO STOCK DEDUCT</div>
        </div>

        <div class="receipt-items">
          ${state.posCart.length === 0 ? `<div style="text-align:center;color:var(--muted);padding:18px 0">اضغط على أي كتاب من القائمة لإضافته هنا</div>` : state.posCart.map(item => {
            const b = books.find(x => x.book_id === item.book_id);
            return `
              <div class="receipt-line">
                <div>
                  <strong style="font-size:13px">${esc(b?.title || "")}</strong>
                  <div class="mono" style="font-size:11px;color:var(--muted)">${fmtMoney(b?.unit_price || 0)} × ${item.quantity}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <div class="qty-stepper">
                    <button onclick="stepCart(${item.book_id}, -1)">-</button>
                    <span class="mono" style="font-size:12px;font-weight:700">${item.quantity}</span>
                    <button onclick="stepCart(${item.book_id}, 1)">+</button>
                  </div>
                  <span class="mono" style="font-weight:700">${fmtMoney((b?.unit_price || 0) * item.quantity)}</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <div class="form-grid" style="margin-bottom:12px">
          <div class="form-field">
            <label>العميل</label>
            <select id="posCustomer">
              <option value="">عميل عابر</option>
              ${customers.map(c => `<option value="${c.customer_id}">${esc(c.full_name)} (${c.loyalty_points} ن)</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>الكاشير / البائع</label>
            <select id="posEmployee">${employees.map(e => `<option value="${e.employee_id}">${esc(e.full_name)}</option>`).join("")}</select>
          </div>
          <div class="form-field">
            <label>نسبة الخصم (%)</label>
            <input type="number" id="posDiscount" min="0" max="100" value="0" />
          </div>
          <div class="form-field">
            <label>الدفع</label>
            <select id="posPayment">
              <option value="Cash">نقدي (Cash)</option>
              <option value="Card">بطاقة (Card)</option>
              <option value="Wallet">محفظة (Wallet)</option>
            </select>
          </div>
        </div>

        <div class="receipt-totals">
          <div class="total-row"><span>المجموع الفرعي</span><span class="mono">${fmtMoney(subtotal)}</span></div>
          <div class="total-row"><span>الضريبة (5%)</span><span class="mono" id="posTax">${fmtMoney(subtotal * 0.05)}</span></div>
          <div class="total-row grand"><span>الإجمالي النهائي</span><span class="mono" id="posGrand">${fmtMoney(subtotal * 1.05)}</span></div>
        </div>

        <div class="form-actions">
          <button class="btn" onclick="state.posCart=[];renderPos()">إلغاء</button>
          <button class="btn btn-primary" style="flex:1" onclick="checkoutInvoice()">إتمام البيع وحفظ الفاتورة</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h2>أرشيف الفواتير الصادرة (${invoices.length})</h2>
        <span class="mono-tag">ON DELETE CASCADE</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الموظف</th><th>الدفع</th><th>الإجمالي</th><th>إجراءات</th></tr></thead>
          <tbody>
            ${[...invoices].reverse().map(inv => `
              <tr>
                <td class="mono"><strong>${esc(inv.invoice_number)}</strong></td>
                <td class="mono" style="font-size:12px">${esc(inv.invoice_date)}</td>
                <td>${esc(getCustomerName(inv.customer_id))}</td>
                <td>${esc(getEmployeeName(inv.employee_id))}</td>
                <td><span class="badge">${esc(inv.payment_method)}</span></td>
                <td class="mono"><strong>${fmtMoney(inv.total_amount)}</strong></td>
                <td>
                  <div style="display:flex;gap:6px">
                    <button class="btn btn-sm" onclick="viewInvoiceReceipt(${inv.invoice_id})">عرض</button>
                    <button class="btn btn-danger btn-sm" onclick="handleDeleteInvoice(${inv.invoice_id})">حذف</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("posDiscount").addEventListener("input", e => {
    const disc = Math.min(100, Math.max(0, Number(e.target.value || 0)));
    const afterDisc = subtotal * (1 - disc / 100);
    const tax = afterDisc * 0.05;
    document.getElementById("posTax").textContent = fmtMoney(tax);
    document.getElementById("posGrand").textContent = fmtMoney(afterDisc + tax);
  });
}

function stepCart(bookId, delta) {
  const b = state.db.books.find(x => x.book_id === bookId);
  if (!b) return;
  const idx = state.posCart.findIndex(i => i.book_id === bookId);
  if (idx === -1) {
    if (delta > 0) {
      if (b.stock_qty < 1) return toast("الكمية نفدت من المخزن", true);
      state.posCart.push({ book_id: bookId, quantity: 1 });
    }
  } else {
    const next = state.posCart[idx].quantity + delta;
    if (next <= 0) state.posCart.splice(idx, 1);
    else if (next > b.stock_qty) return toast(`المتاح ${b.stock_qty} نسخة فقط`, true);
    else state.posCart[idx].quantity = next;
  }
  renderPos();
}

async function checkoutInvoice() {
  try {
    const body = {
      customer_id: document.getElementById("posCustomer").value || null,
      employee_id: document.getElementById("posEmployee").value,
      discount_percent: document.getElementById("posDiscount").value,
      payment_method: document.getElementById("posPayment").value,
      items: state.posCart
    };
    const inv = state.useRemoteApi
      ? (await apiRequest("/api/invoices", { method: "POST", body: JSON.stringify(body) })).data
      : dbEngine.createInvoice(body);
    state.posCart = [];
    toast(`تم تسجيل الفاتورة ${inv.invoice_number} في قاعدة البيانات بنجاح`);
    await refreshData();
  } catch (err) { toast(err.message, true); }
}

function viewInvoiceReceipt(invoiceId) {
  const inv = state.db.invoices.find(i => i.invoice_id === invoiceId);
  if (!inv) return;
  const items = state.db.invoice_items.filter(ii => ii.invoice_id === invoiceId);
  openModal(`تفاصيل الفاتورة ${inv.invoice_number}`, `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;font-size:13px">
      <div><strong>العميل:</strong> ${esc(getCustomerName(inv.customer_id))}</div>
      <div><strong>الموظف:</strong> ${esc(getEmployeeName(inv.employee_id))}</div>
      <div><strong>التاريخ:</strong> <span class="mono">${esc(inv.invoice_date)}</span></div>
      <div><strong>الدفع:</strong> ${esc(inv.payment_method)}</div>
    </div>
    <div class="table-wrap" style="border:1px solid var(--border);border-radius:var(--radius-sm);margin-bottom:12px">
      <table>
        <thead><tr><th>الكتاب</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead>
        <tbody>
          ${items.map(ii => {
            const b = state.db.books.find(x => x.book_id === ii.book_id);
            return `<tr><td>${esc(b?.title || `#${ii.book_id}`)}</td><td class="mono">${ii.quantity}</td><td class="mono">${fmtMoney(ii.unit_price)}</td><td class="mono">${fmtMoney(ii.line_total)}</td></tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>
    <div class="receipt-totals">
      <div class="total-row"><span>المجموع الفرعي</span><span class="mono">${fmtMoney(inv.subtotal)}</span></div>
      <div class="total-row"><span>الخصم</span><span class="mono">${inv.discount_percent}%</span></div>
      <div class="total-row"><span>الضريبة (5%)</span><span class="mono">${fmtMoney(inv.tax_amount)}</span></div>
      <div class="total-row grand"><span>الإجمالي</span><span class="mono">${fmtMoney(inv.total_amount)}</span></div>
    </div>
  `);
}

async function handleDeleteInvoice(id) {
  try {
    if (state.useRemoteApi) await apiRequest(`/api/invoices/${id}`, { method: "DELETE" });
    else dbEngine.deleteInvoice(id);
    toast("تم حذف الفاتورة وإرجاع الكتب للمخزون");
    await refreshData();
  }
  catch (err) { toast(err.message, true); }
}

// ---------------- 4. PARTNERS HUB (PUBLISHERS + CUSTOMERS + EMPLOYEES) ----------------
function renderPartners() {
  const { publishers, customers, employees, books, invoices } = state.db;
  const el = document.getElementById("view-partners");

  let bodyHtml = "";
  if (state.partnersTab === "publishers") {
    const q = state.filters.pubQuery.trim().toLowerCase();
    const list = publishers.filter(p => !q || p.name.toLowerCase().includes(q) || p.contact_person.toLowerCase().includes(q));
    bodyHtml = `
      <div class="card">
        <div class="card-head">
          <input type="text" id="pubSearch" placeholder="بحث في دور النشر..." value="${esc(state.filters.pubQuery)}" style="min-width:240px" />
          <button class="btn btn-primary" onclick="openPublisherModal()">+ إضافة دار نشر</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>دار النشر</th><th>المسؤول</th><th>الهاتف</th><th>العنوان</th><th>الكتب</th><th>إجراءات</th></tr></thead>
            <tbody>
              ${list.map(p => `
                <tr>
                  <td><strong>${esc(p.name)}</strong><div class="mono" style="font-size:11px;color:var(--muted)">${esc(p.email || "—")}</div></td>
                  <td>${esc(p.contact_person)}</td>
                  <td class="mono">${esc(p.phone)}</td>
                  <td>${esc(p.address || "—")}</td>
                  <td><span class="badge badge-sage">${books.filter(b => b.publisher_id === p.publisher_id).length} كتاب</span></td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm" onclick="openPublisherModal(${p.publisher_id})">تعديل</button>
                      <button class="btn btn-danger btn-sm" onclick="handleDeletePublisher(${p.publisher_id})">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (state.partnersTab === "customers") {
    const q = state.filters.custQuery.trim().toLowerCase();
    const list = customers.filter(c => !q || c.full_name.toLowerCase().includes(q) || c.phone.includes(q));
    bodyHtml = `
      <div class="card">
        <div class="card-head">
          <input type="text" id="custSearch" placeholder="بحث في العملاء..." value="${esc(state.filters.custQuery)}" style="min-width:240px" />
          <button class="btn btn-primary" onclick="openCustomerModal()">+ إضافة عميل</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>العميل</th><th>الهاتف</th><th>العنوان</th><th>نقاط الولاء</th><th>الفواتير</th><th>إجراءات</th></tr></thead>
            <tbody>
              ${list.map(c => `
                <tr>
                  <td><strong>${esc(c.full_name)}</strong><div class="mono" style="font-size:11px;color:var(--muted)">${esc(c.email || "—")}</div></td>
                  <td class="mono">${esc(c.phone)}</td>
                  <td>${esc(c.address || "—")}</td>
                  <td><span class="badge badge-amber">${c.loyalty_points} نقطة</span></td>
                  <td class="mono">${invoices.filter(i => i.customer_id === c.customer_id).length}</td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm" onclick="openCustomerModal(${c.customer_id})">تعديل</button>
                      <button class="btn btn-danger btn-sm" onclick="handleDeleteCustomer(${c.customer_id})">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="card">
        <div class="card-head"><h2>فريق عمل المكتبة (${employees.length})</h2><span class="mono-tag">TABLE: employees</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>الاسم</th><th>الدور الوظيفي</th><th>الهاتف</th><th>تاريخ التعيين</th><th>الفواتير الصادرة</th></tr></thead>
            <tbody>
              ${employees.map(e => `
                <tr>
                  <td class="mono">${e.employee_id}</td>
                  <td><strong>${esc(e.full_name)}</strong></td>
                  <td><span class="badge">${esc(e.role)}</span></td>
                  <td class="mono">${esc(e.phone)}</td>
                  <td class="mono">${esc(e.hire_date)}</td>
                  <td class="mono">${invoices.filter(i => i.employee_id === e.employee_id).length}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="chip-row">
      <button class="chip ${state.partnersTab === "publishers" ? "active" : ""}" onclick="state.partnersTab='publishers';renderPartners()">دور النشر (${publishers.length})</button>
      <button class="chip ${state.partnersTab === "customers" ? "active" : ""}" onclick="state.partnersTab='customers';renderPartners()">العملاء والولاء (${customers.length})</button>
      <button class="chip ${state.partnersTab === "employees" ? "active" : ""}" onclick="state.partnersTab='employees';renderPartners()">الموظفون (${employees.length})</button>
    </div>
    ${bodyHtml}
  `;

  document.getElementById("pubSearch")?.addEventListener("input", e => { state.filters.pubQuery = e.target.value; renderPartners(); });
  document.getElementById("custSearch")?.addEventListener("input", e => { state.filters.custQuery = e.target.value; renderPartners(); });
}

function openPublisherModal(pubId = null) {
  const pub = pubId ? state.db.publishers.find(p => p.publisher_id === pubId) : null;
  openModal(pub ? `تعديل: ${pub.name}` : "إضافة دار نشر", `
    <form id="pubForm">
      <div class="form-grid">
        <div class="form-field"><label>اسم دار النشر *</label><input type="text" name="name" required value="${esc(pub?.name || "")}" /></div>
        <div class="form-field"><label>الشخص المسؤول *</label><input type="text" name="contact_person" required value="${esc(pub?.contact_person || "")}" /></div>
        <div class="form-field"><label>الهاتف (فريد) *</label><input type="text" name="phone" required value="${esc(pub?.phone || "")}" class="mono" /></div>
        <div class="form-field"><label>البريد الإلكتروني</label><input type="email" name="email" value="${esc(pub?.email || "")}" /></div>
        <div class="form-field full"><label>العنوان</label><input type="text" name="address" value="${esc(pub?.address || "")}" /></div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="closeModal()">إلغاء</button>
        <button type="submit" class="btn btn-primary">${pub ? "حفظ" : "إضافة"}</button>
      </div>
    </form>
  `);
  document.getElementById("pubForm").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      if (state.useRemoteApi) {
        if (pub) { await apiRequest(`/api/publishers/${pub.publisher_id}`, { method: "PUT", body: JSON.stringify(payload) }); toast("تم التحديث في SQLite"); }
        else { await apiRequest("/api/publishers", { method: "POST", body: JSON.stringify(payload) }); toast("تمت الإضافة في SQLite"); }
      } else {
        if (pub) { dbEngine.updatePublisher(pub.publisher_id, payload); toast("تم التحديث"); }
        else { dbEngine.createPublisher(payload); toast("تمت الإضافة"); }
      }
      closeModal(); await refreshData();
    } catch (err) { toast(err.message, true); }
  });
}

async function handleDeletePublisher(id) {
  try {
    if (state.useRemoteApi) await apiRequest(`/api/publishers/${id}`, { method: "DELETE" });
    else dbEngine.deletePublisher(id);
    toast("تم الحذف"); await refreshData();
  }
  catch (err) { toast(err.message, true); }
}

function openCustomerModal(custId = null) {
  const cust = custId ? state.db.customers.find(c => c.customer_id === custId) : null;
  openModal(cust ? `تعديل: ${cust.full_name}` : "إضافة عميل", `
    <form id="custForm">
      <div class="form-grid">
        <div class="form-field"><label>الاسم بالكامل *</label><input type="text" name="full_name" required value="${esc(cust?.full_name || "")}" /></div>
        <div class="form-field"><label>الهاتف (فريد) *</label><input type="text" name="phone" required value="${esc(cust?.phone || "")}" class="mono" /></div>
        <div class="form-field"><label>البريد الإلكتروني</label><input type="email" name="email" value="${esc(cust?.email || "")}" /></div>
        <div class="form-field"><label>نقاط الولاء</label><input type="number" min="0" name="loyalty_points" value="${cust?.loyalty_points ?? 0}" /></div>
        <div class="form-field full"><label>العنوان</label><input type="text" name="address" value="${esc(cust?.address || "")}" /></div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="closeModal()">إلغاء</button>
        <button type="submit" class="btn btn-primary">${cust ? "حفظ" : "إضافة"}</button>
      </div>
    </form>
  `);
  document.getElementById("custForm").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      if (state.useRemoteApi) {
        if (cust) { await apiRequest(`/api/customers/${cust.customer_id}`, { method: "PUT", body: JSON.stringify(payload) }); toast("تم التحديث في SQLite"); }
        else { await apiRequest("/api/customers", { method: "POST", body: JSON.stringify(payload) }); toast("تمت الإضافة في SQLite"); }
      } else {
        if (cust) { dbEngine.updateCustomer(cust.customer_id, payload); toast("تم التحديث"); }
        else { dbEngine.createCustomer(payload); toast("تمت الإضافة"); }
      }
      closeModal(); await refreshData();
    } catch (err) { toast(err.message, true); }
  });
}

async function handleDeleteCustomer(id) {
  try {
    if (state.useRemoteApi) await apiRequest(`/api/customers/${id}`, { method: "DELETE" });
    else dbEngine.deleteCustomer(id);
    toast("تم حذف العميل (مع الإبقاء على فواتيره)"); await refreshData();
  }
  catch (err) { toast(err.message, true); }
}

// ---------------- 5. DATABASE STUDIO (ERD, MAPPING, SCHEMA, LIVE SQL) ----------------
function svgEntity(x, y, w, h, title, rows) {
  return `
    <g transform="translate(${x},${y})">
      <rect width="${w}" height="${h}" rx="8" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.5"/>
      <rect width="${w}" height="28" rx="8" fill="var(--primary)"/>
      <rect y="20" width="${w}" height="8" fill="var(--primary)"/>
      <text x="12" y="19" fill="#ffffff" font-size="12" font-weight="700">${esc(title)}</text>
      ${rows.map((r, i) => `<text x="12" y="${46 + i * 18}" fill="var(--ink)" font-size="11">${esc(r)}</text>`).join("")}
    </g>
  `;
}

function renderStudio() {
  const el = document.getElementById("view-studio");
  el.innerHTML = `
    <div class="studio-tabs">
      <button class="chip ${state.studioTab === "erd" ? "active" : ""}" onclick="state.studioTab='erd';renderStudio()">1. ER Diagram (ERD)</button>
      <button class="chip ${state.studioTab === "mapping" ? "active" : ""}" onclick="state.studioTab='mapping';renderStudio()">2. Mapping (FK → PK)</button>
      <button class="chip ${state.studioTab === "schema" ? "active" : ""}" onclick="state.studioTab='schema';renderStudio()">3. Relational Schema</button>
      <button class="chip ${state.studioTab === "sql" ? "active" : ""}" onclick="state.studioTab='sql';renderStudio()">4. Live SQL Console</button>
    </div>
    <div id="studioContent"></div>
  `;

  const box = document.getElementById("studioContent");
  if (state.studioTab === "erd") {
    box.innerHTML = `
      <div class="card">
        <div class="card-head"><h2>Entity-Relationship Diagram (ERD) — 7 Entities (3NF)</h2><span class="mono-tag">1:N &amp; N:M</span></div>
        <div class="card-body" style="overflow-x:auto">
          <svg class="diagram-anim" viewBox="0 0 980 470" width="100%" style="min-width:780px;font-family:var(--font-mono);direction:ltr">
            <line x1="212" y1="75" x2="360" y2="140" stroke="var(--muted)" stroke-width="1.5"/>
            <text x="260" y="95" fill="var(--muted)" font-size="11">1 : N (classifies)</text>
            <line x1="212" y1="245" x2="360" y2="180" stroke="var(--muted)" stroke-width="1.5"/>
            <text x="255" y="232" fill="var(--muted)" font-size="11">1 : N (publishes)</text>
            <line x1="562" y1="155" x2="720" y2="155" stroke="var(--muted)" stroke-width="1.5"/>
            <text x="615" y="145" fill="var(--muted)" font-size="11">1 : N</text>
            <line x1="825" y1="215" x2="825" y2="295" stroke="var(--muted)" stroke-width="1.5"/>
            <text x="835" y="260" fill="var(--muted)" font-size="11">1 : N (contains)</text>
            <line x1="562" y1="360" x2="700" y2="360" stroke="var(--muted)" stroke-width="1.5"/>
            <text x="598" y="350" fill="var(--muted)" font-size="11">1 : N (places)</text>
            <line x1="212" y1="385" x2="700" y2="395" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 3"/>
            <text x="415" y="410" fill="var(--muted)" font-size="11">1 : N (issues)</text>

            ${svgEntity(30, 30, 182, 92, "CATEGORY", ["PK category_id", "UK name", "description"])}
            ${svgEntity(30, 195, 182, 110, "PUBLISHER", ["PK publisher_id", "UK name", "contact_person", "UK phone"])}
            ${svgEntity(30, 335, 182, 100, "EMPLOYEE", ["PK employee_id", "full_name", "role", "UK phone"])}
            ${svgEntity(360, 70, 202, 175, "BOOK", ["PK book_id", "UK isbn", "title / author", "publish_year / edition", "unit_price / cost_price", "stock_qty / min_stock"])}
            ${svgEntity(360, 310, 202, 100, "CUSTOMER", ["PK customer_id", "full_name", "UK phone", "loyalty_points"])}
            ${svgEntity(720, 90, 215, 125, "INVOICE_ITEM (N:M)", ["PK item_id", "quantity", "unit_price", "line_total"])}
            ${svgEntity(700, 295, 235, 145, "INVOICE", ["PK invoice_id", "UK invoice_number", "invoice_date", "subtotal / tax / total", "payment_method / status"])}
          </svg>
        </div>
      </div>
    `;
  } else if (state.studioTab === "mapping") {
    box.innerHTML = `
      <div class="card">
        <div class="card-head"><h2>Relational Mapping Diagram (FK → PK)</h2><span class="mono-tag">REFERENTIAL INTEGRITY</span></div>
        <div class="card-body" style="overflow-x:auto">
          <svg class="diagram-anim" viewBox="0 0 980 460" width="100%" style="min-width:780px;font-family:var(--font-mono);direction:ltr">
            <defs><marker id="fkArrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,1 L8,4.5 L0,8 Z" fill="var(--primary)"/></marker></defs>
            <path d="M360,135 L218,75" fill="none" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#fkArrow)"/>
            <path d="M360,165 L218,245" fill="none" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#fkArrow)"/>
            <path d="M720,140 L568,140" fill="none" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#fkArrow)"/>
            <path d="M825,198 L825,292" fill="none" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#fkArrow)"/>
            <path d="M700,355 L568,355" fill="none" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#fkArrow)"/>
            <path d="M700,382 L218,382" fill="none" stroke="var(--primary)" stroke-width="1.6" marker-end="url(#fkArrow)"/>

            ${svgEntity(30, 35, 182, 85, "categories", ["PK category_id", "name (UNIQUE)", "description"])}
            ${svgEntity(30, 200, 182, 100, "publishers", ["PK publisher_id", "name (UQ)", "phone (UQ)"])}
            ${svgEntity(30, 340, 182, 95, "employees", ["PK employee_id", "full_name / role", "phone (UQ)"])}
            ${svgEntity(360, 75, 202, 165, "books", ["PK book_id", "FK category_id", "FK publisher_id", "isbn (UQ)", "title / author", "unit_price / stock_qty"])}
            ${svgEntity(360, 315, 202, 95, "customers", ["PK customer_id", "full_name / phone", "loyalty_points"])}
            ${svgEntity(720, 80, 215, 118, "invoice_items", ["PK item_id", "FK invoice_id", "FK book_id", "quantity / line_total"])}
            ${svgEntity(700, 298, 235, 130, "invoices", ["PK invoice_id", "FK customer_id (NULL)", "FK employee_id", "invoice_number (UQ)", "total_amount / status"])}
          </svg>
        </div>
      </div>
    `;
  } else if (state.studioTab === "schema") {
    box.innerHTML = `
      <div class="card">
        <div class="card-head"><h2>Relational Schema &amp; Constraints (schema.sql)</h2><span class="mono-tag">DDL SPECIFICATION</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الجدول</th><th>Primary Key</th><th>Foreign Keys</th><th>Data Types &amp; Constraints</th></tr></thead>
            <tbody>
              <tr><td class="mono"><strong>categories</strong></td><td class="mono">category_id INT</td><td class="mono">—</td><td class="mono">name VARCHAR(100) NOT NULL UNIQUE</td></tr>
              <tr><td class="mono"><strong>publishers</strong></td><td class="mono">publisher_id INT</td><td class="mono">—</td><td class="mono">name VARCHAR(150) UNIQUE, phone VARCHAR(20) UNIQUE</td></tr>
              <tr><td class="mono"><strong>employees</strong></td><td class="mono">employee_id INT</td><td class="mono">—</td><td class="mono">role CHECK IN ('Manager','Salesperson','Cashier'), phone UNIQUE</td></tr>
              <tr><td class="mono"><strong>books</strong></td><td class="mono">book_id INT</td><td class="mono">category_id, publisher_id (RESTRICT)</td><td class="mono">isbn UNIQUE, unit_price &gt; 0, stock_qty &gt;= 0, publish_year (1900..2100)</td></tr>
              <tr><td class="mono"><strong>customers</strong></td><td class="mono">customer_id INT</td><td class="mono">—</td><td class="mono">full_name NOT NULL, phone UNIQUE, loyalty_points &gt;= 0 DEFAULT 0</td></tr>
              <tr><td class="mono"><strong>invoices</strong></td><td class="mono">invoice_id INT</td><td class="mono">customer_id (SET NULL), employee_id (RESTRICT)</td><td class="mono">invoice_number UNIQUE, discount_percent (0..100), payment_method IN ('Cash','Card','Wallet')</td></tr>
              <tr><td class="mono"><strong>invoice_items</strong></td><td class="mono">item_id INT</td><td class="mono">invoice_id (CASCADE), book_id (RESTRICT)</td><td class="mono">UNIQUE(invoice_id, book_id), quantity &gt; 0, line_total &gt;= 0</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    box.innerHTML = `
      <div class="card">
        <div class="card-head"><h2>Live SQL Query Console</h2><span class="mono-tag">IN-BROWSER SQL</span></div>
        <div class="card-body">
          <textarea id="sqlInput" class="sql-editor">SELECT book_id, isbn, title, author, unit_price, stock_qty FROM books ORDER BY stock_qty ASC;</textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center">
            <button class="btn btn-sm" onclick="runPresetSql('SHOW TABLES;')">SHOW TABLES;</button>
            <button class="btn btn-sm" onclick="runPresetSql('SELECT book_id, isbn, title, author, unit_price, stock_qty FROM books;')">SELECT books</button>
            <button class="btn btn-sm" onclick="runPresetSql('SELECT * FROM publishers;')">SELECT publishers</button>
            <button class="btn btn-sm" onclick="runPresetSql('SELECT * FROM customers ORDER BY loyalty_points DESC;')">Top Customers</button>
            <button class="btn btn-sm" onclick="runPresetSql('SELECT invoice_number, invoice_date, total_amount, payment_method FROM invoices;')">SELECT invoices</button>
            <button class="btn btn-primary btn-sm" style="margin-right:auto" onclick="executeSql()">▶ تنفيذ الاستعلام</button>
          </div>
          <div id="sqlOutput" style="margin-top:14px"></div>
        </div>
      </div>
    `;
    executeSql();
  }
}

function runPresetSql(q) { document.getElementById("sqlInput").value = q; executeSql(); }
async function executeSql() {
  const q = document.getElementById("sqlInput").value;
  const out = document.getElementById("sqlOutput");
  try {
    const res = state.useRemoteApi
      ? await apiRequest("/api/sql", { method: "POST", body: JSON.stringify({ query: q }) })
      : dbEngine.runSql(q);
    if (!res.rows.length) { out.innerHTML = `<p class="mono">0 rows returned.</p>`; return; }
    out.innerHTML = `
      <div class="table-wrap" style="border:1px solid var(--border);border-radius:var(--radius-sm)">
        <table>
          <thead><tr>${res.columns.map(c => `<th class="mono">${esc(c)}</th>`).join("")}</tr></thead>
          <tbody>${res.rows.map(r => `<tr>${res.columns.map(c => `<td class="mono">${esc(r[c] ?? "NULL")}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
    `;
  } catch (err) { out.innerHTML = `<div class="toast error" style="max-width:none">${esc(err.message)}</div>`; }
}

// ---------------- Quick Search (Ctrl+K) & Theme ----------------
function openCmdPalette() {
  document.getElementById("cmdBackdrop").classList.remove("hidden");
  const inp = document.getElementById("cmdInput");
  inp.value = ""; inp.focus(); renderCmdResults("");
}
function closeCmdPalette() { document.getElementById("cmdBackdrop").classList.add("hidden"); }

function renderCmdResults(q) {
  const query = q.trim().toLowerCase();
  const cmds = [
    { label: "الرئيسية (Storefront & KPIs)", action: () => switchView("home") },
    { label: "كتالوج الكتب", action: () => switchView("catalog") },
    { label: "الكاشير والفواتير", action: () => switchView("pos") },
    { label: "دور النشر والعملاء والموظفين", action: () => switchView("partners") },
    { label: "استوديو الداتابيز (ERD & SQL)", action: () => switchView("studio") },
    { label: "+ إضافة كتاب جديد", action: () => { switchView("catalog"); openBookModal(); } }
  ];
  state.db.books.forEach(b => cmds.push({
    label: `كتاب: ${b.title} — ${b.author} (${fmtMoney(b.unit_price)})`,
    action: () => { state.filters.bookQuery = b.title; switchView("catalog"); }
  }));
  const matched = cmds.filter(c => !query || c.label.toLowerCase().includes(query)).slice(0, 10);
  const box = document.getElementById("cmdResults");
  box.innerHTML = matched.length === 0 ? `<div style="padding:12px;color:var(--muted)">لا توجد نتائج</div>` : matched.map((c, idx) => `<button class="cmd-item" data-idx="${idx}">${esc(c.label)}</button>`).join("");
  box.querySelectorAll(".cmd-item").forEach((btn, idx) => btn.addEventListener("click", () => { closeCmdPalette(); matched[idx].action(); }));
}

function initTheme() { document.documentElement.setAttribute("data-theme", localStorage.getItem(THEME_KEY) || "light"); }
function toggleTheme() {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem(THEME_KEY, next);
}
async function resetDatabase() {
  try {
    if (state.useRemoteApi) {
      await apiRequest("/api/reset", { method: "POST" });
      await syncFromServer();
    } else {
      localStorage.removeItem(LOCAL_DB_KEY);
      localStorage.removeItem(LOCAL_AUDIT_KEY);
      state.db = loadDb(); state.audit = [];
    }
    state.posCart = [];
    toast("تمت استعادة البيانات الافتراضية للمكتبة");
    renderCurrentView();
  } catch (err) { toast(err.message, true); }
}

// ---------------- Bootstrap ----------------
document.addEventListener("DOMContentLoaded", async () => {
  initTheme();
  try {
    await syncFromServer();
  } catch {
    state.useRemoteApi = false;
    state.db = loadDb();
    state.audit = loadAudit();
  }

  document.querySelectorAll(".top-tab").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("resetDbBtn").addEventListener("click", resetDatabase);
  document.getElementById("goPosBtn").addEventListener("click", () => switchView("pos"));
  document.getElementById("modalClose").addEventListener("click", closeModal);
  document.getElementById("modalBackdrop").addEventListener("click", e => { if (e.target.id === "modalBackdrop") closeModal(); });
  document.getElementById("cmdBackdrop").addEventListener("click", e => { if (e.target.id === "cmdBackdrop") closeCmdPalette(); });
  document.getElementById("searchTrigger").addEventListener("click", openCmdPalette);
  document.getElementById("cmdInput").addEventListener("input", e => renderCmdResults(e.target.value));

  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openCmdPalette(); return; }
    if (e.key === "Escape") { closeModal(); closeCmdPalette(); return; }
    if (e.altKey && ["1", "2", "3", "4", "5"].includes(e.key)) {
      e.preventDefault();
      switchView(["home", "catalog", "pos", "partners", "studio"][Number(e.key) - 1]);
    }
  });

  initMotionEngine();
  renderCurrentView();
});

// ==========================================================================
// PRO MOTION & MOUSE PHYSICS ENGINE
// ==========================================================================
function applyStaggeredMotion() {
  const activeView = document.querySelector(".view.active");
  if (!activeView) return;
  const items = activeView.querySelectorAll(".card, .book-card, .mini-stat, .receipt-paper");
  items.forEach((el, idx) => {
    el.classList.remove("anim-item");
    void el.offsetWidth;
    el.style.setProperty("--stagger", Math.min(idx, 12));
    el.classList.add("anim-item");
  });

  // Animate hero revenue counter smoothly
  if (state.currentView === "home") {
    const revEl = activeView.querySelector(".mini-stat-val");
    if (revEl && revEl.textContent.includes("ج.م")) {
      const target = parseFloat(revEl.textContent) || 0;
      const start = performance.now();
      const duration = 650;
      function step(now) {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        revEl.textContent = fmtMoney(target * eased);
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  }
}

function initMotionEngine() {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  // 1. Custom Physics Cursor (Dot + Lagging Ring)
  if (finePointer) {
    document.body.classList.add("custom-cursor-enabled");
    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    const ring = document.createElement("div");
    ring.className = "cursor-ring";
    document.body.append(dot, ring);

    let mx = -100, my = -100;
    let rx = -100, ry = -100;

    window.addEventListener("mousemove", e => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.opacity = "1";
      ring.style.opacity = "1";
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

      // Ambient radial spotlight
      document.documentElement.style.setProperty("--mx", `${mx}px`);
      document.documentElement.style.setProperty("--my", `${my}px`);
    }, { passive: true });

    window.addEventListener("mousedown", () => ring.classList.add("is-down"));
    window.addEventListener("mouseup", () => ring.classList.remove("is-down"));
    document.addEventListener("mouseleave", () => {
      dot.style.opacity = "0";
      ring.style.opacity = "0";
    });

    document.addEventListener("mouseover", e => {
      const interactive = e.target.closest("button, a, input, select, textarea, .book-card, .cmd-item");
      ring.classList.toggle("is-hover", Boolean(interactive));
    });

    function animateRing() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      requestAnimationFrame(animateRing);
    }
    requestAnimationFrame(animateRing);
  }

  // 2. 3D Card Tilt + Specular Glare
  document.addEventListener("mousemove", e => {
    const card = e.target.closest(".book-card, .mini-stat");
    if (!card || !finePointer) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y / rect.height) - 0.5) * -8;
    const ry = ((x / rect.width) - 0.5) * 8;
    card.style.setProperty("--cx", `${x}px`);
    card.style.setProperty("--cy", `${y}px`);
    card.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
  }, { passive: true });

  document.addEventListener("mouseout", e => {
    const card = e.target.closest(".book-card, .mini-stat");
    if (card && !card.contains(e.relatedTarget)) {
      card.style.transform = "";
    }
  });

  // 3. Magnetic Pull on Primary CTA & Logo
  document.addEventListener("mousemove", e => {
    const mag = e.target.closest(".cta-pill, .logo-emblem");
    if (!mag || !finePointer) return;
    const rect = mag.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    mag.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  }, { passive: true });

  document.addEventListener("mouseout", e => {
    const mag = e.target.closest(".cta-pill, .logo-emblem");
    if (mag && !mag.contains(e.relatedTarget)) {
      mag.style.transform = "";
    }
  });

  // 4. Click Ripple Wave on Buttons
  document.addEventListener("click", e => {
    const btn = e.target.closest(".btn, .cta-pill, .top-tab, .chip, .icon-pill");
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const wave = document.createElement("span");
    wave.className = "ripple-wave";
    wave.style.width = wave.style.height = `${size}px`;
    wave.style.left = `${e.clientX - rect.left - size / 2}px`;
    wave.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(wave);
    setTimeout(() => wave.remove(), 560);
  });
}
