/**
 * One-time bootstrap: creates the first director account.
 * There is no in-app path to create a director — this is intentional.
 *
 * Requires a service account key with Firebase Admin rights. Either:
 *   - set GOOGLE_APPLICATION_CREDENTIALS to the key file path, or
 *   - place the key at scripts/serviceAccountKey.json (gitignored)
 *
 * Usage:
 *   npm run seed:director -- --email raginee@elanashik.in --name "Raginee" --password "TempPass123!"
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = arg('email');
  const name = arg('name');
  const password = arg('password');

  if (!email || !name || !password) {
    console.error('Usage: npm run seed:director -- --email <email> --name "<name>" --password "<password>"');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('Password must be at least 8 characters.');
    process.exit(1);
  }

  const keyPath = path.join(__dirname, 'serviceAccountKey.json');
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    initializeApp({ credential: applicationDefault() });
  } else if (existsSync(keyPath)) {
    initializeApp({ credential: cert(keyPath) });
  } else {
    console.error(
      'No credentials found. Set GOOGLE_APPLICATION_CREDENTIALS or place a service account key at scripts/serviceAccountKey.json.'
    );
    process.exit(1);
  }

  const auth = getAuth();
  const db = getFirestore();

  const existing = await auth.getUserByEmail(email).catch(() => null);
  const user = existing ?? (await auth.createUser({ email, password, displayName: name }));

  await auth.setCustomUserClaims(user.uid, { role: 'director' });

  await db.doc(`users/${user.uid}`).set(
    {
      name,
      email,
      role: 'director',
      active: true,
      createdAt: FieldValue.serverTimestamp(),
      createdBy: 'seed-script',
    },
    { merge: true }
  );

  console.log(`Director ready: ${email} (uid: ${user.uid})`);
  console.log('Sign in from the app with this email/password. The role claim is already set.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
