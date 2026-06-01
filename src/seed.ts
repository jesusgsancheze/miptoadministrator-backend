/**
 * Seeds the admin user, the three accounts, and the categories observed in the
 * 2025 spreadsheet. Run with:  npm run seed
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mipto_administrator';
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Could not access the database after connecting.');

  // --- admin user ---
  const email = (process.env.ADMIN_EMAIL || 'admin@mipto.local').toLowerCase();
  const users = db.collection('users');
  if (!(await users.findOne({ email }))) {
    await users.insertOne({
      email,
      name: process.env.ADMIN_NAME || 'Luis',
      passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'changeme123', 10),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log('Created admin user:', email);
  } else {
    console.log('Admin user already exists:', email);
  }

  // --- accounts ---
  const accounts = db.collection('accounts');
  for (const name of ['Facebank', 'Bank of America', 'Binance']) {
    if (!(await accounts.findOne({ name }))) {
      await accounts.insertOne({
        name, openingBalance: 0, isActive: true,
        createdAt: new Date(), updatedAt: new Date(),
      });
      console.log('Created account:', name);
    }
  }

  // --- categories ---
  const categories = db.collection('categories');
  const seedCats: Array<[string, string]> = [
    ['Nomina', 'paymentType'],
    ['Mipto', 'paymentType'],
    ['Personal', 'paymentType'],
    ['Deuda', 'paymentType'],
    ['Familia', 'personalExpense'],
    ['Personal', 'personalExpense'],
    ['Fun / No importante', 'personalExpense'],
    ['Hogar', 'personalExpense'],
    ['Mercado', 'personalExpense'],
    ['Deuda', 'personalExpense'],
    ['Debt', 'incomeKind'],
    ['Other', 'incomeKind'],
  ];
  for (const [name, scope] of seedCats) {
    if (!(await categories.findOne({ name, scope }))) {
      await categories.insertOne({
        name, scope, color: '#64748b', isActive: true,
        createdAt: new Date(), updatedAt: new Date(),
      });
      console.log('Created category:', scope, '/', name);
    }
  }

  await mongoose.disconnect();
  console.log('Seed complete.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
