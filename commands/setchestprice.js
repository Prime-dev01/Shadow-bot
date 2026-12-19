const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_CHEST_PRICE } = require('../src/constants');
const { successEmbed, tokens } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('setchestprice')
    .setDescription('Admin: set how many Shadow Tokens a Shadow Chest costs.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption((option) =>
      option
        .setName('price')
        .setDescription('Cost in Shadow Tokens (0 = free chests)')
        .setMinValue(0)
        .setMaxValue(MAX_CHEST_PRICE)
        .setRequired(true)
    ),

  async execute(interaction) {
    const price = interaction.options.getInteger('price', true);
    db.setChestPrice(interaction.guildId, price);

    await interaction.reply({
      embeds: [successEmbed(
        price === 0
          ? '🎁 Shadow Chests are now **free** on this server.'
          : `💰 Shadow Chests now cost ${tokens(price)}.`
      )],
      flags: MessageFlags.Ephemeral,
    });
  },
};
