#!/usr/bin/env node
"use strict";

/*
========================================================
 OZENTIME FEEDBACK PIPELINE v0.1
========================================================
Purpose:
  1. Accept feedback as JSON
  2. Validate input
  3. Normalize data
  4. Generate a unique feedback ID
  5. Save a private JSON record

Input:
  JSON file argument OR JSON via stdin

Output:
  ./output/FB-XXXXXXXX-XXXXXX.json

This version does NOT:
  - Send emails
  - Publish feedback
  - Connect to GitHub
  - Expose customer data publicly
========================================================
*/

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// ------------------------------------------------------
// ERROR HANDLER
// ------------------------------------------------------

function fail(message) {
    console.error(`Pipeline error: ${message}`);
    process.exit(1);
}

// ------------------------------------------------------
// INPUT HANDLER
// ------------------------------------------------------

function readInput() {

    const file = process.argv[2];

    // Read JSON from a file
    if (file && file !== "-") {

        if (!fs.existsSync(file)) {
            fail(`Input file not found: ${file}`);
        }

        try {
            return JSON.parse(fs.readFileSync(file, "utf8"));
        }
        catch (error) {
            fail("Invalid JSON in input file.");
        }
    }

    // Read JSON from stdin
    if (!process.stdin.isTTY) {

        const raw = fs.readFileSync(0, "utf8");

        if (raw.trim()) {
            try {
                return JSON.parse(raw);
            }
            catch (error) {
                fail("Invalid JSON received through stdin.");
            }
        }
    }

    fail("Provide a JSON file or pipe JSON through stdin.");
}

// ------------------------------------------------------
// TEXT CLEANING
// ------------------------------------------------------

function cleanText(value, maxLength) {

    if (typeof value !== "string") {
        return "";
    }

    return value.trim().slice(0, maxLength);
}

// ------------------------------------------------------
// EMAIL VALIDATION
// ------------------------------------------------------

function validateEmail(email) {

    if (!email) {
        return true;
    }

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ------------------------------------------------------
// ID GENERATOR
// ------------------------------------------------------

function generateFeedbackId() {

    const date = new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "");

    const random = crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase();

    return `FB-${date}-${random}`;
}

// ------------------------------------------------------
// PIPELINE START
// ------------------------------------------------------

console.log("========================================");
console.log(" OZENTIME FEEDBACK PIPELINE");
console.log(" Version: 0.1");
console.log("========================================");

const input = readInput();

// ------------------------------------------------------
// EXTRACT AND NORMALIZE DATA
// ------------------------------------------------------

const customer = cleanText(input.customer, 120);

const email = cleanText(input.email, 254);

const subject = cleanText(input.subject, 200);

const feedback = cleanText(input.feedback, 5000);

const category = cleanText(input.category, 40) || "general";

// ------------------------------------------------------
// VALIDATION
// ------------------------------------------------------

if (!subject) {
    fail("Subject is required.");
}

if (!feedback) {
    fail("Feedback is required.");
}

const allowedCategories = [
    "general",
    "bug",
    "feature",
    "security",
    "performance",
    "other"
];

if (!allowedCategories.includes(category)) {
    fail("Invalid feedback category.");
}

if (!validateEmail(email)) {
    fail("Invalid email format.");
}

// ------------------------------------------------------
// CREATE RECORD
// ------------------------------------------------------

const now = new Date();

const feedbackId = generateFeedbackId();

const record = {

    id: feedbackId,

    createdAt: now.toISOString(),

    customer: customer || "Anonymous",

    email: email || null,

    subject: subject,

    feedback: feedback,

    category: category,

    status: "received",

    publicDisplay: false,

    reply: null,

    internalNotes: "",

    pipelineVersion: "0.1"
};

// ------------------------------------------------------
// OUTPUT DIRECTORY
// ------------------------------------------------------

const outputDirectory = process.env.OZENTIME_OUTPUT_DIR
    || path.join(process.cwd(), "output");

fs.mkdirSync(outputDirectory, {
    recursive: true
});

// ------------------------------------------------------
// SAVE RECORD
// ------------------------------------------------------

const outputFile = path.join(
    outputDirectory,
    `${feedbackId}.json`
);

fs.writeFileSync(
    outputFile,
    JSON.stringify(record, null, 2),
    {
        encoding: "utf8",
        mode: 0o600
    }
);

// ------------------------------------------------------
// PIPELINE RESULT
// ------------------------------------------------------

console.log("");
console.log("Feedback processed successfully!");
console.log("----------------------------------------");
console.log(`Feedback ID : ${feedbackId}`);
console.log(`Status      : ${record.status}`);
console.log(`Category    : ${record.category}`);
console.log(`Public      : ${record.publicDisplay}`);
console.log(`Output      : ${outputFile}`);
console.log("----------------------------------------");
console.log("");

console.log(
    JSON.stringify(
        {
            success: true,
            id: feedbackId,
            status: record.status,
            publicDisplay: record.publicDisplay,
            outputFile: outputFile
        },
        null,
        2
    )
);

console.log("");
console.log("Pipeline completed.");
