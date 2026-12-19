const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { RARITIES, REWARD_TYPES, RARITY_META } = require('../src/constants');
const { successEmbed, errorEmbed } = require('../src/utils');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('editreward')
    .setDescription('Admin: edit an existing chest reward.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption((option) =>
      option.setName('id').setDescription('Reward ID (see /rewards as an admin)').setMinValue(1).setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('name').setDescription('New display name').setMaxLength(100).setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('rarity')
        .setDescription('New rarity tier')
        .addChoices(...RARITIES.map((r) => ({ name: RARITY_META[r].label, value: r })))
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('type')
        .setDescription('New reward type')
        .addChoices(...REWARD_TYPES.map((t) => ({ name: t, value: t })))
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option.setName('amount').setDescription('New token payout (token rewards)').setMinValue(0).setRequired(false)
    )
    .addRoleOption((option) => option.setName('role').setDescription('New role (role rewards)').setRequired(false))
    .addNumberOption((option) =>
      option.setName('weight').setDescription('New relative chance within the rarity').setMinValue(0.1).setMaxValue(1000).setRequired(false)
    )
    .addBooleanOption((option) =>
      option.setName('active').setDescription('Enable or disable this reward without deleting it').setRequired(false)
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

    const fields = {};
    const name = interaction.options.getString('name');
    const rarity = interaction.options.getString('rarity');
    const type = interaction.options.getString('type');
    const amount = interaction.options.getInteger('amount');
    const role = interaction.options.getRole('role');
    const weight = interaction.options.getNumber('weight');
    const active = interaction.options.getBoolean('active');

    if (name !== null) fields.name = name.trim();
    if (rarity !== null) fields.rarity = rarity;
    if (type !== null) fields.type = type;
    if (amount !== null) fields.amount = amount;
    if (role !== null) fields.role_id = role.id;
    if (weight !== null) fields.weight = weight;
    if (active !== null) fields.active = active ? 1 : 0;

    if (Object.keys(fields).length === 0) {
      await interaction.reply({
        embeds: [errorEmbed('❌ Provide at least one field to change (name, rarity, type, amount, role, weight, active).')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (type === 'tokens' && !fields.amount && !reward.amount) {
      await interaction.reply({
        embeds: [errorEmbed('❌ Token rewards need an `amount` (how many tokens it pays).')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (type === 'role' && !fields.role_id && !reward.role_id) {
      await interaction.reply({
        embeds: [errorEmbed('❌ Role rewards need a `role` (which role to grant).')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const updated = db.editReward(interaction.guildId, id, fields);

    await interaction.reply({
      embeds: [successEmbed(
        `✏️ Reward **${updated.name}** (ID ${id}) updated:\n` +
        `Rarity: ${RARITY_META[updated.rarity].label} · Type: ${updated.type}` +
        (updated.type === 'tokens' ? ` (${updated.amount} tokens)` : '') +
        (updated.type === 'role' ? ` (<@&${updated.role_id}>)` : '') +
        ` · Weight: ${updated.weight} · ${updated.active ? 'Active' : 'Disabled'}`
      )],
      flags: MessageFlags.Ephemeral,
    });
  },
};
