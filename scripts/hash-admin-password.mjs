import { randomBytes, scryptSync } from "node:crypto";
import process from "node:process";

const input = process.stdin;
if (!input.isTTY || typeof input.setRawMode !== "function") {
  process.stderr.write("Run `npm run admin:hash` in a terminal to enter the password without echo.\n");
  process.exit(1);
}

let password = "";
process.stdout.write("Enter the teacher password (minimum 8 characters): ");
input.setRawMode(true);
input.resume();
input.on("data", (chunk) => {
  for (const character of chunk.toString("utf8")) {
    if (character === "\u0003") {
      process.stdout.write("\nCancelled.\n");
      process.exit(1);
    }
    if (character === "\r" || character === "\n") {
      input.setRawMode(false);
      process.stdout.write("\n");
      if (password.length < 8) {
        process.stderr.write("Password must contain at least 8 characters.\n");
        process.exit(1);
      }
      const salt = randomBytes(16);
      const derivedKey = scryptSync(password, salt, 64);
      process.stdout.write(`ADMIN_PASSWORD_HASH=scrypt$${salt.toString("hex")}$${derivedKey.toString("hex")}\n`);
      process.stdout.write("When saving this value in .env.local, escape each $ as \\$. Use the unescaped value in Vercel Environment Variables.\n");
      password = "";
      process.exit(0);
    }
    if (character === "\u007f" || character === "\b") {
      password = password.slice(0, -1);
      continue;
    }
    password += character;
  }
});
