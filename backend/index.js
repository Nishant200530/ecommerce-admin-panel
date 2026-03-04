const express = require("express");
const cors = require("cors");
require("dotenv").config();
const mysql = require("mysql2");
const multer = require("multer");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

/* =============================
   MySQL Connection
============================= */

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT
});

db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err);
  } else {
    console.log("MySQL Connected Successfully ✅");
  }
});


/* =============================
   Multer Configuration
============================= */

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

app.use("/uploads", express.static("uploads"));


/* =============================
   Test Route
============================= */

app.get("/", (req, res) => {
  res.send("Ecommerce Backend Running 🚀");
});


/* =====================================================
   CATEGORY APIs
===================================================== */


/* GET ALL CATEGORIES (WITH PRODUCT COUNT) */

app.get("/api/categories", (req, res) => {

  const query = `
    SELECT 
      c.*, 
      COUNT(p.product_id) AS product_count
    FROM categories c
    LEFT JOIN products p 
      ON c.category_id = p.category_id 
      AND p.status = true
    WHERE c.status = true
    GROUP BY c.category_id
  `;

  db.query(query, (err, results) => {

    if (err) {
      return res.status(500).json({
        message: "Error fetching categories"
      });
    }

    res.json(results);

  });

});


/* CREATE CATEGORY */

app.post("/api/categories", (req, res) => {

  const { category_name, description } = req.body;

  if (!category_name) {
    return res.status(400).json({
      message: "Category name is required"
    });
  }

  const query = `
  INSERT INTO categories
  (category_name, description, created_at, updated_at, status)
  VALUES (?, ?, NOW(), NOW(), true)
  `;

  db.query(query, [category_name, description], (err, result) => {

    if (err) {
      return res.status(500).json({
        message: "Error creating category"
      });
    }

    res.status(201).json({
      message: "Category created successfully ✅",
      categoryId: result.insertId
    });

  });

});


/* UPDATE CATEGORY */

app.put("/api/categories/:id", (req, res) => {

  const { id } = req.params;
  const { category_name, description } = req.body;

  const query = `
  UPDATE categories 
  SET category_name = ?, 
      description = ?, 
      updated_at = NOW()
  WHERE category_id = ? AND status = true
  `;

  db.query(query, [category_name, description, id], (err, result) => {

    if (err) {
      return res.status(500).json({
        message: "Error updating category"
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Category not found"
      });
    }

    res.json({
      message: "Category updated successfully ✅"
    });

  });

});


/* SOFT DELETE CATEGORY */

app.delete("/api/categories/:id", (req, res) => {

  const { id } = req.params;

  const query = `
  UPDATE categories
  SET status = false
  WHERE category_id = ?
  `;

  db.query(query, [id], (err, result) => {

    if (err) {
      return res.status(500).json({
        message: "Error deleting category"
      });
    }

    res.json({
      message: "Category deactivated successfully ✅"
    });

  });

});


/* =====================================================
   PRODUCT APIs
===================================================== */


/* GET ALL PRODUCTS */

app.get("/api/products", (req, res) => {

  const query = `
    SELECT 
      p.*, 
      c.category_name 
    FROM products p
    LEFT JOIN categories c 
      ON p.category_id = c.category_id
    WHERE p.status = true
  `;

  db.query(query, (err, results) => {

    if (err) {
      return res.status(500).json({
        message: "Error fetching products"
      });
    }

    res.json(results);

  });

});


/* CREATE PRODUCT */

app.post("/api/products", (req, res) => {

  const { product_name, description, price, category_id, image } = req.body;

  if (!product_name || !price || !category_id) {
    return res.status(400).json({
      message: "Product name, price and category are required"
    });
  }

  const query = `
    INSERT INTO products 
    (product_name, description, price, category_id, image)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(
    query,
    [product_name, description, price, category_id, image],
    (err, result) => {

      if (err) {
        return res.status(500).json({
          message: "Error creating product"
        });
      }

      res.status(201).json({
        message: "Product created successfully ✅",
        productId: result.insertId
      });

    }
  );

});


/* UPDATE PRODUCT */

app.put("/api/products/:id", (req, res) => {

  const { id } = req.params;
  const { product_name, description, price, category_id, image } = req.body;

  const query = `
    UPDATE products
    SET product_name = ?, 
        description = ?, 
        price = ?, 
        category_id = ?, 
        image = ?
    WHERE product_id = ? AND status = true
  `;

  db.query(
    query,
    [product_name, description, price, category_id, image, id],
    (err, result) => {

      if (err) {
        return res.status(500).json({
          message: "Error updating product"
        });
      }

      res.json({
        message: "Product updated successfully ✅"
      });

    }
  );

});


/* SOFT DELETE PRODUCT */

app.delete("/api/products/:id", (req, res) => {

  const { id } = req.params;

  const query = `
    UPDATE products
    SET status = false
    WHERE product_id = ?
  `;

  db.query(query, [id], (err) => {

    if (err) {
      return res.status(500).json({
        message: "Error deleting product"
      });
    }

    res.json({
      message: "Product deleted successfully ✅"
    });

  });

});


/* =============================
   Start Server
============================= */

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});