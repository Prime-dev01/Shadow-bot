const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_BALANCE } = require('../src/constants');
const { successEmbed, tokens } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('addtokens')
    .setDescription('Admin: give Shadow Tokens to a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addUserOption((option) => option.setName('user').setDescription('Who receives the tokens').setRequired(true))
    .addIntegerOption((option) =>
      option.setName('amount').setDescription('Amount of Shadow Tokens').setMinValue(1).setMaxValue(MAX_BALANCE).setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const amount = interaction.options.getInteger('amount', true);
    const balance = db.addBalance(interaction.guildId, user.id, amount);

    await interaction.reply({
      embeds: [successEmbed(`✅ Gave ${tokens(amount)} to **${user.username}**. They now hold **${balance.toLocaleString('en-US')}**.`)],
      flags: MessageFlags.Ephemeral,
    });
  },
};
