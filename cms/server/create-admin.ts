/**
 * Create (or reset the password of) an admin user from the command line:
 *   npm run create-admin -- you@example.com "Your Name"
 * You'll be prompted for the password.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import readline from 'node:readline/promises';
import { db, ensureDb } from './db';

const [email, ...nameParts] = process.argv.slice(2);
if (!email) { console.error('Usage: npm run create-admin -- <email> "<name>"'); process.exit(1); }

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question('Password (min 10 chars): ');
  rl.close();
  if (password.length < 10) { console.error('Password too short.'); process.exit(1); }

  await ensureDb();
  await db().query(
    `INSERT INTO admin_users (email, name, password_hash, role) VALUES ($1,$2,$3,'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
    [email.toLowerCase(), nameParts.join(' ') || 'Administrator', await bcrypt.hash(password, 12)],
  );
  console.log(`Admin ${email} is ready.`);
  await db().end();
}

main().catch((e) => { console.error(e); process.exit(1); });
