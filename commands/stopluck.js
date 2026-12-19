const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { successEmbed, errorEmbed, baseEmbed } = require('../src/utils');
const { buildLuckExpiredEmbed } = require('../src/scheduler');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('stopluck')
    .setDescription('Admin: stop active luck boost(s).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption((option) =>
      option.setName('id').setDescription('Boost ID from /luckstatus (leave empty to stop ALL active boosts)').setRequired(false)
    ),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const id = interaction.options.getInteger('id');
    const now = Date.now();

    if (id) {
      const boost = db.getLuckBoost(guildId, id);
      if (!boost || !boost.active) {
        await interaction.reply({
          embeds: [errorEmbed(`❌ There is no active luck boost with ID **${id}**. Check IDs with \`/luckstatus\`.`)],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      db.setBoostState(guildId, boost.id, false, boost.starts_at, now);
      await interaction.reply({
        embeds: [successEmbed(`🛑 Luck boost **${boost.name}** (x${boost.multiplier.toFixed(2)}) stopped.`)],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const active = db.listLuckBoosts(guildId).filter((b) => b.active);
    if (active.length === 0) {
      await interaction.reply({
        embeds: [errorEmbed('❌ There are no active luck boosts to stop.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    for (const boost of active) {
      db.setBoostState(guildId, boost.id, false, boost.starts_at, now);
    }

    await interaction.reply({
      embeds: [baseEmbed('🛑 Luck stopped', `Stopped **${active.length}** active boost${active.length === 1 ? '' : 's'}:\n${active.map((b) => `• ${b.name} (x${b.multiplier.toFixed(2)})`).join('\n')}`)],
      flags: MessageFlags.Ephemeral,
    });
  },
};
