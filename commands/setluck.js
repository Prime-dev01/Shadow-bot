const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_LUCK } = require('../src/constants');
const { successEmbed } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('setluck')
    .setDescription('Admin: set a permanent base luck multiplier for the whole server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addNumberOption((option) =>
      option
        .setName('value')
        .setDescription(`Base luck multiplier, e.g. 1.5 (1 = normal, max ${MAX_LUCK})`)
        .setMinValue(1)
        .setMaxValue(MAX_LUCK)
        .setRequired(true)
    ),

  async execute(interaction) {
    const value = interaction.options.getNumber('value', true);
    db.setBaseLuck(interaction.guildId, value);
    const total = db.totalLuck(interaction.guildId).total;

    await interaction.reply({
      embeds: [successEmbed(
        `🍀 Permanent base luck set to **x${value.toFixed(2)}**. Total luck is now **x${total.toFixed(2)}** (boosts stack on top).`
      )],
      flags: MessageFlags.Ephemeral,
    });
  },
};
