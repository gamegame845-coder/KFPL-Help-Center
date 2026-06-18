require("dotenv").config();

const clientId = process.env.DISCORD_CLIENT_ID;

if (!clientId) {
  throw new Error("DISCORD_CLIENT_ID is required.");
}

const permissions = [
  16, // Manage Channels
  1024, // View Channels
  2048, // Send Messages
  16384, // Embed Links
  32768, // Attach Files
  65536, // Read Message History
].reduce((sum, value) => sum + value, 0);

const url = new URL("https://discord.com/oauth2/authorize");
url.searchParams.set("client_id", clientId);
url.searchParams.set("permissions", String(permissions));
url.searchParams.set("integration_type", "0");
url.searchParams.set("scope", "bot applications.commands");

console.log(url.toString());
