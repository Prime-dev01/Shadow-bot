const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_LUCK } = require('../src/constants');
const { baseEmbed, formatDuration } = require('../src/utils');

function luckLines(guildId) {
  const luck = db.totalLuck(guildId);
  const lines = [`**Current server luck: x${luck.total.toFixed(2)}** (max x${MAX_LUCK})`];

  if (luck.base !== 1) {
    lines.push(`Permanent base luck: x${luck.base.toFixed(2)} (set with \`/setluck\`)`);
  }

  if (luck.boosts.length === 0) {
    lines.push('No active boosts. Admins can start one with `/addluck`.');
  } else {
    for (const boost of luck.boosts) {
      const ends = boost.ends_at
        ? `expires in **${formatDuration(boost.ends_at - Date.now())}**`
        : 'no end time';
      lines.push(`🍀 **${boost.name}** x${boost.multiplier.toFixed(2)} — ${ends} (ID ${boost.id})`);
    }
  }

  return { luck, lines };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('luck')
    .setDescription('Check the server-wide luck multiplier and boost timers.'),

  async execute(interaction) {
    const { lines } = luckLines(interaction.guildId);
    lines.push('', 'Luck is shared by the whole server — better luck means rarer chest drops for everyone!');
    const embed = baseEmbed('🍀 Global Luck', lines.join('\n'));
    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};

module.exports.luckLines = luckLines;
