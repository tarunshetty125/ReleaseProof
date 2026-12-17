import { apiErrorResponseSchema } from "@releaseproof/contracts";
import { MongoMemoryServer } from "mongodb-memory-server";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import type { DatabaseManager } from "../../src/config/database.js";
import { createLogger } from "../../src/config/logger.js";
import { SESSION_COOKIE_NAME } from "../../src/modules/auth/auth.cookies.js";
import { JWT_AUDIENCE, JWT_ISSUER } from "../../src/modules/auth/auth.jwt.js";
import { getUserModel } from "../../src/modules/user/user.model.js";
import { createUserRepository } from "../../src/modules/user/user.repository.js";
import { createAuthTestApplication, testOrigin, validRegistration } from "../helpers/auth.js";

let mongo: MongoMemoryServer;
let databaseSequence = 0;
const databases: DatabaseManager[] = [];

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
});

afterEach(async () => {
  await Promise.all(databases.splice(0).map((database) => database.disconnect()));
});

afterAll(async () => {
  await mongo.stop();
});

async function makeApp(overrides: NodeJS.ProcessEnv = {}, logger = createLogger("fatal", false)) {
  databaseSequence += 1;
  const result = await createAuthTestApplication(
    mongo.getUri(`releaseproof_auth_${databaseSequence}`),
    overrides,
    logger,
  );
  databases.push(result.database);
  return result;
}

function cookiePair(response: request.Response): string {
  const cookie = response.headers["set-cookie"]?.[0];
  if (cookie === undefined) throw new Error("Expected a session cookie.");
  const pair = cookie.split(";")[0];
  if (pair === undefined) throw new Error("Expected a session cookie pair.");
  return pair;
}

function register(app: Parameters<typeof request>[0], overrides: Record<string, unknown> = {}) {
  return request(app)
    .post("/api/auth/register")
    .set("Origin", testOrigin)
    .send({ ...validRegistration, ...overrides });
}

async function registerAndGetCookie(app: Parameters<typeof request>[0]) {
  const response = await register(app).expect(201);
  return { response, cookie: cookiePair(response) };
}

describe("registration", () => {
  it("registers securely and sets the approved session cookie", async () => {
    const { app } = await makeApp();
    const response = await register(app).expect(201);
    expect(response.body.data.user).toMatchObject({
      name: "Demo User",
      email: "demo@releaseproof.local",
    });
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(response.body.data.user.password).toBeUndefined();
    expect(response.body.token).toBeUndefined();

    const cookie = response.headers["set-cookie"]?.[0];
    expect(cookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=7200");
    expect(cookie).not.toContain("Domain=");
    expect(cookie).not.toContain("Secure");

    const token = cookiePair(response).split("=")[1];
    if (token === undefined) throw new Error("Expected a JWT in the session cookie.");
    const payload = jwt.decode(token);
    if (
      payload === null ||
      typeof payload === "string" ||
      payload.exp === undefined ||
      payload.iat === undefined
    ) {
      throw new Error("Expected timestamp claims in the session JWT.");
    }
    expect(payload.exp - payload.iat).toBe(7200);
    expect(payload.iss).toBe(JWT_ISSUER);
    expect(payload.aud).toBe(JWT_AUDIENCE);
  });

  it("rejects invalid email and password input", async () => {
    const { app, database } = await makeApp();
    const invalidEmail = await register(app, { email: "invalid" }).expect(422);
    expect(invalidEmail.body.error.code).toBe("VALIDATION_ERROR");
    await register(app, { password: "short" }).expect(422);
    await register(app, { password: "x".repeat(73) }).expect(422);
    await expect(getUserModel(database.connection).countDocuments()).resolves.toBe(0);
  });

  it("rejects duplicate normalized email", async () => {
    const { app } = await makeApp();
    await register(app).expect(201);
    const duplicate = await register(app, { email: "  DEMO@releaseproof.local  " }).expect(409);
    expect(duplicate.body.error.code).toBe("EMAIL_ALREADY_EXISTS");
  });

  it("allows only one user during a concurrent duplicate-registration race", async () => {
    const { app, database } = await makeApp();
    const responses = await Promise.all([
      register(app, { name: "First User" }),
      register(app, { name: "Second User" }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    await expect(getUserModel(database.connection).countDocuments()).resolves.toBe(1);
  });
});

describe("login", () => {
  it("accepts valid credentials and does not return a JWT in JSON", async () => {
    const { app } = await makeApp();
    await register(app).expect(201);
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", testOrigin)
      .send({ email: validRegistration.email, password: validRegistration.password })
      .expect(200);
    expect(response.body.data.user.email).toBe(validRegistration.email);
    expect(response.body.token).toBeUndefined();
    expect(response.headers["set-cookie"]?.[0]).toContain(`${SESSION_COOKIE_NAME}=`);
  });

  it("uses identical generic failures for wrong passwords and unknown emails", async () => {
    const { app } = await makeApp();
    await register(app).expect(201);
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .set("Origin", testOrigin)
      .send({ email: validRegistration.email, password: "WrongPassword123" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .set("Origin", testOrigin)
      .send({ email: "unknown@releaseproof.local", password: "WrongPassword123" });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error).toEqual(unknownEmail.body.error);
    expect(wrongPassword.body.error.code).toBe("INVALID_CREDENTIALS");
  });
});

describe("sessions", () => {
  it("returns only the public user DTO for a valid /me request", async () => {
    const { app } = await makeApp();
    const { response: registration, cookie } = await registerAndGetCookie(app);
    const response = await request(app).get("/api/auth/me").set("Cookie", cookie).expect(200);
    expect(response.body).toEqual({ data: { user: registration.body.data.user } });
    expect(response.body.data.user.passwordHash).toBeUndefined();
  });

  it("rejects missing, invalid, expired, and wrongly signed sessions", async () => {
    const { app, config } = await makeApp();
    const { response: registration } = await registerAndGetCookie(app);
    const userId = registration.body.data.user.id as string;

    const missing = await request(app).get("/api/auth/me").expect(401);
    expect(missing.body.error.code).toBe("AUTH_REQUIRED");

    const invalid = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `${SESSION_COOKIE_NAME}=invalid`);
    expect(invalid.body.error.code).toBe("INVALID_SESSION");

    const cases = [
      jwt.sign({}, config.JWT_SECRET, {
        algorithm: "HS256",
        subject: userId,
        expiresIn: -1,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      }),
      jwt.sign({}, "a-different-secret-with-at-least-32-bytes", {
        algorithm: "HS256",
        subject: userId,
        expiresIn: 7200,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      }),
      jwt.sign({}, config.JWT_SECRET, {
        algorithm: "HS384",
        subject: userId,
        expiresIn: 7200,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      }),
      jwt.sign({}, config.JWT_SECRET, {
        algorithm: "HS256",
        subject: userId,
        expiresIn: 7200,
        issuer: "wrong-issuer",
        audience: JWT_AUDIENCE,
      }),
      jwt.sign({}, config.JWT_SECRET, {
        algorithm: "HS256",
        subject: userId,
        expiresIn: 7200,
        issuer: JWT_ISSUER,
        audience: "wrong-audience",
      }),
    ];

    for (const token of cases) {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Cookie", `${SESSION_COOKIE_NAME}=${token}`);
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe("INVALID_SESSION");
    }
  });

  it("clears the cookie and safely allows repeated logout", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerAndGetCookie(app);
    const first = await request(app)
      .post("/api/auth/logout")
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .expect(204);
    const cleared = first.headers["set-cookie"]?.[0];
    expect(cleared).toContain(`${SESSION_COOKIE_NAME}=;`);
    expect(cleared).toContain("Expires=Thu, 01 Jan 1970");
    expect(cleared).toContain("HttpOnly");
    expect(cleared).toContain("SameSite=Strict");

    const repeated = await request(app)
      .post("/api/auth/logout")
      .set("Origin", testOrigin)
      .expect(204);
    expect(repeated.body).toEqual({});
    await request(app).get("/api/auth/me").expect(401);
  });

  it("sets Secure only in production", async () => {
    const { app } = await makeApp({
      NODE_ENV: "production",
      APP_ORIGIN: "https://releaseproof.example.com",
      TRUST_PROXY_HOPS: "1",
    });
    const response = await request(app)
      .post("/api/auth/register")
      .set("Origin", "https://releaseproof.example.com")
      .send(validRegistration)
      .expect(201);
    expect(response.headers["set-cookie"]?.[0]).toContain("Secure");
  });
});

describe("request protections", () => {
  it("enforces Origin, Fetch Metadata, and JSON content type on auth mutations", async () => {
    const { app } = await makeApp();
    await request(app).post("/api/auth/register").send(validRegistration).expect(403);
    await request(app)
      .post("/api/auth/register")
      .set("Origin", "https://evil.example")
      .send(validRegistration)
      .expect(403);
    await request(app)
      .post("/api/auth/register")
      .set("Origin", testOrigin)
      .set("Sec-Fetch-Site", "cross-site")
      .send(validRegistration)
      .expect(403);
    await request(app)
      .post("/api/auth/register")
      .set("Origin", testOrigin)
      .set("Content-Type", "text/plain")
      .send("not-json")
      .expect(415);
  });

  it("rate-limits registration using injected configuration", async () => {
    const { app } = await makeApp({ AUTH_REGISTER_RATE_LIMIT_MAX: "1" });
    await register(app).expect(201);
    const response = await register(app, { email: "second@releaseproof.local" }).expect(429);
    expect(apiErrorResponseSchema.parse(response.body).error.code).toBe("RATE_LIMITED");
  });

  it("rate-limits login using injected configuration", async () => {
    const { app } = await makeApp({ AUTH_LOGIN_RATE_LIMIT_MAX: "1" });
    const body = { email: "unknown@releaseproof.local", password: "StrongDemoPass123" };
    await request(app).post("/api/auth/login").set("Origin", testOrigin).send(body).expect(401);
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", testOrigin)
      .send(body)
      .expect(429);
    expect(response.body.error.code).toBe("RATE_LIMITED");
    expect(response.body.requestId).toBe(response.headers["x-request-id"]);
  });

  it("does not log passwords, hashes, cookies, or JWTs", async () => {
    const chunks: string[] = [];
    const logger = createLogger("info", true, {
      write(chunk: string) {
        chunks.push(chunk);
      },
    });
    const { app } = await makeApp({}, logger);
    const registration = await register(app).expect(201);
    const token = cookiePair(registration).split("=")[1];
    if (token === undefined) throw new Error("Expected a JWT in the session cookie.");
    await request(app)
      .post("/api/auth/login")
      .set("Origin", testOrigin)
      .set("Cookie", cookiePair(registration))
      .send({ email: validRegistration.email, password: validRegistration.password })
      .expect(200);

    const output = chunks.join("\n");
    expect(output).not.toContain(validRegistration.password);
    expect(output).not.toContain(token);
    expect(output).not.toContain("$2b$");
    expect(output).not.toContain("releaseproof_session=" + token);
  });
});

describe("user repository", () => {
  it("excludes hashes by default and creates the unique email index", async () => {
    const { database } = await makeApp();
    const repository = createUserRepository(database.connection);
    await repository.create({
      name: "Repository User",
      email: "repository@releaseproof.local",
      passwordHash: "controlled-hash",
    });

    const publicUser = await repository.findByEmail("repository@releaseproof.local");
    expect(publicUser).not.toHaveProperty("passwordHash");
    const credentials = await repository.findCredentialsByEmail("repository@releaseproof.local");
    expect(credentials?.passwordHash).toBe("controlled-hash");

    const indexes = await getUserModel(database.connection).listIndexes();
    expect(indexes.some((index) => index.key.email === 1 && index.unique === true)).toBe(true);
  });
});
