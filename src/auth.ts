/**
 * Codex OAuth flow — mirrors OpenClaw's onboarding for OpenAI subscription auth.
 *
 * Run with: npm run auth
 *
 * Opens a browser to OpenAI's OAuth, catches the callback, exchanges the code
 * for tokens, and writes them to .env.
 */

import crypto from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";

const OPENAI_AUTH_URL = "https://auth.openai.com/oauth/authorize";
const OPENAI_TOKEN_URL = "https://auth.openai.com/oauth/token";
const CLIENT_ID = "app-flux-claw";
const REDIRECT_URI = "http://127.0.0.1:1455/auth/callback";
const SCOPE = "openai.chat openai.models.read";

/** Generate PKCE challenge pair */
function generatePKCE(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
  return { verifier, challenge };
}

/** Build the authorization URL */
function buildAuthURL(challenge: string, state: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: SCOPE,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  return `${OPENAI_AUTH_URL}?${params}`;
}

/** Exchange authorization code for tokens */
async function exchangeCode(
  code: string,
  verifier: string,
): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const res = await fetch(OPENAI_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: CLIENT_ID,
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: verifier,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Token exchange failed (${res.status}): ${text}`);
  }

  return res.json();
}

/** Update .env file with new tokens */
function updateEnvFile(accessToken: string, refreshToken: string): void {
  const envPath = ".env";
  let content = existsSync(envPath) ? readFileSync(envPath, "utf-8") : "";

  const updates: Record<string, string> = {
    OPENAI_CODEX_ACCESS_TOKEN: accessToken,
    OPENAI_CODEX_REFRESH_TOKEN: refreshToken,
    OPENAI_MODEL: "gpt-5.4-codex",
  };

  for (const [key, value] of Object.entries(updates)) {
    const regex = new RegExp(`^${key}=.*$`, "m");
    if (regex.test(content)) {
      content = content.replace(regex, `${key}=${value}`);
    } else {
      content += `\n${key}=${value}`;
    }
  }

  writeFileSync(envPath, content.trim() + "\n");
}

/** Main auth flow */
async function main(): Promise<void> {
  const { verifier, challenge } = generatePKCE();
  const state = crypto.randomBytes(16).toString("hex");
  const authURL = buildAuthURL(challenge, state);

  console.log("\n🔑 Flux-Claw — OpenAI Codex OAuth Setup\n");
  console.log("Opening your browser to authorize with OpenAI...\n");
  console.log(`If it doesn't open, visit:\n${authURL}\n`);

  // Try to open browser
  const { exec } = await import("node:child_process");
  const openCmd =
    process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "start"
        : "xdg-open";
  exec(`${openCmd} "${authURL}"`);

  // Start callback server
  return new Promise((resolve, reject) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url!, `http://127.0.0.1:1455`);

      if (url.pathname !== "/auth/callback") {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      const code = url.searchParams.get("code");
      const returnedState = url.searchParams.get("state");
      const error = url.searchParams.get("error");

      if (error) {
        res.writeHead(400);
        res.end(`Authorization error: ${error}`);
        server.close();
        reject(new Error(error));
        return;
      }

      if (returnedState !== state) {
        res.writeHead(400);
        res.end("State mismatch — possible CSRF attack");
        server.close();
        reject(new Error("State mismatch"));
        return;
      }

      if (!code) {
        res.writeHead(400);
        res.end("No authorization code received");
        server.close();
        reject(new Error("No code"));
        return;
      }

      try {
        console.log("📨 Received authorization code, exchanging for tokens...");
        const tokens = await exchangeCode(code, verifier);

        updateEnvFile(tokens.access_token, tokens.refresh_token);

        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(`
          <html><body style="font-family:system-ui;text-align:center;padding:60px">
            <h1>✅ Flux-Claw Authorized!</h1>
            <p>You can close this window and return to your terminal.</p>
          </body></html>
        `);

        console.log("\n✅ Authorization successful!");
        console.log("   Tokens saved to .env");
        console.log("   Model set to gpt-5.4-codex");
        console.log("\n   Start chatting: npm run dev\n");
      } catch (err) {
        res.writeHead(500);
        res.end("Token exchange failed");
        reject(err);
        return;
      }

      server.close();
      resolve();
    });

    server.listen(1455, "127.0.0.1", () => {
      console.log("⏳ Waiting for OAuth callback on port 1455...\n");
    });
  });
}

main().catch((err) => {
  console.error("Auth failed:", err.message);
  process.exit(1);
});
