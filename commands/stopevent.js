const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { successEmbed, errorEmbed, baseEmbed } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('stopevent')
    .setDescription('Admin: stop the currently running event.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const event = db.getAnyActiveEvent(interaction.guildId);
    if (!event) {
      await interaction.reply({
        embeds: [errorEmbed('❌ There is no event running right now. Start one with `/startevent`.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    db.deactivateEvents(interaction.guildId);
    await interaction.reply({
      embeds: [baseEmbed('🎉 Event ended', `The event **${event.name}** has been stopped. Everything is back to normal.`)],
    });

    const config = db.getConfig(interaction.guildId);
    if (config?.announce_channel) {
      const channel = await interaction.client.channels.fetch(config.announce_channel).catch(() => null);
      if (channel?.isTextBased()) {
        await channel.send({
          embeds: [baseEmbed('🎉 Event ended', `The event **${event.name}** has ended. Thanks for participating!`)],
        }).catch(() => null);
      }
    }
  },
};
