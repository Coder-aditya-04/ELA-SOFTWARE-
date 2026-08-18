/**
 * One-time bootstrap: seeds the receipt number counter so the digital
 * series continues from ELA's paper receipt book instead of colliding with it.
 *
 * Requires a service account key — see scripts/seedDirector.ts for setup.
 *
 * Usage:
 *   npm run seed:counters -- --seq 90
 *   npm run seed:counters -- --seq 90 --fy 26-27   (defaults to the current FY)
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { financialYear } from '@ela/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const seqArg = arg('seq');
  const fy = arg('fy') ?? financialYear(new Date());

  if (!seqArg || Number.isNaN(Number(seqArg))) {
    console.error('Usage: npm run seed:counters -- --seq 90 [--fy 26-27]');
    process.exit(1);
  }
  const seq = Number(seqArg);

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

  const db = getFirestore();
  const ref = db.doc(`counters/receipt_${fy}`);
  const existing = await ref.get();
  if (existing.exists) {
    console.error(
      `counters/receipt_${fy} already has seq=${existing.data()!.seq}. Refusing to overwrite — delete it manually first if that's really what you want.`
    );
    process.exit(1);
  }

  await ref.set({ seq });
  console.log(`Seeded counters/receipt_${fy} at seq=${seq}. Next receipt will be ${seq + 1}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
