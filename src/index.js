require("dotenv").config();

const {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  ModalBuilder,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require("discord.js");
const { Storage, ensureGuild } = require("./storage");

const STATUS = {
  pending: { labels: { ko: "대기중", en: "Pending", ja: "待機中" }, emoji: "🕐" },
  in_progress: {
    labels: { ko: "처리중", en: "In Progress", ja: "対応中" },
    emoji: "🛠️",
  },
  waiting_user: {
    labels: { ko: "답변대기", en: "Waiting for User", ja: "返信待ち" },
    emoji: "💬",
  },
  resolved: { labels: { ko: "해결됨", en: "Resolved", ja: "解決済み" }, emoji: "✅" },
  closed: { labels: { ko: "닫힘", en: "Closed", ja: "クローズ" }, emoji: "🔒" },
};

const LANGUAGE_ORDER = ["ko", "en", "ja"];

const LANGUAGES = {
  ko: {
    name: "한국어",
    nextName: "English",
    ticketTitle: "문의",
    category: "분야",
    status: "상태",
    requester: "문의자",
    assignee: "담당자",
    unassigned: "미배정",
    createdAt: "생성 시각",
    closedAt: "닫힌 시각",
    ticketBody: "문의 내용",
    discordNickname: "디스코드 닉네임",
    eaId: "EA ID",
    notProvided: "미기재",
    closedTicketTitle: "닫힌 문의",
    closer: "닫은 사람",
    unknown: "알 수 없음",
    claim: "담당하기",
    close: "닫기",
    statusPlaceholder: "상태 변경",
    nicknameLabel: "디스코드 닉네임",
    eaIdLabel: "EA ID",
    titleLabel: "문의 제목",
    bodyLabel: "문의 내용",
    report: {
      reporterDiscordId: "본인 디스코드 ID",
      reportedDiscordId: "피신고자 디스코드 ID",
      situation: "상황 설명",
      disciplinaryAction: "징계 부여 여부 : (예시 : 원합니다. 원하지 않습니다.)",
    },
    languageChanged: "티켓 표시 언어를 한국어로 변경했어요.",
    ticketClaimed: (userId) => `<@${userId}>님이 이 문의를 담당합니다.`,
    statusChanged: (status) => `상태를 ${status}(으)로 변경했어요.`,
    intro: (userId) =>
      [
        `<@${userId}>님의 문의가 접수됐어요.`,
        "관련 이미지나 추가 자료가 있다면 이 채널에 이어서 올려주세요.",
      ].join("\n"),
    received: (channelId) => `문의가 접수됐어요: <#${channelId}>`,
  },
  en: {
    name: "English",
    nextName: "한국어",
    ticketTitle: "Inquiry",
    category: "Category",
    status: "Status",
    requester: "Requester",
    assignee: "Assignee",
    unassigned: "Unassigned",
    createdAt: "Created At",
    closedAt: "Closed At",
    ticketBody: "Inquiry Details",
    discordNickname: "Discord Username",
    eaId: "EA ID",
    notProvided: "Not provided",
    closedTicketTitle: "Closed Inquiry",
    closer: "Closed By",
    unknown: "Unknown",
    claim: "Claim",
    close: "Close",
    statusPlaceholder: "Change Status",
    nicknameLabel: "Discord Username",
    eaIdLabel: "EA ID",
    titleLabel: "Inquiry Title",
    bodyLabel: "Inquiry Details",
    report: {
      reporterDiscordId: "Your Discord ID",
      reportedDiscordId: "Reported User Discord ID",
      situation: "Situation Description",
      disciplinaryAction: "Disciplinary Action Request (Yes / No)",
    },
    languageChanged: "Ticket display language has been changed to English.",
    ticketClaimed: (userId) => `<@${userId}> is now handling this inquiry.`,
    statusChanged: (status) => `Status changed to ${status}.`,
    intro: (userId) =>
      [
        `<@${userId}>, your inquiry has been submitted.`,
        "If you have screenshots or additional details, please send them in this channel.",
      ].join("\n"),
    received: (channelId) => `Your inquiry has been submitted: <#${channelId}>`,
  },
  ja: {
    name: "日本語",
    nextName: "한국어",
    ticketTitle: "お問い合わせ",
    category: "カテゴリ",
    status: "ステータス",
    requester: "問い合わせ者",
    assignee: "担当者",
    unassigned: "未担当",
    createdAt: "作成日時",
    closedAt: "クローズ日時",
    ticketBody: "お問い合わせ内容",
    discordNickname: "Discordニックネーム",
    eaId: "EA ID",
    notProvided: "未記入",
    closedTicketTitle: "クローズ済みのお問い合わせ",
    closer: "クローズした人",
    unknown: "不明",
    claim: "担当する",
    close: "閉じる",
    statusPlaceholder: "ステータスを変更",
    nicknameLabel: "Discordニックネーム",
    eaIdLabel: "EA ID",
    titleLabel: "お問い合わせタイトル",
    bodyLabel: "お問い合わせ内容",
    report: {
      reporterDiscordId: "ご自身のDiscord ID",
      reportedDiscordId: "通報対象者のDiscord ID",
      situation: "状況説明",
      disciplinaryAction: "処分を希望しますか（例：希望します。希望しません。）",
    },
    languageChanged: "チケットの表示言語を日本語に変更しました。",
    ticketClaimed: (userId) => `<@${userId}> がこのお問い合わせを担当します。`,
    statusChanged: (status) => `ステータスを${status}に変更しました。`,
    intro: (userId) =>
      [
        `<@${userId}>さんのお問い合わせを受け付けました。`,
        "関連画像や追加情報があれば、このチャンネルに送信してください。",
      ].join("\n"),
    received: (channelId) => `お問い合わせを受け付けました: <#${channelId}>`,
  },
};

const DATA_FILE = process.env.DATA_FILE || "data/data.json";
const storage = new Storage(DATA_FILE);

const intents = [GatewayIntentBits.Guilds];
if (process.env.ENABLE_MESSAGE_CONTENT_INTENT === "true") {
  intents.push(GatewayIntentBits.GuildMessages);
  intents.push(GatewayIntentBits.MessageContent);
}

const client = new Client({ intents });

function fieldIdFromName(name) {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  return base || `field-${Date.now()}`;
}

function normalizeFieldText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function resolveField(guildState, input) {
  const value = String(input || "").trim();
  if (!value) return null;

  if (guildState.fields[value]) {
    return guildState.fields[value];
  }

  const normalizedId = fieldIdFromName(value);
  if (guildState.fields[normalizedId]) {
    return guildState.fields[normalizedId];
  }

  const needle = normalizeFieldText(value);
  return (
    Object.values(guildState.fields).find((field) => {
      return (
        normalizeFieldText(field.name) === needle ||
        normalizeFieldText(field.id) === needle ||
        fieldIdFromName(field.name) === normalizedId
      );
    }) || null
  );
}

function isReportField(field) {
  const haystack = normalizeFieldText(`${field?.id || ""} ${field?.name || ""}`);
  return haystack.includes("신고") || haystack.includes("report") || haystack.includes("通報");
}

function formatTimestamp(dateLike) {
  const timestamp = Math.floor(new Date(dateLike).getTime() / 1000);
  return `<t:${timestamp}:f>`;
}

function formatKstTimestamp(dateLike) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })
    .formatToParts(new Date(dateLike))
    .reduce((acc, part) => {
      acc[part.type] = part.value;
      return acc;
    }, {});

  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second} KST`;
}

function normalizeLanguage(language) {
  return LANGUAGE_ORDER.includes(language) ? language : "ko";
}

function languageText(language) {
  return LANGUAGES[normalizeLanguage(language)];
}

function ticketLanguage(ticket) {
  return normalizeLanguage(ticket?.language);
}

function memberHasRole(member, roleId) {
  if (!member || !roleId) return false;
  if (member.roles?.cache?.has) return member.roles.cache.has(roleId);
  if (Array.isArray(member.roles)) return member.roles.includes(roleId);
  return false;
}

function canChooseMultilingualForm(member, config) {
  return memberHasRole(member, config.englishRoleId);
}

function getModalTextValue(fields, customId) {
  try {
    return fields.getTextInputValue(customId).trim();
  } catch {
    return "";
  }
}

function getFirstModalTextValue(fields, customIds) {
  for (const customId of customIds) {
    const value = getModalTextValue(fields, customId);
    if (value) return value;
  }

  return "";
}

function reportFormFields(fields, text) {
  return [
    {
      key: "reporter_discord_id",
      label: text.report.reporterDiscordId,
      value: getFirstModalTextValue(fields, [
        "report_reporter_discord_id_v2",
        "reporter_discord_id",
      ]),
      inline: true,
    },
    {
      key: "reported_discord_id",
      label: text.report.reportedDiscordId,
      value: getFirstModalTextValue(fields, [
        "report_reported_discord_id_v2",
        "reported_discord_id",
      ]),
      inline: true,
    },
    {
      key: "situation",
      label: text.report.situation,
      value: getFirstModalTextValue(fields, ["report_situation_v2", "situation"]),
      inline: false,
    },
    {
      key: "disciplinary_action",
      label: text.report.disciplinaryAction,
      value: getFirstModalTextValue(fields, [
        "report_disciplinary_action_v2",
        "disciplinary_action",
      ]),
      inline: false,
    },
  ];
}

function formFieldLabel(fieldValue, text) {
  if (fieldValue.key && text.report) {
    const reportLabels = {
      reporter_discord_id: text.report.reporterDiscordId,
      reported_discord_id: text.report.reportedDiscordId,
      situation: text.report.situation,
      disciplinary_action: text.report.disciplinaryAction,
    };

    return reportLabels[fieldValue.key] || fieldValue.label;
  }

  return fieldValue.label;
}

function statusText(status, language = "ko") {
  const value = STATUS[status] || STATUS.pending;
  const normalizedLanguage = normalizeLanguage(language);
  return `${value.emoji} ${value.labels[normalizedLanguage] || value.labels.ko}`;
}

function sanitizeChannelName(value) {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);

  return cleaned || "user";
}

function isAdmin(member) {
  return Boolean(member?.permissions?.has(PermissionFlagsBits.Administrator));
}

function isManager(member, config) {
  if (!member) return false;
  if (isAdmin(member) || member.permissions?.has(PermissionFlagsBits.ManageGuild)) {
    return true;
  }
  return memberHasRole(member, config.managerRoleId);
}

function isStaff(member, config) {
  return memberHasRole(member, config.staffRoleId);
}

function canHandleTicket(member, data, ticket) {
  if (!member || !ticket) return false;
  const guildState = ensureGuild(data, ticket.guildId);
  return isManager(member, guildState.config) || isStaff(member, guildState.config);
}

function fieldsAsChoices(data, guildId, focusedValue) {
  const guildState = ensureGuild(data, guildId);
  const query = (focusedValue || "").toLowerCase();
  return Object.values(guildState.fields)
    .filter((field) => {
      const haystack = `${field.name} ${field.id}`.toLowerCase();
      return haystack.includes(query);
    })
    .slice(0, 25)
    .map((field) => ({
      name: field.name,
      value: field.id,
    }));
}

function ticketEmbed(data, ticket) {
  const guildState = ensureGuild(data, ticket.guildId);
  const field = guildState.fields[ticket.fieldId];
  const language = ticketLanguage(ticket);
  const text = languageText(language);
  const embed = new EmbedBuilder()
    .setColor(ticket.status === "closed" ? 0x6b7280 : 0x2f80ed)
    .setTitle(`${text.ticketTitle} #${ticket.id} · ${ticket.title}`)
    .addFields(
      { name: text.category, value: field?.name || ticket.fieldId, inline: true },
      { name: text.status, value: statusText(ticket.status, language), inline: true },
      { name: text.requester, value: `<@${ticket.userId}>`, inline: true },
      ...(ticket.formFields?.length
        ? ticket.formFields.map((fieldValue) => ({
            name: formFieldLabel(fieldValue, text),
            value: fieldValue.value?.slice(0, 1024) || text.notProvided,
            inline: Boolean(fieldValue.inline),
          }))
        : [
            {
              name: text.discordNickname,
              value: ticket.discordNickname || text.unknown,
              inline: true,
            },
            {
              name: text.eaId,
              value: ticket.eaId || text.notProvided,
              inline: true,
            },
            { name: text.ticketBody, value: ticket.body.slice(0, 1024) },
          ]),
      {
        name: text.assignee,
        value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : text.unassigned,
        inline: true,
      },
      {
        name: text.createdAt,
        value: formatTimestamp(ticket.createdAt),
        inline: true,
      },
    );

  if (ticket.closedAt) {
    embed.addFields({
      name: text.closedAt,
      value: formatTimestamp(ticket.closedAt),
      inline: true,
    });
  }

  return embed;
}

function ticketControls(ticket) {
  const language = ticketLanguage(ticket);
  const text = languageText(language);
  const claimButton = new ButtonBuilder()
    .setCustomId(`ticket:claim:${ticket.id}`)
    .setLabel(text.claim)
    .setStyle(ButtonStyle.Primary)
    .setDisabled(Boolean(ticket.claimedBy) || ticket.status === "closed");

  const closeButton = new ButtonBuilder()
    .setCustomId(`ticket:close:${ticket.id}`)
    .setLabel(text.close)
    .setStyle(ButtonStyle.Danger)
    .setDisabled(ticket.status === "closed");

  const buttonRow = new ActionRowBuilder().addComponents(claimButton, closeButton);

  if (ticket.languageSwitchEnabled) {
    for (const nextLanguage of LANGUAGE_ORDER.filter((value) => value !== language)) {
      buttonRow.addComponents(
        new ButtonBuilder()
          .setCustomId(`ticket:set-language:${ticket.id}:${nextLanguage}`)
          .setLabel(languageText(nextLanguage).name)
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(ticket.status === "closed"),
      );
    }
  }

  const statusMenu = new StringSelectMenuBuilder()
    .setCustomId(`ticket:status:${ticket.id}`)
    .setPlaceholder(text.statusPlaceholder)
    .setDisabled(ticket.status === "closed")
    .addOptions(
      {
        label: STATUS.pending.labels[language],
        value: "pending",
        emoji: STATUS.pending.emoji,
        default: ticket.status === "pending",
      },
      {
        label: STATUS.in_progress.labels[language],
        value: "in_progress",
        emoji: STATUS.in_progress.emoji,
        default: ticket.status === "in_progress",
      },
      {
        label: STATUS.waiting_user.labels[language],
        value: "waiting_user",
        emoji: STATUS.waiting_user.emoji,
        default: ticket.status === "waiting_user",
      },
      {
        label: STATUS.resolved.labels[language],
        value: "resolved",
        emoji: STATUS.resolved.emoji,
        default: ticket.status === "resolved",
      },
    );

  return [
    buttonRow,
    new ActionRowBuilder().addComponents(statusMenu),
  ];
}

async function refreshTicketMessage(guild, ticketId) {
  const data = storage.read();
  const ticket = data.tickets[ticketId];
  if (!ticket?.controlMessageId || !ticket.channelId) return;

  const channel = await guild.channels.fetch(ticket.channelId).catch(() => null);
  if (!channel?.isTextBased()) return;

  const message = await channel.messages
    .fetch(ticket.controlMessageId)
    .catch(() => null);
  if (!message) return;

  await message.edit({
    embeds: [ticketEmbed(data, ticket)],
    components: ticketControls(ticket),
  });
}

async function syncOpenTicketStaffRolePermissions(guild, previousStaffRoleId, nextStaffRoleId) {
  const data = storage.read();
  const openTickets = Object.values(data.tickets).filter(
    (ticket) => ticket.guildId === guild.id && ticket.status !== "closed",
  );

  for (const ticket of openTickets) {
    const channel = await guild.channels.fetch(ticket.channelId).catch(() => null);
    if (!channel || channel.type !== ChannelType.GuildText) continue;

    if (previousStaffRoleId && previousStaffRoleId !== nextStaffRoleId) {
      await channel.permissionOverwrites.delete(previousStaffRoleId).catch(() => null);
    }

    if (nextStaffRoleId) {
      await channel.permissionOverwrites
        .edit(nextStaffRoleId, ticketStaffPermissions())
        .catch(() => null);
    }
  }
}

function ticketStaffPermissions() {
  return {
    ViewChannel: true,
    SendMessages: true,
    ReadMessageHistory: true,
    AttachFiles: true,
    EmbedLinks: true,
  };
}

function ticketBotPermissions() {
  return {
    ViewChannel: true,
    SendMessages: true,
    ReadMessageHistory: true,
    ManageChannels: true,
    AttachFiles: true,
    EmbedLinks: true,
  };
}

function ticketUserPermissions() {
  return {
    ViewChannel: true,
    SendMessages: true,
    ReadMessageHistory: true,
    AttachFiles: true,
    EmbedLinks: true,
  };
}

async function checkConfiguredPrivacy(guild, guildState) {
  const botId = client.user?.id;
  const notes = [];

  if (guildState.config.ticketCategoryId) {
    const category = await guild.channels
      .fetch(guildState.config.ticketCategoryId)
      .catch(() => null);

    if (category?.type === ChannelType.GuildCategory) {
      const everyonePerms = category.permissionsFor(guild.roles.everyone);
      if (everyonePerms?.has(PermissionFlagsBits.ViewChannel)) {
        notes.push("티켓 카테고리 확인: @everyone이 카테고리를 볼 수 있음");
      }
    } else {
      notes.push("티켓 카테고리 확인: 채널을 찾을 수 없음");
    }
  }

  if (guildState.config.logChannelId) {
    const logChannel = await guild.channels
      .fetch(guildState.config.logChannelId)
      .catch(() => null);

    if (logChannel?.isTextBased()) {
      const everyonePerms = logChannel.permissionsFor(guild.roles.everyone);
      if (everyonePerms?.has(PermissionFlagsBits.ViewChannel)) {
        notes.push("로그 채널 확인: @everyone이 로그 채널을 볼 수 있음");
      }

      if (botId) {
        const botPerms = logChannel.permissionsFor(botId);
        const missing = [
          ["ViewChannel", "채널 보기"],
          ["SendMessages", "메시지 보내기"],
          ["AttachFiles", "파일 첨부"],
          ["EmbedLinks", "임베드 링크"],
        ].filter(([flag]) => !botPerms?.has(PermissionFlagsBits[flag]));

        if (missing.length > 0) {
          notes.push(
            `로그 채널 확인: 봇 권한 부족 (${missing
              .map(([, label]) => label)
              .join(", ")})`,
          );
        }
      }
    } else {
      notes.push("로그 채널 확인: 채널을 찾을 수 없음");
    }
  }

  return notes;
}

async function ensureConfigured(interaction) {
  const data = storage.read();
  const guildState = ensureGuild(data, interaction.guildId);
  if (!guildState.config.staffRoleId) {
    await interaction.reply({
      content:
        "`/ticket-config staff_role:@운영진`으로 운영진 역할을 먼저 설정해주세요.",
      ephemeral: true,
    });
    return null;
  }
  return { data, guildState };
}

async function handleAutocomplete(interaction) {
  const focused = interaction.options.getFocused();
  const data = storage.read();
  await interaction.respond(fieldsAsChoices(data, interaction.guildId, focused));
}

async function handleTicketConfig(interaction) {
  const staffRole = interaction.options.getRole("staff_role");
  const managerRole = interaction.options.getRole("manager_role");
  const englishRole = interaction.options.getRole("english_role");
  const ticketCategory = interaction.options.getChannel("ticket_category");
  const logChannel = interaction.options.getChannel("log_channel");
  const maxOpen = interaction.options.getInteger("max_open");
  const currentData = storage.read();
  const currentGuildState = ensureGuild(currentData, interaction.guildId);
  const previousStaffRoleId = currentGuildState.config.staffRoleId;

  if (logChannel && logChannel.id === currentGuildState.config.panelChannelId) {
    await interaction.reply({
      content:
        "로그 채널은 문의 패널 채널과 분리해야 해요. `#문의-로그` 같은 운영진 전용 채널을 따로 만든 뒤 다시 설정해주세요.",
      ephemeral: true,
    });
    return;
  }

  const changed = storage.update((data) => {
    const guildState = ensureGuild(data, interaction.guildId);
    if (staffRole) guildState.config.staffRoleId = staffRole.id;
    if (managerRole) guildState.config.managerRoleId = managerRole.id;
    if (englishRole) guildState.config.englishRoleId = englishRole.id;
    if (ticketCategory) guildState.config.ticketCategoryId = ticketCategory.id;
    if (logChannel) guildState.config.logChannelId = logChannel.id;
    if (maxOpen) guildState.config.maxOpenTicketsPerUser = maxOpen;

    return {
      staffRole,
      managerRole,
      englishRole,
      ticketCategory,
      logChannel,
      maxOpen,
    };
  });

  const lines = [];
  if (changed.staffRole) lines.push(`운영진 역할: <@&${changed.staffRole.id}>`);
  if (changed.managerRole) lines.push(`총괄 역할: <@&${changed.managerRole.id}>`);
  if (changed.englishRole) {
    lines.push(`외국어 양식 선택 역할: <@&${changed.englishRole.id}>`);
  }
  if (changed.ticketCategory) {
    lines.push(`티켓 카테고리: ${changed.ticketCategory.name}`);
  }
  if (changed.logChannel) lines.push(`로그 채널: <#${changed.logChannel.id}>`);
  if (changed.maxOpen) lines.push(`동시 열린 티켓 제한: ${changed.maxOpen}`);

  if (changed.staffRole) {
    await syncOpenTicketStaffRolePermissions(
      interaction.guild,
      previousStaffRoleId,
      changed.staffRole.id,
    );
  }

  const latestData = storage.read();
  const latestGuildState = ensureGuild(latestData, interaction.guildId);
  const privacyNotes = await checkConfiguredPrivacy(
    interaction.guild,
    latestGuildState,
  );
  if (privacyNotes.length === 0) {
    lines.push("권한 확인: 로그 채널/티켓 카테고리 확인 완료");
  } else {
    lines.push(`권한 확인 필요:\n${privacyNotes.join("\n")}`);
  }

  await interaction.reply({
    content: lines.length
      ? `설정을 저장했어요.\n${lines.join("\n")}`
      : "변경할 설정을 하나 이상 선택해주세요.",
    ephemeral: true,
  });
}

async function handleTicketPanel(interaction) {
  const context = await ensureConfigured(interaction);
  if (!context) return;
  const { guildState } = context;

  const fields = Object.values(guildState.fields);
  if (fields.length === 0) {
    await interaction.reply({
      content: "`/field-create`로 문의 분야를 먼저 만들어주세요.",
      ephemeral: true,
    });
    return;
  }

  const channel = interaction.options.getChannel("channel") || interaction.channel;
  const title = interaction.options.getString("title") || "KFPL 문의 센터";
  const description =
    interaction.options.getString("description") ||
    "문의, 신고, 건의사항은 아래 버튼을 눌러 분야를 선택한 뒤 접수해주세요.";

  if (guildState.config.logChannelId === channel.id) {
    await interaction.reply({
      content:
        "문의 패널 채널과 로그 채널이 같아요. `/ticket-config log_channel:#문의-로그`로 운영진 전용 로그 채널을 먼저 분리해주세요.",
      ephemeral: true,
    });
    return;
  }

  const embed = new EmbedBuilder()
    .setColor(0x2f80ed)
    .setTitle(title)
    .setDescription(description)
    .addFields({
      name: "문의 분야",
      value: fields.map((field) => `• ${field.name}`).join("\n").slice(0, 1024),
    });

  const button = new ButtonBuilder()
    .setCustomId("ticket:panel:open")
    .setLabel("문의하기")
    .setStyle(ButtonStyle.Primary);

  await channel.send({
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(button)],
  });

  storage.update((state) => {
    const targetGuild = ensureGuild(state, interaction.guildId);
    targetGuild.config.panelChannelId = channel.id;
  });

  await interaction.reply({
    content: `문의 패널을 <#${channel.id}>에 보냈어요.`,
    ephemeral: true,
  });
}

async function handleFieldCreate(interaction) {
  const context = await ensureConfigured(interaction);
  if (!context) return;
  const { guildState } = context;

  const name = interaction.options.getString("name", true).trim();
  const currentCount = Object.keys(guildState.fields).length;
  if (currentCount >= 25) {
    await interaction.reply({
      content: "드롭다운 제한 때문에 문의 분야는 최대 25개까지 만들 수 있어요.",
      ephemeral: true,
    });
    return;
  }

  let fieldId = fieldIdFromName(name);
  let suffix = 2;

  storage.update((state) => {
    const targetGuild = ensureGuild(state, interaction.guildId);
    while (targetGuild.fields[fieldId]) {
      fieldId = `${fieldIdFromName(name)}-${suffix}`;
      suffix += 1;
    }

    targetGuild.fields[fieldId] = {
      id: fieldId,
      name,
      createdAt: new Date().toISOString(),
    };
  });

  await interaction.reply({
    content: `문의 분야 **${name}**을 만들었어요.`,
    ephemeral: true,
  });
}

async function handleFieldDelete(interaction) {
  const fieldInput = interaction.options.getString("field", true);
  const result = storage.update((data) => {
    const guildState = ensureGuild(data, interaction.guildId);
    const field = resolveField(guildState, fieldInput);
    if (!field) return { deleted: false };
    const fieldId = field.id;
    const openCount = Object.values(data.tickets).filter(
      (ticket) =>
        ticket.guildId === interaction.guildId &&
        ticket.fieldId === fieldId &&
        ticket.status !== "closed",
    ).length;
    if (openCount > 0) return { deleted: false, openCount, field };
    delete guildState.fields[fieldId];
    return { deleted: true, field };
  });

  if (!result.deleted) {
    await interaction.reply({
      content: result.openCount
        ? `열려 있는 티켓 ${result.openCount}개가 있어서 **${result.field.name}** 분야를 삭제할 수 없어요.`
        : "해당 문의 분야를 찾을 수 없어요.",
      ephemeral: true,
    });
    return;
  }

  await interaction.reply({
    content: `문의 분야 **${result.field.name}**을 삭제했어요.`,
    ephemeral: true,
  });
}

async function handleFieldRename(interaction) {
  const fieldInput = interaction.options.getString("field", true);
  const nextName = interaction.options.getString("name", true).trim();

  const result = storage.update((data) => {
    const guildState = ensureGuild(data, interaction.guildId);
    const field = resolveField(guildState, fieldInput);
    if (!field) return { ok: false, reason: "not_found" };

    const duplicate = Object.values(guildState.fields).find(
      (candidate) =>
        candidate.id !== field.id &&
        normalizeFieldText(candidate.name) === normalizeFieldText(nextName),
    );

    if (duplicate) {
      return { ok: false, reason: "duplicate", duplicate };
    }

    const previousName = field.name;
    field.name = nextName;
    field.updatedAt = new Date().toISOString();

    return { ok: true, field, previousName };
  });

  if (!result.ok) {
    await interaction.reply({
      content:
        result.reason === "duplicate"
          ? `이미 **${result.duplicate.name}** 분야가 있어요.`
          : "해당 문의 분야를 찾을 수 없어요.",
      ephemeral: true,
    });
    return;
  }

  await interaction.reply({
    content: `문의 분야 이름을 **${result.previousName}**에서 **${result.field.name}**(으)로 변경했어요. 기존 티켓 연결은 유지됩니다.`,
    ephemeral: true,
  });
}

async function handleFieldList(interaction) {
  const data = storage.read();
  const guildState = ensureGuild(data, interaction.guildId);
  const fields = Object.values(guildState.fields);
  if (fields.length === 0) {
    await interaction.reply({
      content: "아직 만들어진 문의 분야가 없어요.",
      ephemeral: true,
    });
    return;
  }

  const lines = fields.map((field) => {
    const openCount = Object.values(data.tickets).filter(
      (ticket) =>
        ticket.guildId === interaction.guildId &&
        ticket.fieldId === field.id &&
        ticket.status !== "closed",
    ).length;
    return `• **${field.name}** · 열린 티켓 ${openCount}개`;
  });

  await interaction.reply({
    content: lines.join("\n"),
    ephemeral: true,
  });
}

async function handleTicketList(interaction) {
  const fieldInput = interaction.options.getString("field");
  const data = storage.read();
  const guildState = ensureGuild(data, interaction.guildId);
  const field = fieldInput ? resolveField(guildState, fieldInput) : null;

  if (fieldInput && !field) {
    await interaction.reply({
      content: "해당 문의 분야를 찾을 수 없어요.",
      ephemeral: true,
    });
    return;
  }

  const tickets = Object.values(data.tickets)
    .filter(
      (ticket) =>
        ticket.guildId === interaction.guildId && ticket.status !== "closed",
    )
    .filter((ticket) => !field || ticket.fieldId === field.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(0, 20);

  if (tickets.length === 0) {
    await interaction.reply({
      content: "현재 조건에 맞는 열린 티켓이 없어요.",
      ephemeral: true,
    });
    return;
  }

  const lines = tickets.map((ticket) => {
    const field = guildState.fields[ticket.fieldId];
    const language = ticketLanguage(ticket);
    const text = languageText(language);
    const assignee = ticket.claimedBy ? `<@${ticket.claimedBy}>` : text.unassigned;
    return `• <#${ticket.channelId}> · ${field?.name || ticket.fieldId} · ${statusText(ticket.status, language)} · ${assignee}`;
  });

  await interaction.reply({
    content: lines.join("\n"),
    ephemeral: true,
  });
}

async function handlePanelOpen(interaction) {
  const context = await ensureConfigured(interaction);
  if (!context) return;
  const { data, guildState } = context;

  const fields = Object.values(guildState.fields);
  if (fields.length === 0) {
    await interaction.reply({
      content: "현재 접수 가능한 문의 분야가 없어요.",
      ephemeral: true,
    });
    return;
  }

  const openCount = Object.values(data.tickets).filter(
    (ticket) =>
      ticket.guildId === interaction.guildId &&
      ticket.userId === interaction.user.id &&
      ticket.status !== "closed",
  ).length;

  if (openCount >= guildState.config.maxOpenTicketsPerUser) {
    await interaction.reply({
      content: `동시에 열 수 있는 문의는 최대 ${guildState.config.maxOpenTicketsPerUser}개예요.`,
      ephemeral: true,
    });
    return;
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId("ticket:select-field")
    .setPlaceholder("문의 분야 선택")
    .addOptions(
      fields.slice(0, 25).map((field) => ({
        label: field.name,
        value: field.id,
      })),
    );

  await interaction.reply({
    content: "최대한 관련된 분야를 선택해주세요.",
    components: [new ActionRowBuilder().addComponents(select)],
    ephemeral: true,
  });
}

async function showTicketCreateModal(interaction, field, language) {
  const normalizedLanguage = normalizeLanguage(language);
  const text = languageText(normalizedLanguage);
  const modal = new ModalBuilder()
    .setCustomId(`ticket:create:v2:${field.id}:${normalizedLanguage}`)
    .setTitle(field.name);

  if (isReportField(field)) {
    const reporterInput = new TextInputBuilder()
      .setCustomId("report_reporter_discord_id_v2")
      .setLabel(text.report.reporterDiscordId)
      .setStyle(TextInputStyle.Short)
      .setMaxLength(100)
      .setRequired(true);

    const reportedInput = new TextInputBuilder()
      .setCustomId("report_reported_discord_id_v2")
      .setLabel(text.report.reportedDiscordId)
      .setStyle(TextInputStyle.Short)
      .setMaxLength(100)
      .setRequired(true);

    const situationInput = new TextInputBuilder()
      .setCustomId("report_situation_v2")
      .setLabel(text.report.situation)
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(1000)
      .setRequired(true);

    const disciplinaryActionInput = new TextInputBuilder()
      .setCustomId("report_disciplinary_action_v2")
      .setLabel(text.report.disciplinaryAction)
      .setStyle(TextInputStyle.Short)
      .setMaxLength(100)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(reporterInput),
      new ActionRowBuilder().addComponents(reportedInput),
      new ActionRowBuilder().addComponents(situationInput),
      new ActionRowBuilder().addComponents(disciplinaryActionInput),
    );

    await interaction.showModal(modal);
    return;
  }

  const nicknameInput = new TextInputBuilder()
    .setCustomId("common_discord_nickname_v2")
    .setLabel(text.nicknameLabel)
    .setStyle(TextInputStyle.Short)
    .setMaxLength(80)
    .setRequired(true);

  const eaIdInput = new TextInputBuilder()
    .setCustomId("common_ea_id_v2")
    .setLabel(text.eaIdLabel)
    .setStyle(TextInputStyle.Short)
    .setMaxLength(80)
    .setRequired(true);

  const titleInput = new TextInputBuilder()
    .setCustomId("common_title_v2")
    .setLabel(text.titleLabel)
    .setStyle(TextInputStyle.Short)
    .setMaxLength(100)
    .setRequired(true);

  const bodyInput = new TextInputBuilder()
    .setCustomId("common_body_v2")
    .setLabel(text.bodyLabel)
    .setStyle(TextInputStyle.Paragraph)
    .setMaxLength(1000)
    .setRequired(true);

  modal.addComponents(
    new ActionRowBuilder().addComponents(nicknameInput),
    new ActionRowBuilder().addComponents(eaIdInput),
    new ActionRowBuilder().addComponents(titleInput),
    new ActionRowBuilder().addComponents(bodyInput),
  );

  await interaction.showModal(modal);
}

async function handleFieldSelected(interaction) {
  const fieldId = interaction.values[0];
  const data = storage.read();
  const guildState = ensureGuild(data, interaction.guildId);
  const field = resolveField(guildState, fieldId);

  if (!field) {
    await interaction.reply({
      content: "선택한 문의 분야를 찾을 수 없어요. 다시 시도해주세요.",
      ephemeral: true,
    });
    return;
  }

  if (!canChooseMultilingualForm(interaction.member, guildState.config)) {
    await showTicketCreateModal(interaction, field, "ko");
    return;
  }

  const languageRow = new ActionRowBuilder().addComponents(
    ...LANGUAGE_ORDER.map((language) =>
      new ButtonBuilder()
        .setCustomId(`ticket:form-language:${field.id}:${language}`)
        .setLabel(languageText(language).name)
        .setStyle(ButtonStyle.Secondary),
    ),
  );

  await interaction.update({
    content:
      "작성 언어를 선택해주세요.\nPlease choose a form language.\n入力言語を選択してください。",
    components: [languageRow],
  });
}

async function handleFormLanguageSelected(interaction, fieldId, language) {
  const data = storage.read();
  const guildState = ensureGuild(data, interaction.guildId);
  const field = resolveField(guildState, fieldId);
  const normalizedLanguage = normalizeLanguage(language);

  if (!field) {
    await interaction.reply({
      content: "선택한 문의 분야를 찾을 수 없어요. 다시 시도해주세요.",
      ephemeral: true,
    });
    return;
  }

  if (
    normalizedLanguage !== "ko" &&
    !canChooseMultilingualForm(interaction.member, guildState.config)
  ) {
    await interaction.reply({
      content: "외국어 양식을 선택할 수 있는 역할이 없어요.",
      ephemeral: true,
    });
    return;
  }

  await showTicketCreateModal(interaction, field, normalizedLanguage);
}

async function handleTicketCreate(interaction) {
  const parts = interaction.customId.split(":");
  const isVersionedModal = parts[2] === "v2";
  const fieldId = isVersionedModal ? parts[3] : parts[2];
  const languageValue = isVersionedModal ? parts[4] : parts[3];
  const language = normalizeLanguage(languageValue);
  const context = await ensureConfigured(interaction);
  if (!context) return;
  const { data, guildState } = context;

  const field = resolveField(guildState, fieldId);
  if (!field) {
    await interaction.reply({
      content: "선택한 문의 분야를 찾을 수 없어요. 다시 시도해주세요.",
      ephemeral: true,
    });
    return;
  }

  const openCount = Object.values(data.tickets).filter(
    (ticket) =>
      ticket.guildId === interaction.guildId &&
      ticket.userId === interaction.user.id &&
      ticket.status !== "closed",
  ).length;

  if (openCount >= guildState.config.maxOpenTicketsPerUser) {
    await interaction.reply({
      content: `동시에 열 수 있는 문의는 최대 ${guildState.config.maxOpenTicketsPerUser}개예요.`,
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  const text = languageText(language);
  const reportField = isReportField(field);
  const formFields = reportField ? reportFormFields(interaction.fields, text) : null;
  const title = reportField
    ? field.name
    : getFirstModalTextValue(interaction.fields, ["common_title_v2", "title"]) ||
      field.name;
  const discordNickname = reportField
    ? getFirstModalTextValue(interaction.fields, [
        "report_reporter_discord_id_v2",
        "reporter_discord_id",
      ])
    : getFirstModalTextValue(interaction.fields, [
        "common_discord_nickname_v2",
        "discord_nickname",
      ]);
  const eaId = reportField
    ? ""
    : getFirstModalTextValue(interaction.fields, ["common_ea_id_v2", "ea_id"]);
  const body = reportField
    ? getFirstModalTextValue(interaction.fields, ["report_situation_v2", "situation"])
    : getFirstModalTextValue(interaction.fields, ["common_body_v2", "body"]);
  const languageSwitchEnabled = canChooseMultilingualForm(interaction.member, guildState.config);

  const number = storage.update((state) => {
    const next = state.nextTicketNumber;
    state.nextTicketNumber += 1;
    return next;
  });
  const channelName = `ticket-${String(number).padStart(4, "0")}-${sanitizeChannelName(interaction.user.username)}`;

  const overwrites = [
    {
      id: interaction.guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    {
      id: interaction.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    },
    {
      id: client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    },
  ];

  if (guildState.config.staffRoleId) {
    overwrites.push({
      id: guildState.config.staffRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    });
  }

  if (
    guildState.config.managerRoleId &&
    guildState.config.managerRoleId !== guildState.config.staffRoleId
  ) {
    overwrites.push({
      id: guildState.config.managerRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    });
  }

  const channel = await interaction.guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: guildState.config.ticketCategoryId || undefined,
    topic: `KFPL ticket #${number} | user ${interaction.user.id} | field ${field.id}`,
    permissionOverwrites: overwrites,
  });

  await channel.permissionOverwrites.set(overwrites);

  const ticket = {
    id: String(number),
    guildId: interaction.guild.id,
    channelId: channel.id,
    controlMessageId: null,
    userId: interaction.user.id,
    fieldId: field.id,
    title,
    discordNickname,
    eaId,
    body,
    formType: reportField ? "report" : "common",
    formFields,
    status: "pending",
    claimedBy: null,
    language,
    languageSwitchEnabled,
    closedBy: null,
    createdAt: new Date().toISOString(),
    closedAt: null,
  };

  const intro = text.intro(interaction.user.id);

  const message = await channel.send({
    content: intro,
    embeds: [ticketEmbed(data, ticket)],
    components: ticketControls(ticket),
    allowedMentions: {
      parse: [],
      users: [interaction.user.id],
      roles: [],
    },
  });

  ticket.controlMessageId = message.id;

  storage.update((state) => {
    state.tickets[ticket.id] = ticket;
  });

  await interaction.editReply({
    content: text.received(channel.id),
  });
}

async function handleTicketClaim(interaction, ticketId) {
  const data = storage.read();
  const ticket = data.tickets[ticketId];

  if (!ticket) {
    await interaction.reply({
      content: "티켓 정보를 찾을 수 없어요.",
      ephemeral: true,
    });
    return;
  }

  if (ticket.guildId !== interaction.guildId) {
    await interaction.reply({
      content: "이 서버의 티켓이 아니에요.",
      ephemeral: true,
    });
    return;
  }

  if (!canHandleTicket(interaction.member, data, ticket)) {
    await interaction.reply({
      content: "이 티켓을 담당할 권한이 없어요.",
      ephemeral: true,
    });
    return;
  }

  if (ticket.claimedBy && ticket.claimedBy !== interaction.user.id) {
    await interaction.reply({
      content: `이미 <@${ticket.claimedBy}>님이 담당 중이에요.`,
      ephemeral: true,
    });
    return;
  }

  storage.update((state) => {
    const target = state.tickets[ticketId];
    target.claimedBy = interaction.user.id;
    target.status = "in_progress";
  });

  await refreshTicketMessage(interaction.guild, ticketId);
  await interaction.reply({
    content: languageText(ticketLanguage(ticket)).ticketClaimed(interaction.user.id),
  });
}

async function handleTicketStatus(interaction, ticketId) {
  const nextStatus = interaction.values[0];
  const data = storage.read();
  const ticket = data.tickets[ticketId];

  if (!ticket) {
    await interaction.reply({
      content: "티켓 정보를 찾을 수 없어요.",
      ephemeral: true,
    });
    return;
  }

  if (ticket.guildId !== interaction.guildId) {
    await interaction.reply({
      content: "이 서버의 티켓이 아니에요.",
      ephemeral: true,
    });
    return;
  }

  if (!canHandleTicket(interaction.member, data, ticket)) {
    await interaction.reply({
      content: "이 티켓 상태를 변경할 권한이 없어요.",
      ephemeral: true,
    });
    return;
  }

  storage.update((state) => {
    state.tickets[ticketId].status = nextStatus;
    if (nextStatus === "in_progress" && !state.tickets[ticketId].claimedBy) {
      state.tickets[ticketId].claimedBy = interaction.user.id;
    }
  });

  await refreshTicketMessage(interaction.guild, ticketId);
  await interaction.reply({
    content: languageText(ticketLanguage(ticket)).statusChanged(
      statusText(nextStatus, ticketLanguage(ticket)),
    ),
  });
}

async function handleTicketLanguageSwitch(interaction, ticketId, language) {
  const data = storage.read();
  const ticket = data.tickets[ticketId];
  const nextLanguage = normalizeLanguage(language);

  if (!ticket) {
    await interaction.reply({
      content: "티켓 정보를 찾을 수 없어요.",
      ephemeral: true,
    });
    return;
  }

  if (ticket.guildId !== interaction.guildId) {
    await interaction.reply({
      content: "이 서버의 티켓이 아니에요.",
      ephemeral: true,
    });
    return;
  }

  if (ticket.userId !== interaction.user.id && !canHandleTicket(interaction.member, data, ticket)) {
    await interaction.reply({
      content: "이 티켓의 표시 언어를 변경할 권한이 없어요.",
      ephemeral: true,
    });
    return;
  }

  if (!ticket.languageSwitchEnabled) {
    await interaction.reply({
      content: "이 티켓은 언어 전환이 활성화되어 있지 않아요.",
      ephemeral: true,
    });
    return;
  }

  storage.update((state) => {
    const target = state.tickets[ticketId];
    target.language = nextLanguage;
  });

  await refreshTicketMessage(interaction.guild, ticketId);
  await interaction.reply({
    content: languageText(nextLanguage).languageChanged,
    ephemeral: true,
  });
}

async function handleTicketStaffMessage(message) {
  if (!message.guild || message.author.bot) return;

  const data = storage.read();
  const ticket = Object.values(data.tickets).find(
    (candidate) =>
      candidate.guildId === message.guild.id &&
      candidate.channelId === message.channel.id &&
      candidate.status !== "closed",
  );

  if (!ticket || ticket.userId === message.author.id || ticket.claimedBy) return;

  const member =
    message.member ||
    (await message.guild.members.fetch(message.author.id).catch(() => null));
  if (!canHandleTicket(member, data, ticket)) return;

  storage.update((state) => {
    const target = state.tickets[ticket.id];
    if (!target || target.claimedBy || target.status === "closed") return;

    target.claimedBy = message.author.id;
    if (target.status === "pending") {
      target.status = "in_progress";
    }
  });

  await refreshTicketMessage(message.guild, ticket.id);
}

async function buildTranscript(channel) {
  const collected = [];
  let before;

  while (collected.length < 1000) {
    const batch = await channel.messages
      .fetch({ limit: 100, before })
      .catch(() => null);

    if (!batch || batch.size === 0) break;

    collected.push(...batch.values());
    before = batch.last()?.id;

    if (batch.size < 100) break;
  }

  if (collected.length === 0) {
    return "Could not fetch messages for this ticket.";
  }

  return collected
    .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
    .map((message) => {
      const timestamp = formatKstTimestamp(message.createdTimestamp);
      const author = `${message.author.tag} (${message.author.id})`;
      const content = message.content || "[no text content]";
      const attachments = message.attachments.size
        ? `\nAttachments: ${message.attachments.map((file) => file.url).join(", ")}`
        : "";
      return `[${timestamp}] ${author}: ${content}${attachments}`;
    })
    .join("\n");
}

async function sendTicketLog(guild, ticket, transcript) {
  const data = storage.read();
  const guildState = ensureGuild(data, ticket.guildId);
  const logChannelId = guildState.config.logChannelId;
  if (!logChannelId) {
    throw new Error("Log channel is not configured.");
  }

  const logChannel = await guild.channels.fetch(logChannelId).catch(() => null);
  if (!logChannel?.isTextBased()) {
    throw new Error(`Log channel ${logChannelId} is not available.`);
  }

  const field = guildState.fields[ticket.fieldId];
  const language = ticketLanguage(ticket);
  const text = languageText(language);
  const attachment = new AttachmentBuilder(Buffer.from(transcript, "utf8"), {
    name: `ticket-${ticket.id}.txt`,
  });

  const embed = new EmbedBuilder()
    .setColor(0x6b7280)
    .setTitle(`${text.closedTicketTitle} #${ticket.id}`)
    .addFields(
      { name: text.category, value: field?.name || ticket.fieldId, inline: true },
      { name: text.requester, value: `<@${ticket.userId}>`, inline: true },
      ...(ticket.formFields?.length
        ? ticket.formFields.map((fieldValue) => ({
            name: formFieldLabel(fieldValue, text),
            value: fieldValue.value?.slice(0, 1024) || text.notProvided,
            inline: Boolean(fieldValue.inline),
          }))
        : [
            {
              name: text.discordNickname,
              value: ticket.discordNickname || text.unknown,
              inline: true,
            },
            {
              name: text.eaId,
              value: ticket.eaId || text.notProvided,
              inline: true,
            },
            { name: text.titleLabel, value: ticket.title.slice(0, 1024), inline: false },
            { name: text.ticketBody, value: ticket.body.slice(0, 1024), inline: false },
          ]),
      {
        name: text.assignee,
        value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : text.unassigned,
        inline: true,
      },
      {
        name: text.closer,
        value: ticket.closedBy ? `<@${ticket.closedBy}>` : text.unknown,
        inline: true,
      },
      { name: text.createdAt, value: formatTimestamp(ticket.createdAt), inline: true },
      { name: text.closedAt, value: formatTimestamp(ticket.closedAt), inline: true },
    );

  return logChannel.send({ embeds: [embed], files: [attachment] });
}

async function handleTicketClose(interaction, ticketId) {
  const data = storage.read();
  const ticket = data.tickets[ticketId];

  if (!ticket) {
    await interaction.reply({
      content: "티켓 정보를 찾을 수 없어요.",
      ephemeral: true,
    });
    return;
  }

  if (ticket.guildId !== interaction.guildId) {
    await interaction.reply({
      content: "이 서버의 티켓이 아니에요.",
      ephemeral: true,
    });
    return;
  }

  if (!canHandleTicket(interaction.member, data, ticket)) {
    await interaction.reply({
      content: "문의 티켓은 운영진만 닫을 수 있어요.",
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply();
  const transcript = await buildTranscript(interaction.channel);
  const closedAt = new Date().toISOString();
  const ticketForLog = {
    ...ticket,
    status: "closed",
    closedBy: interaction.user.id,
    closedAt,
  };
  let logMessage;

  try {
    logMessage = await sendTicketLog(interaction.guild, ticketForLog, transcript);
  } catch (error) {
    console.error(error);
    await interaction.editReply({
      content:
        "문의 로그 채널에 로그를 저장하지 못해서 티켓을 닫지 않았어요. `/ticket-config log_channel:#문의-로그` 설정과 봇의 메시지/파일 첨부 권한을 확인해주세요.",
    });
    return;
  }

  storage.update((state) => {
    const target = state.tickets[ticketId];
    target.status = "closed";
    target.closedBy = interaction.user.id;
    target.closedAt = closedAt;
    target.logChannelId = logMessage.channel.id;
    target.logMessageId = logMessage.id;
    delete target.transcriptPath;
    return target;
  });

  await refreshTicketMessage(interaction.guild, ticketId);

  await interaction.editReply({
    content: `문의가 닫혔어요. 로그를 <#${logMessage.channel.id}>에 저장했습니다.\n5초 뒤 채널을 삭제합니다.`,
  });

  setTimeout(() => {
    interaction.channel.delete("Ticket closed").catch(() => null);
  }, 5000);
}

client.once("clientReady", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  try {
    await handleTicketStaffMessage(message);
  } catch (error) {
    console.error(error);
  }
});

client.on("interactionCreate", async (interaction) => {
  try {
    if (interaction.isAutocomplete()) {
      await handleAutocomplete(interaction);
      return;
    }

    if (interaction.isChatInputCommand()) {
      const { commandName } = interaction;
      if (commandName === "ticket-config") await handleTicketConfig(interaction);
      if (commandName === "ticket-panel") await handleTicketPanel(interaction);
      if (commandName === "field-create") await handleFieldCreate(interaction);
      if (commandName === "field-delete") await handleFieldDelete(interaction);
      if (commandName === "field-rename") await handleFieldRename(interaction);
      if (commandName === "field-list") await handleFieldList(interaction);
      if (commandName.startsWith("field-staff-")) {
        await interaction.reply({
          content:
            "분야별 담당자 배정 기능은 제거됐어요. 이제 운영진 역할 전체가 모든 문의 티켓을 처리합니다.",
          ephemeral: true,
        });
      }
      if (commandName === "ticket-list") await handleTicketList(interaction);
      return;
    }

    if (interaction.isButton()) {
      const [scope, action, ticketId, value] = interaction.customId.split(":");
      if (scope !== "ticket") return;

      if (action === "panel") await handlePanelOpen(interaction);
      if (action === "form-language") {
        await handleFormLanguageSelected(interaction, ticketId, value);
      }
      if (action === "set-language") {
        await handleTicketLanguageSwitch(interaction, ticketId, value);
      }
      if (action === "claim") await handleTicketClaim(interaction, ticketId);
      if (action === "close") await handleTicketClose(interaction, ticketId);
      return;
    }

    if (interaction.isStringSelectMenu()) {
      const [scope, action, ticketId] = interaction.customId.split(":");
      if (scope !== "ticket") return;

      if (action === "select-field") await handleFieldSelected(interaction);
      if (action === "status") await handleTicketStatus(interaction, ticketId);
      return;
    }

    if (interaction.isModalSubmit()) {
      const [scope, action] = interaction.customId.split(":");
      if (scope === "ticket" && action === "create") {
        await handleTicketCreate(interaction);
      }
    }
  } catch (error) {
    console.error(error);
    const payload = {
      content: "처리 중 오류가 발생했어요. 봇 로그를 확인해주세요.",
      ephemeral: true,
    };

    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(payload).catch(() => null);
    } else {
      await interaction.reply(payload).catch(() => null);
    }
  }
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  throw new Error("DISCORD_TOKEN is required.");
}

client.login(token);
