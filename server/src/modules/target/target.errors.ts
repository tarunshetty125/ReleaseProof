export type TargetErrorCode =
  | "TARGET_NOT_ALLOWED"
  | "TARGET_DNS_FAILED"
  | "TARGET_TIMEOUT"
  | "TARGET_TLS_FAILED"
  | "TARGET_REDIRECT"
  | "TARGET_RESPONSE_TOO_LARGE"
  | "TARGET_CONTENT_ENCODING"
  | "TARGET_NETWORK_ERROR";

export class TargetError extends Error {
  public readonly code: TargetErrorCode;

  public constructor(code: TargetErrorCode, message: string) {
    super(message);
    this.name = "TargetError";
    this.code = code;
  }
}
