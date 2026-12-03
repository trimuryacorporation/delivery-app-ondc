import mongoose from 'mongoose';
export async function connectDB(uri) {
  if (!uri) throw new Error('MONGODB_URI (or MONGO_URI) is missing. Configure Atlas or a local MongoDB URI in backend/.env.');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected: ${mongoose.connection.name} (${mongoose.connection.host})`);
}
