require("dotenv").config();

const { REST, Routes } = require("discord.js");
const { commandPayload } = require("./commands");

async function main() {
  const token = process.env.DISCORD_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const guildIds = (process.env.DISCORD_GUILD_IDS || process.env.DISCORD_GUILD_ID || "")
    .split(",")
    .map((guildId) => guildId.trim())
    .filter(Boolean);

  if (!token || !clientId) {
    throw new Error("DISCORD_TOKEN and DISCORD_CLIENT_ID are required.");
  }

  const rest = new REST({ version: "10" }).setToken(token);

  if (guildIds.length === 0) {
    await rest.put(Routes.applicationCommands(clientId), { body: commandPayload });
    console.log(`Registered ${commandPayload.length} global commands.`);
    return;
  }

  let failed = 0;

  for (const guildId of guildIds) {
    try {
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
        body: commandPayload,
      });
      console.log(`Registered ${commandPayload.length} commands for guild ${guildId}.`);
    } catch (error) {
      failed += 1;
      console.error(`Failed to register commands for guild ${guildId}.`);
      console.error(error);
    }
  }

  if (failed > 0) {
    throw new Error(`${failed} guild command registration(s) failed.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
