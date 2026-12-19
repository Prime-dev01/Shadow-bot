const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { successEmbed, errorEmbed, formatDuration } = require('../src/utils');
const { buildLuckStartedEmbed } = require('../src/scheduler');

function pendingBoosts(guildId) {
  return db
    .listLuckBoosts(guildId)
    .filter((b) => !b.active && b.starts_at && b.starts_at > Date.now())
    .sort((a, b) => a.starts_at - b.starts_at);
}

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('startluck')
    .setDescription('Admin: start a scheduled (or any inactive) luck boost immediately.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption((option) =>
      option.setName('id').setDescription('Boost ID from /luckstatus (leave empty for the next scheduled boost)').setRequired(false)
    ),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const id = interaction.options.getInteger('id');
    let boost = id ? db.getLuckBoost(guildId, id) : null;

    if (id && !boost) {
      await interaction.reply({
        embeds: [errorEmbed(`❌ No luck boost with ID **${id}** on this server. Check IDs with \`/luckstatus\`.`)],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (!boost || boost.active) {
      boost = pendingBoosts(guildId)[0] || db.listLuckBoosts(guildId).find((b) => !b.active) || null;
    }

    if (!boost) {
      await interaction.reply({
        embeds: [errorEmbed('❌ There is no inactive luck boost to start. Create one with `/addluck` or `/scheduleluck`.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const now = Date.now();
    const duration = boost.duration_ms || 3_600_000;
    const updated = db.setBoostState(guildId, boost.id, true, now, now + duration);

    await interaction.reply({
      embeds: [successEmbed(
        `🍀 Luck boost **${updated.name}** (x${updated.multiplier.toFixed(2)}) started now and expires in **${formatDuration(duration)}**.`
      )],
    });

    const config = db.getConfig(guildId);
    if (config?.announce_channel) {
      const channel = await interaction.client.channels.fetch(config.announce_channel).catch(() => null);
      if (channel?.isTextBased()) {
        await channel.send({ embeds: [buildLuckStartedEmbed(updated)] }).catch(() => null);
      }
    }
  },
};

module.exports.pendingBoosts = pendingBoosts;
