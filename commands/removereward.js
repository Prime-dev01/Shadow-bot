const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { successEmbed, errorEmbed } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('removereward')
    .setDescription('Admin: remove a reward from the Shadow Chest pool.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption((option) =>
      option.setName('id').setDescription('Reward ID (see /rewards as an admin)').setMinValue(1).setRequired(true)
    ),

  async execute(interaction) {
    const id = interaction.options.getInteger('id', true);
    const reward = db.getReward(interaction.guildId, id);

    if (!reward) {
      await interaction.reply({
        embeds: [errorEmbed(`❌ No reward with ID **${id}** on this server. Check IDs with \`/rewards\`.`)],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    db.deleteReward(interaction.guildId, id);
    await interaction.reply({
      embeds: [successEmbed(`🗑️ Removed reward **${reward.name}** (ID ${id}) from the chest pool.`)],
      flags: MessageFlags.Ephemeral,
    });
  },
};
