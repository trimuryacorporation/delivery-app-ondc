import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/index.js';

if (process.env.NODE_ENV !== 'development') {
  console.error('Set NODE_ENV=development in backend/.env to seed shared development credentials.');
  process.exit(1);
}

const password = 'Kunu@123';
const accounts = [
  { name: 'Trimurya Super Admin', email: 'superadmin@trimurya.com', role: 'SUPER_ADMIN', permissions: ['*'] },
  { name: 'Trimurya Admin', email: 'admin@trimurya.com', role: 'ADMIN', city: 'Default City', zones: [], permissions: ['orders.read', 'orders.assign', 'riders.read'] },
  { name: 'Trimurya Rider', email: 'rider@trimurya.com', role: 'RIDER', city: 'Default City', zones: [] },
  { name: 'Trimurya User', email: 'user@trimurya.com', role: 'USER' }
];

try {
  await connectDB(process.env.MONGODB_URI||process.env.MONGO_URI);
  const passwordHash = await bcrypt.hash(password, 12);
  for (const account of accounts) {
    await User.findOneAndUpdate(
      { email: account.email },
      { $set: { ...account, passwordHash, active: true } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    console.log(`Seeded ${account.role}: ${account.email}`);
  }
  console.log('Development accounts are ready. Change the shared password before any non-local use.');
} catch (error) {
  console.error(`Could not seed accounts: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
