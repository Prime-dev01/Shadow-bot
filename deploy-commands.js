require('dotenv').config();
const { REST, Routes } = require('discord.js');
const path = require('node:path');
const { loadCommands } = require('./src/commandLoader');

async function main() {
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    console.error('DISCORD_TOKEN is missing. Copy .env.example to .env and paste your bot token.');
    process.exit(1);
  }

  const commands = loadCommands(path.join(__dirname, 'commands'));
  const bodies = commands.map((c) => c.data.toJSON());

  const rest = new REST().setToken(token);
  const app = await rest.get(Routes.oauth2CurrentApplication());
  const clientId = app.id;

  const args = process.argv.slice(2);
  const guildIndex = args.indexOf('--guild');

  try {
    if (guildIndex !== -1) {
      const guildId = args[guildIndex + 1] || process.env.GUILD_ID;
      if (!guildId) {
        console.error('Usage: npm run deploy:guild -- --guild <serverId> (or set GUILD_ID in .env)');
        process.exit(1);
      }
      const data = await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: bodies });
      console.log(`Registered ${data.length} guild commands in server ${guildId}. They appear instantly.`);
    } else {
      const data = await rest.put(Routes.applicationCommands(clientId), { body: bodies });
      console.log(`Registered ${data.length} global commands. Global commands can take up to ~1 hour to appear everywhere.`);
      console.log('Tip: for instant registration while testing, run "npm run deploy:guild -- --guild <serverId>".');
    }
  } catch (error) {
    console.error('Failed to register commands:', error);
    process.exit(1);
  }
}

main();
