const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_LUCK } = require('../src/constants');
const { successEmbed, errorEmbed, parseDuration, formatDuration } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('scheduleluck')
    .setDescription('Admin: schedule a luck boost to start automatically in the future.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addNumberOption((option) =>
      option
        .setName('multiplier')
        .setDescription(`How much luck to add when it starts, e.g. 2 (max total luck is x${MAX_LUCK})`)
        .setMinValue(1)
        .setMaxValue(MAX_LUCK)
        .setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('duration').setDescription('How long the boost runs, e.g. 30m, 2h, 1d').setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('start_in').setDescription('When it should start, e.g. 15m, 3h, 1d').setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('name').setDescription('Name of the boost').setMaxLength(100).setRequired(false)
    ),

  async execute(interaction) {
    const multiplier = interaction.options.getNumber('multiplier', true);
    const duration = parseDuration(interaction.options.getString('duration', true));
    const startIn = parseDuration(interaction.options.getString('start_in', true));
    const name = interaction.options.getString('name') || `Scheduled Luck x${multiplier.toFixed(2)}`;

    if (!duration || !startIn) {
      await interaction.reply({
        embeds: [errorEmbed('❌ Invalid duration. Use formats like `15m`, `2h` or `1d` for both options.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const now = Date.now();
    const boost = db.addLuckBoost(interaction.guildId, {
      name,
      multiplier,
      active: false,
      startsAt: now + startIn,
      endsAt: now + startIn + duration,
      durationMs: duration,
      createdBy: interaction.user.id,
    });

    await interaction.reply({
      embeds: [successEmbed(
        `🗓️ Luck boost **${boost.name}** scheduled! It starts in **${formatDuration(startIn)}**, runs for **${formatDuration(duration)}**, then expires automatically.\n` +
        `Members can see it with \`/luckstatus\`; start it early with \`/startluck id:${boost.id}\`.`
      )],
      flags: MessageFlags.Ephemeral,
    });
  },
};
