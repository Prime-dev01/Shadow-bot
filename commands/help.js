const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { baseEmbed } = require('../src/utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('See everything Shadow Bot can do.'),

  async execute(interaction) {
    const embed = baseEmbed('🌑 Shadow Bot — Help', 'Shadow Tokens economy, Shadow Chest rewards, global luck and server events.');

    embed.addFields(
      {
        name: '🪙 Member commands',
        value: [
          '`/balance` — check your Shadow Tokens (or someone else\'s)',
          '`/daily` — claim your daily tokens, streaks pay more',
          '`/shadowchest` — spend tokens to open a Shadow Chest',
          '`/rewards` — see every possible chest reward',
          '`/leaderboard` — richest token holders',
          '`/profile` — your full Shadow profile',
          '`/luck` — current server luck and boost timers',
          '`/luckstatus` — detailed luck view, including scheduled boosts',
          '`/eventstatus` — see running events',
          '`/earn` — how to earn tokens',
        ].join('\n'),
      },
      {
        name: '🛡️ Admin commands (Manage Server permission)',
        value: [
          '`/addtokens`, `/removetokens`, `/settokens` — manage balances',
          '`/addluck` — start a luck boost now (multiplier + duration)',
          '`/setluck` — set a permanent base luck multiplier',
          '`/scheduleluck` — schedule a boost to start later',
          '`/startluck`, `/stopluck` — start or stop boosts by ID',
          '`/addreward`, `/editreward`, `/removereward` — manage chest rewards',
          '`/setchestprice` — set the chest cost in tokens',
          '`/startevent`, `/stopevent` — run token/reward events',
          '`/setannounce` — pick the channel for event announcements',
        ].join('\n'),
      }
    );

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
