require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Events, Partials } = require('discord.js');
const { loadCommands } = require('./src/commandLoader');
const db = require('./src/database');
const { startScheduler, stopScheduler } = require('./src/scheduler');
const { tryTokenDrop, announceDrop } = require('./src/economy');
const { safeReply, errorEmbed } = require('./src/utils');
const { isAdmin } = require('./src/utils');
const path = require('node:path');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

client.commands = new Collection();

const commands = loadCommands(path.join(__dirname, 'commands'));
for (const command of commands) {
  client.commands.set(command.data.name, command);
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`[shadow-bot] Logged in as ${readyClient.user.tag} (${readyClient.user.id})`);
  console.log(`[shadow-bot] Serving ${readyClient.guilds.cache.size} server(s) with ${commands.length} slash commands.`);

  for (const guild of readyClient.guilds.cache.values()) {
    db.ensureConfig(guild.id);
  }

  startScheduler(readyClient);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) {
    console.warn(`[shadow-bot] Unknown command received: ${interaction.commandName}`);
    return;
  }

  if (!interaction.inGuild()) {
    await safeReply(interaction, { embeds: [errorEmbed('Use Shadow Bot inside a server, not in DMs.')] });
    return;
  }

  if (command.adminOnly && !isAdmin(interaction)) {
    await safeReply(interaction, {
      embeds: [errorEmbed('⛔ You need the **Manage Server** permission to use this command.')],
    });
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(`[shadow-bot] Error in /${interaction.commandName}:`, error);
    await safeReply(interaction, {
      embeds: [errorEmbed('💥 Something went wrong while running that command. The error has been logged. Please try again.')],
    });
  }
});

client.on(Events.MessageCreate, async (message) => {
  try {
    const result = tryTokenDrop(message);
    if (result) await announceDrop(message, result);
  } catch (error) {
    console.error('[shadow-bot] Error handling message:', error);
  }
});

client.on(Events.GuildCreate, (guild) => {
  db.ensureConfig(guild.id);
});

client.on(Events.Error, (error) => console.error('[shadow-bot] Client error:', error));
client.on(Events.ShardError, (error) => console.error('[shadow-bot] Shard error:', error));

process.on('unhandledRejection', (error) => {
  console.error('[shadow-bot] Unhandled rejection:', error);
});

function shutdown(signal) {
  console.log(`[shadow-bot] ${signal} received. Shutting down cleanly...`);
  stopScheduler();
  client.destroy();
  try {
    db.close();
  } catch {
    // Already closed.
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (!process.env.DISCORD_TOKEN) {
  console.error('[shadow-bot] DISCORD_TOKEN is missing. Copy .env.example to .env and paste your bot token.');
  process.exit(1);
}

client.login(process.env.DISCORD_TOKEN).catch((error) => {
  console.error('[shadow-bot] Failed to log in. Check your DISCORD_TOKEN:', error.message);
  process.exit(1);
});
