const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { baseEmbed, tokens } = require('../src/utils');

const MEDALS = ['🥇', '🥈', '🥉'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('See the richest Shadow Token holders on the server.'),

  async execute(interaction) {
    const top = db.topBalances(interaction.guildId, 10);

    if (top.length === 0) {
      await interaction.reply({
        embeds: [baseEmbed('🏆 Shadow Leaderboard', 'No one has earned tokens yet. Chat to earn some!')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const lines = top.map((row, index) => {
      const medal = MEDALS[index] || `**${index + 1}.**`;
      return `${medal} <@${row.user_id}> — ${tokens(row.balance)}`;
    });

    const rank = db.rankOf(interaction.guildId, interaction.user.id);
    if (rank > 10) {
      const balance = db.getBalance(interaction.guildId, interaction.user.id);
      lines.push('', `… you are **#${rank}** with ${tokens(balance)}`);
    }

    const embed = baseEmbed('🏆 Shadow Leaderboard', lines.join('\n'));
    await interaction.reply({ embeds: [embed] });
  },
};
