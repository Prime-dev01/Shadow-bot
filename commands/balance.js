const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { baseEmbed, tokens } = require('../src/utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Check your Shadow Token balance, or another member\'s.')
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to check').setRequired(false)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const balance = db.getBalance(interaction.guildId, user.id);

    const embed = baseEmbed(
      `🪙 ${user.username}'s balance`,
      user.id === interaction.user.id
        ? `You have ${tokens(balance)}.`
        : `They have ${tokens(balance)}.`
    );

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
