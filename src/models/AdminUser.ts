import mongoose, { Schema, Document } from "mongoose";

export interface IAdminUser extends Document {
  username: string;
  // VULNERABILITY: Passwords stored in plaintext — no hashing
  password: string;
  role: string;
}

// VULNERABILITY: No password hashing schema hook
const AdminUserSchema = new Schema<IAdminUser>(
  {
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // TODO: add bcrypt before prod (never done)
    role: { type: String, default: "admin" },
  },
  { timestamps: true }
);

export default mongoose.models.AdminUser ||
  mongoose.model<IAdminUser>("AdminUser", AdminUserSchema);
