const fs = require('node:fs');
const path = require('node:path');

function loadCommands(commandsDir) {
  const commands = [];
  for (const entry of fs.readdirSync(commandsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
    const filePath = path.join(commandsDir, entry.name);
    const command = require(filePath);
    if (!command?.data?.name || typeof command.execute !== 'function') {
      throw new Error(`Command file ${entry.name} must export { data, execute }`);
    }
    commands.push(command);
  }
  return commands;
}

module.exports = { loadCommands };
