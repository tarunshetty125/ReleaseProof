import { Schema, type Connection, type HydratedDocument, type Model } from "mongoose";

export interface UserEntity {
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<UserEntity>;
export type UserModel = Model<UserEntity>;

const userSchema = new Schema<UserEntity>(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true, strict: true, collection: "users" },
);

userSchema.index({ email: 1 }, { unique: true });

export function getUserModel(connection: Connection): UserModel {
  return connection.modelNames().includes("User")
    ? connection.model<UserEntity>("User")
    : connection.model<UserEntity>("User", userSchema);
}
