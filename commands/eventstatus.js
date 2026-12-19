const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { baseEmbed, formatDuration } = require('../src/utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('eventstatus')
    .setDescription('See all events currently running on the server.'),

  async execute(interaction) {
    const active = db
      .listEvents(interaction.guildId)
      .filter((ev) => ev.active && (!ev.ends_at || ev.ends_at > Date.now()));

    if (active.length === 0) {
      await interaction.reply({
        embeds: [baseEmbed('🎉 Events', 'No events are running right now. Admins can start one with `/startevent`.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const typeLabels = {
      double_tokens: '🪙 Double tokens — message token drops and /daily pay more',
      bonus_rewards: '🎁 Bonus rewards — rare chest drops are boosted',
      custom: '✨ Custom event',
    };

    const lines = active.map((ev) => {
      const ends = ev.ends_at ? ` — ends in **${formatDuration(ev.ends_at - Date.now())}**` : ' — no end time';
      const desc = ev.description ? `\n> ${ev.description}` : '';
      return `**${ev.name}**${ends}${desc}`;
    });

    const embed = baseEmbed('🎉 Running events', lines.join('\n\n') + `\n\n__Effects__\n${active.map((ev) => typeLabels[ev.type] || ev.type).join('\n')}`);
    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
