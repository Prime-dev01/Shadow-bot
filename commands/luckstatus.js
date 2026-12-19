const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_LUCK } = require('../src/constants');
const { baseEmbed, formatDuration } = require('../src/utils');
const { luckLines } = require('./luck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('luckstatus')
    .setDescription('Detailed luck view: active boosts, timers and scheduled boosts.'),

  async execute(interaction) {
    const { luck, lines } = luckLines(interaction.guildId);
    const scheduled = db
      .listLuckBoosts(interaction.guildId)
      .filter((b) => !b.active && b.starts_at && b.starts_at > Date.now());

    if (scheduled.length > 0) {
      lines.push('', '__🗓️ Scheduled boosts__');
      for (const boost of scheduled) {
        const startsIn = formatDuration(boost.starts_at - Date.now());
        const runs = boost.duration_ms ? formatDuration(boost.duration_ms) : 'unknown duration';
        lines.push(`🗓️ **${boost.name}** x${boost.multiplier.toFixed(2)} — starts in **${startsIn}**, runs ${runs} (ID ${boost.id})`);
      }
    } else {
      lines.push('', 'No scheduled boosts. Admins can schedule one with `/scheduleluck`.');
    }

    const bonusEvent = db.getActiveEvent(interaction.guildId, 'bonus_rewards');
    if (bonusEvent) {
      const ends = bonusEvent.ends_at ? ` — ends in ${formatDuration(bonusEvent.ends_at - Date.now())}` : '';
      lines.push(`🎁 **${bonusEvent.name}** is boosting rare reward chances${ends}`);
    }

    const embed = baseEmbed('🍀 Global Luck — detailed status', lines.join('\n')).setColor(0x57f287);
    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
