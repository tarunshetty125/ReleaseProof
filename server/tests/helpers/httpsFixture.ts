import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface TlsFixture {
  directory: string;
  caCert: string;
  serverCert: string;
  serverKey: string;
  wrongHostCert: string;
  wrongHostKey: string;
  untrustedCert: string;
  untrustedKey: string;
  cleanup(): void;
}

function openssl(args: string[]): void {
  execFileSync("openssl", args, { stdio: "ignore" });
}

export function createTlsFixture(): TlsFixture {
  const directory = mkdtempSync(join(tmpdir(), "releaseproof-tls-"));
  const caKey = join(directory, "ca.key");
  const caCert = join(directory, "ca.crt");
  const serverKey = join(directory, "server.key");
  const serverCsr = join(directory, "server.csr");
  const serverCert = join(directory, "server.crt");
  const wrongKey = join(directory, "wrong.key");
  const wrongCsr = join(directory, "wrong.csr");
  const wrongCert = join(directory, "wrong.crt");
  const untrustedKey = join(directory, "untrusted.key");
  const untrustedCert = join(directory, "untrusted.crt");
  const serial = join(directory, "ca.srl");
  const extensions = join(directory, "extensions.cnf");

  openssl([
    "req",
    "-x509",
    "-newkey",
    "rsa:2048",
    "-nodes",
    "-keyout",
    caKey,
    "-out",
    caCert,
    "-subj",
    "/CN=ReleaseProof Test CA",
    "-days",
    "1",
  ]);
  openssl([
    "req",
    "-newkey",
    "rsa:2048",
    "-nodes",
    "-keyout",
    serverKey,
    "-out",
    serverCsr,
    "-subj",
    "/CN=public.example.test",
  ]);
  writeFileSync(extensions, "subjectAltName=DNS:localhost\n");
  openssl([
    "x509",
    "-req",
    "-in",
    serverCsr,
    "-CA",
    caCert,
    "-CAkey",
    caKey,
    "-CAcreateserial",
    "-CAserial",
    serial,
    "-out",
    serverCert,
    "-days",
    "1",
    "-sha256",
    "-extfile",
    extensions,
  ]);

  openssl([
    "req",
    "-newkey",
    "rsa:2048",
    "-nodes",
    "-keyout",
    wrongKey,
    "-out",
    wrongCsr,
    "-subj",
    "/CN=other.example.test",
  ]);
  writeFileSync(extensions, "subjectAltName=DNS:other.example.test\n");
  openssl([
    "x509",
    "-req",
    "-in",
    wrongCsr,
    "-CA",
    caCert,
    "-CAkey",
    caKey,
    "-CAserial",
    serial,
    "-out",
    wrongCert,
    "-days",
    "1",
    "-sha256",
    "-extfile",
    extensions,
  ]);

  openssl([
    "req",
    "-x509",
    "-newkey",
    "rsa:2048",
    "-nodes",
    "-keyout",
    untrustedKey,
    "-out",
    untrustedCert,
    "-subj",
    "/CN=public.example.test",
    "-days",
    "1",
    "-addext",
    "subjectAltName=DNS:localhost",
  ]);

  return {
    directory,
    caCert: readFileSync(caCert, "utf8"),
    serverCert: readFileSync(serverCert, "utf8"),
    serverKey: readFileSync(serverKey, "utf8"),
    wrongHostCert: readFileSync(wrongCert, "utf8"),
    wrongHostKey: readFileSync(wrongKey, "utf8"),
    untrustedCert: readFileSync(untrustedCert, "utf8"),
    untrustedKey: readFileSync(untrustedKey, "utf8"),
    cleanup: () => rmSync(directory, { recursive: true, force: true }),
  };
}
