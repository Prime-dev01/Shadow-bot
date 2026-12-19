const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { successEmbed, errorEmbed, baseEmbed } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('setannounce')
    .setDescription('Admin: choose the channel where events and luck boosts are announced.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Channel for announcements (leave empty to disable announcements)')
        .setRequired(false)
    ),

  async execute(interaction) {
    const channel = interaction.options.getChannel('channel');

    if (channel) {
      if (!channel.isTextBased()) {
        await interaction.reply({
          embeds: [errorEmbed('❌ Announcements need a text channel.')],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      const perms = channel.permissionsFor(interaction.guild.members.me);
      if (!perms?.has(['ViewChannel', 'SendMessages', 'EmbedLinks'])) {
        await interaction.reply({
          embeds: [errorEmbed(`❌ I cannot post in ${channel}. Give me **View Channel**, **Send Messages** and **Embed Links** there first.`)],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      db.setAnnounceChannel(interaction.guildId, channel.id);
      await interaction.reply({
        embeds: [successEmbed(`📣 Event and luck announcements will now be posted in ${channel}.`)],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    db.setAnnounceChannel(interaction.guildId, null);
    await interaction.reply({
      embeds: [baseEmbed('📣 Announcements disabled', 'No channel is set. Use `/setannounce channel:<#channel>` to enable them again.')],
      flags: MessageFlags.Ephemeral,
    });
  },
};
