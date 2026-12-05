-- ============================================================================
-- LIBRA.OS — Bookstore Relational Database Schema (3NF)
-- Database Course Project
-- ============================================================================

CREATE TABLE categories (
  category_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255)
);

CREATE TABLE publishers (
  publisher_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL UNIQUE,
  contact_person VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(120),
  address VARCHAR(255),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE employees (
  employee_id INT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (role IN ('Manager', 'Salesperson', 'Cashier')),
  phone VARCHAR(20) NOT NULL UNIQUE,
  hire_date DATE NOT NULL
);

CREATE TABLE books (
  book_id INT PRIMARY KEY AUTO_INCREMENT,
  isbn VARCHAR(30) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  author VARCHAR(150) NOT NULL,
  category_id INT NOT NULL,
  publisher_id INT NOT NULL,
  publish_year INT CHECK (publish_year >= 1900 AND publish_year <= 2100),
  edition VARCHAR(50),
  unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price > 0),
  cost_price DECIMAL(10, 2) NOT NULL CHECK (cost_price > 0),
  stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  min_stock_level INT NOT NULL DEFAULT 5 CHECK (min_stock_level >= 0),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_books_category FOREIGN KEY (category_id)
    REFERENCES categories(category_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_books_publisher FOREIGN KEY (publisher_id)
    REFERENCES publishers(publisher_id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE customers (
  customer_id INT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(120),
  address VARCHAR(255),
  loyalty_points INT NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoices (
  invoice_id INT PRIMARY KEY AUTO_INCREMENT,
  invoice_number VARCHAR(30) NOT NULL UNIQUE,
  customer_id INT NULL,
  employee_id INT NOT NULL,
  invoice_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  subtotal DECIMAL(10, 2) NOT NULL CHECK (subtotal >= 0),
  discount_percent DECIMAL(5, 2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
  payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('Cash', 'Card', 'Wallet')),
  status VARCHAR(20) NOT NULL DEFAULT 'Completed' CHECK (status IN ('Completed', 'Refunded')),
  CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id)
    REFERENCES customers(customer_id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_invoices_employee FOREIGN KEY (employee_id)
    REFERENCES employees(employee_id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE invoice_items (
  item_id INT PRIMARY KEY AUTO_INCREMENT,
  invoice_id INT NOT NULL,
  book_id INT NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price > 0),
  line_total DECIMAL(10, 2) NOT NULL CHECK (line_total >= 0),
  CONSTRAINT uq_invoice_book UNIQUE (invoice_id, book_id),
  CONSTRAINT fk_items_invoice FOREIGN KEY (invoice_id)
    REFERENCES invoices(invoice_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_items_book FOREIGN KEY (book_id)
    REFERENCES books(book_id) ON DELETE RESTRICT ON UPDATE CASCADE
);
