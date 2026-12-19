const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { RARITIES, REWARD_TYPES, RARITY_META } = require('../src/constants');
const { successEmbed, errorEmbed } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('addreward')
    .setDescription('Admin: add a reward to the Shadow Chest pool.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName('rarity')
        .setDescription('Which rarity tier this reward belongs to')
        .addChoices(...RARITIES.map((r) => ({ name: RARITY_META[r].label, value: r })))
        .setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('name').setDescription('Display name of the reward, e.g. "Shadow Blade"').setMaxLength(100).setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('type')
        .setDescription('What kind of reward it is')
        .addChoices(
          { name: 'Tokens (token payout)', value: 'tokens' },
          { name: 'Role (grants a Discord role)', value: 'role' },
          { name: 'Item (collectible for /profile)', value: 'item' },
          { name: 'Custom prize (delivered by admins)', value: 'custom' }
        )
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option.setName('amount').setDescription('For token rewards: how many tokens it pays').setMinValue(1).setRequired(false)
    )
    .addRoleOption((option) =>
      option.setName('role').setDescription('For role rewards: which role to grant').setRequired(false)
    )
    .addNumberOption((option) =>
      option.setName('weight').setDescription('Relative chance within the rarity (default 1)').setMinValue(0.1).setMaxValue(1000).setRequired(false)
    ),

  async execute(interaction) {
    const rarity = interaction.options.getString('rarity', true);
    const name = interaction.options.getString('name', true).trim();
    const type = interaction.options.getString('type', true);
    const amount = interaction.options.getInteger('amount');
    const role = interaction.options.getRole('role');
    const weight = interaction.options.getNumber('weight') ?? 1;

    if (type === 'tokens' && !amount) {
      await interaction.reply({
        embeds: [errorEmbed('❌ Token rewards need the `amount` option (how many tokens it pays).')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (type === 'role' && !role) {
      await interaction.reply({
        embeds: [errorEmbed('❌ Role rewards need the `role` option (which role to grant).')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (role && role.id === interaction.guild.id) {
      await interaction.reply({
        embeds: [errorEmbed('❌ You cannot reward the @everyone role.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const reward = db.addReward(interaction.guildId, {
      rarity,
      name,
      type,
      amount: amount ?? 0,
      roleId: role ? role.id : null,
      weight,
    });

    const detail = {
      tokens: `pays **${amount}** tokens`,
      role: `grants <@&${role.id}>`,
      item: 'collectible item',
      custom: 'custom prize — deliver manually',
    }[type];

    await interaction.reply({
      embeds: [successEmbed(
        `🎁 Added **${RARITY_META[rarity].label}** reward **${name}** (ID ${reward.id}, weight ${weight}) — ${detail}.\n` +
        'Edit it with `/editreward`, remove it with `/removereward`, or list all with `/rewards`.'
      )],
      flags: MessageFlags.Ephemeral,
    });
  },
};
