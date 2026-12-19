const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { MAX_EVENT_MULTIPLIER, BONUS_REWARDS_DEFAULT_MULTIPLIER } = require('../src/constants');
const { successEmbed, errorEmbed, parseDuration, formatDuration, baseEmbed } = require('../src/utils');

const TYPE_META = {
  double_tokens: { label: '🪙 Double Tokens', defaultMultiplier: 2, effect: 'message token drops and /daily pay extra' },
  bonus_rewards: { label: '🎁 Bonus Rewards', defaultMultiplier: BONUS_REWARDS_DEFAULT_MULTIPLIER, effect: 'rare chest drops are boosted for everyone' },
  custom: { label: '✨ Custom', defaultMultiplier: 1, effect: 'custom event — described in the description' },
};

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('startevent')
    .setDescription('Admin: start a server-wide event with automatic announcements.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName('type')
        .setDescription('What kind of event')
        .addChoices(
          { name: '🪙 Double Shadow Tokens', value: 'double_tokens' },
          { name: '🎁 Bonus chest rewards', value: 'bonus_rewards' },
          { name: '✨ Custom event', value: 'custom' }
        )
        .setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('name').setDescription('Event name, e.g. "Shadow Weekend"').setMaxLength(100).setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('duration').setDescription('How long it runs, e.g. 1h, 1d (empty = until /stopevent)').setRequired(false)
    )
    .addStringOption((option) =>
      option.setName('description').setDescription('Extra description shown in announcements').setMaxLength(500).setRequired(false)
    )
    .addNumberOption((option) =>
      option
        .setName('multiplier')
        .setDescription('Strength of the event (default 2 for tokens, 1.5 for bonus rewards)')
        .setMinValue(1)
        .setMaxValue(MAX_EVENT_MULTIPLIER)
        .setRequired(false)
    ),

  async execute(interaction) {
    const type = interaction.options.getString('type', true);
    const name = interaction.options.getString('name', true).trim();
    const description = interaction.options.getString('description');
    const duration = interaction.options.getString('duration') ? parseDuration(interaction.options.getString('duration')) : 0;
    const multiplier = interaction.options.getNumber('multiplier') ?? TYPE_META[type].defaultMultiplier;

    if (interaction.options.getString('duration') && !duration) {
      await interaction.reply({
        embeds: [errorEmbed('❌ Invalid duration. Use a format like `30m`, `2h` or `1d`.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const existing = db.getAnyActiveEvent(interaction.guildId);
    if (existing) {
      await interaction.reply({
        embeds: [errorEmbed(`❌ The event **${existing.name}** is already running. Stop it first with \`/stopevent\`.`)],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const now = Date.now();
    const eventId = db.insertEvent(interaction.guildId, {
      type,
      name,
      description,
      multiplier,
      startedAt: now,
      endsAt: duration ? now + duration : null,
    });

    const ends = duration ? ` It ends automatically in **${formatDuration(duration)}**.` : ' It runs until an admin uses `/stopevent`.';
    await interaction.reply({
      embeds: [baseEmbed(
        `${TYPE_META[type].label} Event started!`,
        `**${name}** is live: ${TYPE_META[type].effect}.${ends}`
      )],
    });

    const config = db.getConfig(interaction.guildId);
    if (config?.announce_channel) {
      const channel = await interaction.client.channels.fetch(config.announce_channel).catch(() => null);
      if (channel?.isTextBased()) {
        await channel.send({
          embeds: [baseEmbed(
            `${TYPE_META[type].label} ${name}`,
            `${description ? description + '\n\n' : ''}${TYPE_META[type].effect}.${ends}`
          )],
        }).catch(() => null);
      }
    }
  },
};

module.exports.TYPE_META = TYPE_META;
