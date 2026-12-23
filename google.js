import { createRemoteJWKSet, jwtVerify } from "jose";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const challenges = new Map();
export function googleConfig() {
  let env = {};
  try {
    env = parseEnv(readFileSync(".env", "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT")
      console.warn("Google configuration unreadable");
  }
  const clientId = process.env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID || "";
  const mapsKey =
    process.env.GOOGLE_MAPS_API_KEY || env.GOOGLE_MAPS_API_KEY || "";
  return {
    clientId: /^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)
      ? clientId
      : "",
    mapsKey: /^AIza[\w-]{35}$/.test(mapsKey) ? mapsKey : "",
  };
}
export function issueNonce(res) {
  const now = Date.now();
  for (const [key, entry] of challenges)
    if (entry.expires <= now) challenges.delete(key);
  if (challenges.size >= 500) challenges.delete(challenges.keys().next().value);
  const key = randomBytes(32).toString("hex");
  const nonce = randomBytes(32).toString("hex");
  challenges.set(key, { nonce, expires: now + 600000 });
  res.setHeader(
    "Set-Cookie",
    "fuel_google=" +
      key +
      "; Path=/api/google; HttpOnly; SameSite=Strict; Max-Age=600",
  );
  return nonce;
}
export async function verifyGoogle(
  credential,
  cookie,
  clientId,
  keySet = keys,
) {
  const key = cookie?.match(/(?:^|; *)fuel_google=([a-f0-9]{64})/)?.[1];
  const challenge = challenges.get(key);
  challenges.delete(key);
  if (
    !challenge ||
    challenge.expires <= Date.now() ||
    !clientId ||
    typeof credential !== "string"
  )
    throw Error("Missing Google challenge");
  const { payload } = await jwtVerify(credential, keySet, {
    issuer: ["accounts.google.com", "https://accounts.google.com"],
    audience: clientId,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "iat", "sub", "nonce", "email"],
    clockTolerance: 5,
  });
  if (
    payload.nonce !== challenge.nonce ||
    payload.email_verified !== true ||
    typeof payload.email !== "string" ||
    typeof payload.sub !== "string" ||
    !payload.sub ||
    payload.iat > Date.now() / 1000 + 5 ||
    (payload.azp && payload.azp !== clientId)
  )
    throw Error("Invalid Google identity");
  return { subject: payload.sub, email: payload.email.toLowerCase() };
}
