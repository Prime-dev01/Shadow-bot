const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_LUCK } = require('../src/constants');
const { successEmbed, errorEmbed, parseDuration, formatDuration, baseEmbed } = require('../src/utils');
const { buildLuckStartedEmbed } = require('../src/scheduler');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('addluck')
    .setDescription('Admin: start a server-wide luck boost right now.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addNumberOption((option) =>
      option
        .setName('multiplier')
        .setDescription(`How much luck to add, e.g. 2 for a x2 boost (max total luck is x${MAX_LUCK})`)
        .setMinValue(1)
        .setMaxValue(MAX_LUCK)
        .setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('duration').setDescription('How long it lasts, e.g. 30m, 2h, 1d').setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('name').setDescription('Name of the boost').setMaxLength(100).setRequired(false)
    ),

  async execute(interaction) {
    const multiplier = interaction.options.getNumber('multiplier', true);
    const duration = parseDuration(interaction.options.getString('duration', true));
    const name = interaction.options.getString('name') || `Luck Boost x${multiplier.toFixed(2)}`;

    if (!duration) {
      await interaction.reply({
        embeds: [errorEmbed('❌ Invalid duration. Use a format like `30m`, `2h` or `1d`.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const now = Date.now();
    const boost = db.addLuckBoost(interaction.guildId, {
      name,
      multiplier,
      active: true,
      startsAt: now,
      endsAt: now + duration,
      durationMs: duration,
      createdBy: interaction.user.id,
    });

    await interaction.reply({
      embeds: [successEmbed(
        `🍀 Luck boost **${boost.name}** is live for everyone! It expires in **${formatDuration(duration)}**.\n` +
        `Use \`/luck\` or \`/luckstatus\` to check it.`
      )],
    });

    const config = db.getConfig(interaction.guildId);
    if (config?.announce_channel) {
      const channel = await interaction.client.channels.fetch(config.announce_channel).catch(() => null);
      if (channel?.isTextBased()) {
        await channel.send({ embeds: [buildLuckStartedEmbed(boost)] }).catch(() => null);
      }
    }
  },
};
