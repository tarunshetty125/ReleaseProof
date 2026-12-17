import type { UserDto } from "@releaseproof/contracts";

import type { UserDocument } from "./user.model.js";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCredentials {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
}

export function toUserRecord(document: UserDocument): UserRecord {
  return {
    id: document._id.toString(),
    name: document.name,
    email: document.email,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

export function toUserCredentials(document: UserDocument): UserCredentials {
  return {
    id: document._id.toString(),
    name: document.name,
    email: document.email,
    passwordHash: document.passwordHash,
  };
}

export function toUserDto(user: UserRecord | UserCredentials): UserDto {
  return { id: user.id, name: user.name, email: user.email };
}
