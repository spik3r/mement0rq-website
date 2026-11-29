import { createHash, timingSafeEqual } from "node:crypto";

export type ViewerCredentials = {
  OOB_VIEW_USERNAME?: string;
  OOB_VIEW_PASSWORD?: string;
  OOB_VIEW_WORK_USERNAME?: string;
  OOB_VIEW_WORK_PASSWORD?: string;
  OOB_VIEW_WORK_EXPIRES_AT?: string;
};

function sameValue(input: string, expected: string): boolean {
  const actualDigest = createHash("sha256").update(input).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(actualDigest, expectedDigest);
}

export function verifyViewer(inputUsername: string, inputPassword: string, credentials: ViewerCredentials, now = Date.now()): boolean {
  const { OOB_VIEW_USERNAME: username, OOB_VIEW_PASSWORD: password } = credentials;
  if (!username || !password) return false;
  const primary = sameValue(inputUsername, username) && sameValue(inputPassword, password);

  const { OOB_VIEW_WORK_USERNAME: workUsername, OOB_VIEW_WORK_PASSWORD: workPassword, OOB_VIEW_WORK_EXPIRES_AT: expiresAt } = credentials;
  const expiry = expiresAt ? Date.parse(expiresAt) : NaN;
  const workActive = Boolean(workUsername && workPassword && Number.isFinite(expiry) && now < expiry);
  const work = workActive && sameValue(inputUsername, workUsername!) && sameValue(inputPassword, workPassword!);
  return primary || work;
}
