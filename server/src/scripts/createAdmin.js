/* Creates (or resets the password of) an admin: npm run create-admin -- email@x.com "Password123" "Name" */
import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { User } from '../models/User.js';

const [email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD, name = 'Admin'] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error('Usage: npm run create-admin -- email@example.com "at-least-8-characters" "Name"');
  process.exit(1);
}

await connectDb();
const user = (await User.findOne({ email: email.toLowerCase() })) || new User({ email, name });
user.password = password;
user.role = 'admin';
user.active = true;
await user.save();
console.log(`Admin ready: ${user.email}`);
await mongoose.disconnect();
