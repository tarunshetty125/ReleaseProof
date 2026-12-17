import { createConnection, type Connection } from "mongoose";
import type { Logger } from "pino";

export interface DatabaseHealth {
  ping(): Promise<boolean>;
}

export interface DatabaseManager extends DatabaseHealth {
  readonly connection: Connection;
  state(): "connected" | "disconnected" | "connecting" | "disconnecting" | "unknown";
  disconnect(): Promise<void>;
}

interface ConnectDatabaseOptions {
  uri: string;
  logger: Logger;
  serverSelectionTimeoutMS?: number;
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "UnknownError";
}

export async function connectDatabase(options: ConnectDatabaseOptions): Promise<DatabaseManager> {
  const connection = createConnection(options.uri, {
    bufferCommands: false,
    autoIndex: false,
    ...(options.serverSelectionTimeoutMS === undefined
      ? {}
      : { serverSelectionTimeoutMS: options.serverSelectionTimeoutMS }),
  });

  try {
    await connection.asPromise();
  } catch (error) {
    await connection.close().catch(() => undefined);
    options.logger.error({ event: "database_connection_failed", errorName: errorName(error) });
    throw error;
  }

  let disconnectPromise: Promise<void> | undefined;

  return {
    connection,
    state() {
      switch (connection.readyState) {
        case 0:
          return "disconnected";
        case 1:
          return "connected";
        case 2:
          return "connecting";
        case 3:
          return "disconnecting";
        default:
          return "unknown";
      }
    },
    async ping() {
      if (connection.readyState !== 1 || connection.db === undefined) return false;

      try {
        await connection.db.admin().ping();
        return true;
      } catch {
        return false;
      }
    },
    disconnect() {
      disconnectPromise ??= connection.close().then(() => undefined);
      return disconnectPromise;
    },
  };
}
