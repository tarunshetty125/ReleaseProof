import type { Connection } from "mongoose";

import { getUserModel } from "./user.model.js";
import {
  toUserCredentials,
  toUserRecord,
  type UserCredentials,
  type UserRecord,
} from "./user.mapper.js";

export interface CreateUserRecord {
  name: string;
  email: string;
  passwordHash: string;
}

export interface UserRepository {
  create(input: CreateUserRecord): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findCredentialsByEmail(email: string): Promise<UserCredentials | null>;
  findById(id: string): Promise<UserRecord | null>;
  ensureIndexes(): Promise<void>;
}

export function createUserRepository(connection: Connection): UserRepository {
  const model = getUserModel(connection);

  return {
    async create(input) {
      const document = await model.create(input);
      return toUserRecord(document);
    },
    async findByEmail(email) {
      const document = await model.findOne({ email }).exec();
      return document === null ? null : toUserRecord(document);
    },
    async findCredentialsByEmail(email) {
      const document = await model.findOne({ email }).select("+passwordHash").exec();
      return document === null ? null : toUserCredentials(document);
    },
    async findById(id) {
      const document = await model.findById(id).exec();
      return document === null ? null : toUserRecord(document);
    },
    async ensureIndexes() {
      await model.createIndexes();
    },
  };
}
