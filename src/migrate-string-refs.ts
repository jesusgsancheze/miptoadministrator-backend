/**
 * One-shot migration: convert any payment reference field that is currently
 * stored as a string into a proper ObjectId. Safe to re-run.
 *
 * Run with:  npx ts-node src/migrate-string-refs.ts
 */
import 'dotenv/config';
import mongoose from 'mongoose';

const REF_FIELDS = [
  'period',
  'account',
  'paymentType',
  'payee',
  'project',
  'personalCategory',
];

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mipto_administrator';
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  if (!db) throw new Error('No database connection.');

  console.log('Connected to', uri);

  // Payments are the main offender. Also touch incomes and loans for safety.
  for (const collName of ['payments', 'incomes', 'loans']) {
    const coll = db.collection(collName);
    let total = 0;
    let fixed = 0;
    const cursor = coll.find({});
    while (await cursor.hasNext()) {
      const doc = await cursor.next();
      if (!doc) continue;
      total += 1;
      const update: Record<string, any> = {};
      for (const f of REF_FIELDS) {
        const v = (doc as any)[f];
        if (typeof v === 'string' && mongoose.Types.ObjectId.isValid(v)) {
          update[f] = new mongoose.Types.ObjectId(v);
        }
      }
      if (Object.keys(update).length) {
        await coll.updateOne({ _id: doc._id }, { $set: update });
        fixed += 1;
      }
    }
    console.log(`  ${collName}: scanned ${total}, fixed ${fixed}`);
  }

  await mongoose.disconnect();
  console.log('Migration complete.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
