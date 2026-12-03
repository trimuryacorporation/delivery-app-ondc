import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/index.js';
const email=process.env.BOOTSTRAP_ADMIN_EMAIL;const password=process.env.BOOTSTRAP_ADMIN_PASSWORD;
if(!email||!password||password==='change-this-before-use'||password.length<12){console.error('Set BOOTSTRAP_ADMIN_EMAIL and a unique BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters in backend/.env');process.exit(1);}
await connectDB(process.env.MONGODB_URI||process.env.MONGO_URI);
const existing=await User.findOne({role:'SUPER_ADMIN'});
if(existing){console.error('A Super Admin already exists; refusing to reset or create another.');process.exit(1);}
await User.create({name:'Trimurya Super Admin',email,passwordHash:await bcrypt.hash(password,12),role:'SUPER_ADMIN',active:true,permissions:['*']});
console.log(`Created initial Super Admin ${email}`);process.exit(0);
