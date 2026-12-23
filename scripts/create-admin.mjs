
/**
 * SEAD - One-time Administrator Account Setup
 *
 * Run from the SEAD project root:
 * node scripts/create-admin.mjs
 *
 * Creates a separate administrator account.
 * Never promotes or modifies an existing account.
 */

import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

// Load environment variables from .env.local
const envPath = path.resolve(process.cwd(), ".env.local");

if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf8");

  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);

    if (!match) continue;

    const key = match[1].trim();
    let value = match[2].trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("MONGODB_URI is missing from .env.local");
  process.exit(1);
}

// Read password without displaying its characters
function readHiddenPassword(prompt) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
      reject(new Error("Please run this script in the VS Code terminal."));
      return;
    }

    stdout.write(prompt);

    let password = "";

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
    };

    const onData = (chunk) => {
      const key = chunk.toString("utf8");

      if (key === "\u0003") {
        cleanup();
        stdout.write("\n");
        reject(new Error("Operation cancelled."));
        return;
      }

      if (key === "\r" || key === "\n") {
        cleanup();
        stdout.write("\n");
        resolve(password);
        return;
      }

      if (key === "\u007f" || key === "\b") {
        if (password.length > 0) {
          password = password.slice(0, -1);
          stdout.write("\b \b");
        }
        return;
      }

      if (key.length === 1 && key >= " ") {
        password += key;
        stdout.write("*");
      }
    };

    stdin.setEncoding("utf8");
    stdin.resume();
    stdin.setRawMode(true);
    stdin.on("data", onData);
  });
}

const rl = readline.createInterface({
  input: stdin,
  output: stdout,
});

const client = new MongoClient(uri);

try {
  console.log("\n================================");
  console.log("     SEAD ADMIN ACCOUNT SETUP");
  console.log("================================\n");

  const fullName = (
    await rl.question("Administrator full name: ")
  ).trim();

  const email = (
    await rl.question("Administrator email: ")
  ).trim().toLowerCase();

  const institution = (
    await rl.question("Institution (press Enter for SEAD Administration): ")
  ).trim() || "SEAD Administration";

  if (!fullName || !email) {
    throw new Error("Name and email are required.");
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email)) {
    throw new Error("Please enter a valid email address.");
  }

  const password = await readHiddenPassword(
    "Create administrator password: "
  );

  const confirmPassword = await readHiddenPassword(
    "Confirm administrator password: "
  );

  if (password.length < 12 || password.length > 128) {
    throw new Error("Password must contain between 12 and 128 characters.");
  }

  if (password !== confirmPassword) {
    throw new Error("Passwords do not match.");
  }

  // Connect to existing SEAD database
  console.log("\nConnecting to MongoDB Atlas...");

  await client.connect();

  const db = client.db("sead");
  const users = db.collection("users");

  // Never overwrite or promote an existing account
  const existingUser = await users.findOne({ email });

  if (existingUser) {
    throw new Error(
      "This email already exists. No account was changed. Use a different email."
    );
  }

  // Securely hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create a separate administrator account
  await users.insertOne({
    fullName,
    email,
    phone: "",
    institution,
    role: "admin",
    passwordHash,
    isActive: true,
    createdAt: new Date(),
  });

  console.log("\n================================");
  console.log("ADMIN ACCOUNT CREATED SUCCESSFULLY");
  console.log("================================");
  console.log("Name:", fullName);
  console.log("Email:", email);
  console.log("Role: admin");
  console.log("Status: Active");
  console.log("\nYou can now log in to SEAD using this account.");

} catch (error) {
  console.error("\nAdmin setup failed:", error.message);
  process.exitCode = 1;

} finally {
  rl.close();
  await client.close();
}
