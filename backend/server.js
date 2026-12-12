
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    allowPublicKeyRetrieval: true
});

db.connect((err) => {
    if (err) {
        console.log("Database connection failed:", err.message);
    } else {
        console.log("MySQL Connected Successfully!");
    }
});

// Donor Registration API
app.post("/register", (req, res) => {

    const { name, age, gender, blood, location, phone } = req.body;

    if (!name || !age || !gender || !blood || !location || !phone) {
        return res.status(400).send("All fields are required!");
    }

    // Name Validation
    if (!/^[a-zA-Z ]+$/.test(name)) {
        return res.status(400).send("Name must contain only letters!");
    }

    if (name.trim().length < 3) {
        return res.status(400).send("Name must have at least 3 characters!");
    }

    // Location Validation
    if (typeof location !== "string" || location.trim().length < 2) {
        return res.status(400).send("Enter a valid location!");
    }

    // Blood Group Validation
    const validBloodGroups = [
        "A+", "A-", "B+", "B-",
        "AB+", "AB-", "O+", "O-"
    ];

    if (!validBloodGroups.includes(blood)) {
        return res.status(400).send("Invalid Blood Group!");
    }

    // Age Validation
    if (
        !Number.isInteger(Number(age)) ||
        Number(age) < 18 ||
        Number(age) > 100
    ) {
        return res.status(400).send("Enter a valid age (18-100)!");
    }

    // Phone Validation
    if (!/^[6-9][0-9]{9}$/.test(phone)) {
        return res.status(400).send(
            "Enter a valid 10-digit Indian mobile number!"
        );
    }

    // Insert Donor into MySQL
    const sql = `INSERT INTO donors
    (name, age, gender, blood_group, location, phone)
    VALUES (?, ?, ?, ?, ?, ?)`;

    db.query(
        sql,
        [name.trim(), Number(age), gender, blood, location.trim(), phone],
        (err, result) => {

            if (err) {
                console.log(err);

                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(400).send(
                        "This phone number is already registered!"
                    );
                }

                return res.status(500).send("Database Error!");
            }

            return res.send("Donor Registered Successfully!");
        }
    );
});

// Display Donors API
app.get("/donors", (req, res) => {

    const sql = "SELECT * FROM donors ORDER BY id DESC";

    db.query(sql, (err, results) => {

        if (err) {
            return res.status(500).send("Database Error!");
        }

        res.json(results);
    });
});
// Delete Donor API
app.delete("/donors/:id", (req, res) => {

    const id = req.params.id;

    db.query(
        "DELETE FROM donors WHERE id = ?",
        [id],
        (err, result) => {

            if (err) {
                return res.status(500).send("Database Error!");
            }

            if (result.affectedRows === 0) {
                return res.status(404).send("Donor Not Found!");
            }

            res.send("Donor Deleted Successfully!");
        }
    );
});
// Start Server
app.listen(3000, () => {
    console.log("LifeLine Server running on port 3000");
});
