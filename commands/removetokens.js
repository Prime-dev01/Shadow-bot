const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_BALANCE } = require('../src/constants');
const { successEmbed, tokens } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('removetokens')
    .setDescription('Admin: take Shadow Tokens away from a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addUserOption((option) => option.setName('user').setDescription('Whose tokens to remove').setRequired(true))
    .addIntegerOption((option) =>
      option.setName('amount').setDescription('Amount of Shadow Tokens').setMinValue(1).setMaxValue(MAX_BALANCE).setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const amount = interaction.options.getInteger('amount', true);
    const current = db.getBalance(interaction.guildId, user.id);
    const removed = Math.min(amount, current);
    const balance = db.addBalance(interaction.guildId, user.id, -removed);

    await interaction.reply({
      embeds: [successEmbed(`✅ Removed **${removed.toLocaleString('en-US')}** tokens from **${user.username}**. They now hold **${balance.toLocaleString('en-US')}**.`)],
      flags: MessageFlags.Ephemeral,
    });
  },
};
