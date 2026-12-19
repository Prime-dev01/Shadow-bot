const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_BALANCE } = require('../src/constants');
const { successEmbed, tokens } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('settokens')
    .setDescription('Admin: set a member\'s balance to an exact number.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addUserOption((option) => option.setName('user').setDescription('Whose balance to set').setRequired(true))
    .addIntegerOption((option) =>
      option.setName('amount').setDescription('New balance').setMinValue(0).setMaxValue(MAX_BALANCE).setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const amount = interaction.options.getInteger('amount', true);
    const balance = db.setBalance(interaction.guildId, user.id, amount);

    await interaction.reply({
      embeds: [successEmbed(`✅ Set **${user.username}**'s balance to ${tokens(balance)}.`)],
      flags: MessageFlags.Ephemeral,
    });
  },
};
