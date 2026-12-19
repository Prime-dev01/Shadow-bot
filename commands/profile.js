const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { baseEmbed, tokens, formatDuration } = require('../src/utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('profile')
    .setDescription('View your full Shadow profile, or another member\'s.')
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to inspect').setRequired(false)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const guildId = interaction.guildId;

    const balance = db.getBalance(guildId, user.id);
    const rank = db.rankOf(guildId, user.id);
    const daily = db.getDaily(guildId, user.id);
    const items = db.getItems(guildId, user.id);
    const luck = db.totalLuck(guildId);

    const fields = [
      { name: '🪙 Shadow Tokens', value: tokens(balance), inline: true },
      { name: '🏆 Leaderboard rank', value: `#${rank}`, inline: true },
      { name: '🍀 Server luck', value: `x${luck.total.toFixed(2)}`, inline: true },
      {
        name: '📅 Daily streak',
        value: daily.last_claim_at === 0
          ? 'Never claimed — try `/daily`!'
          : `${daily.streak} day${daily.streak === 1 ? '' : 's'}`,
        inline: true,
      },
      {
        name: '🎁 Collectibles',
        value: items.length === 0
          ? 'No collectibles yet. Open a `/shadowchest`!'
          : items.slice(0, 15).map((i) => `${i.item} x${i.quantity}`).join('\n'),
      },
    ];

    const activeEvent = db.getAnyActiveEvent(guildId);
    if (activeEvent) {
      const ends = activeEvent.ends_at ? ` — ends in ${formatDuration(activeEvent.ends_at - Date.now())}` : '';
      fields.push({ name: '🎉 Running event', value: `${activeEvent.name}${ends}` });
    }

    const embed = baseEmbed(`👤 ${user.username}'s Shadow profile`)
      .setThumbnail(user.displayAvatarURL())
      .addFields(fields);

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
