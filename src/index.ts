import { createBot } from "./bot.js";
import { config } from "./config.js";
import { useCodexAuth } from "./config.js";

async function main(): Promise<void> {
  console.log(`
  ╔═══════════════════════════════╗
  ║        ⚡ Flux-Claw ⚡        ║
  ║   OpenClaw, but simplified    ║
  ╚═══════════════════════════════╝
  `);

  console.log(`  Model:  ${config.model}`);
  console.log(`  Auth:   ${useCodexAuth() ? "Codex OAuth" : "API Key"}`);
  console.log(`  Admin:  ${config.adminUserId ?? "not set"}\n`);

  const bot = createBot();

  // Graceful shutdown
  const stop = () => {
    console.log("\nShutting down...");
    bot.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  // Start polling
  console.log("  🚀 Bot is running! Send a message on Telegram.\n");
  await bot.start();
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
