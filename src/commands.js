const {
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("ticket-config")
    .setDescription("문의 봇 설정을 변경합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addRoleOption((option) =>
      option
        .setName("staff_role")
        .setDescription("분야 담당자로 등록될 수 있는 운영진 역할")
        .setRequired(false),
    )
    .addRoleOption((option) =>
      option
        .setName("manager_role")
        .setDescription("모든 티켓을 볼 수 있는 총괄 역할")
        .setRequired(false),
    )
    .addChannelOption((option) =>
      option
        .setName("ticket_category")
        .setDescription("티켓 채널이 생성될 카테고리")
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(false),
    )
    .addChannelOption((option) =>
      option
        .setName("log_channel")
        .setDescription("닫힌 티켓 로그를 보낼 채널")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false),
    )
    .addIntegerOption((option) =>
      option
        .setName("max_open")
        .setDescription("유저 1명당 동시에 열 수 있는 티켓 수")
        .setMinValue(1)
        .setMaxValue(10)
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("ticket-panel")
    .setDescription("유저가 문의를 시작할 수 있는 패널을 보냅니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("패널을 보낼 채널")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("title")
        .setDescription("패널 제목")
        .setMaxLength(100)
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("description")
        .setDescription("패널 설명")
        .setMaxLength(1000)
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("field-create")
    .setDescription("문의 분야를 생성합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("name")
        .setDescription("예: 경기 일정 문의, 규정/판정 문의, 신고 접수")
        .setMaxLength(40)
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("field-delete")
    .setDescription("문의 분야를 삭제합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("field")
        .setDescription("삭제할 분야")
        .setAutocomplete(true)
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("field-rename")
    .setDescription("문의 분야의 표시 이름을 변경합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("field")
        .setDescription("이름을 변경할 분야")
        .setAutocomplete(true)
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("name")
        .setDescription("새 분야 이름")
        .setMaxLength(40)
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("field-list")
    .setDescription("문의 분야와 담당자 수를 확인합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder()
    .setName("field-staff-add")
    .setDescription("분야 담당자를 추가합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("field")
        .setDescription("담당자를 추가할 분야")
        .setAutocomplete(true)
        .setRequired(true),
    )
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("추가할 운영진")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("field-staff-remove")
    .setDescription("분야 담당자를 제거합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("field")
        .setDescription("담당자를 제거할 분야")
        .setAutocomplete(true)
        .setRequired(true),
    )
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("제거할 운영진")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("field-staff-list")
    .setDescription("분야별 담당자 목록을 확인합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("field")
        .setDescription("담당자를 확인할 분야")
        .setAutocomplete(true)
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("ticket-list")
    .setDescription("현재 열려 있는 문의 티켓을 확인합니다.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("field")
        .setDescription("특정 분야만 보기")
        .setAutocomplete(true)
        .setRequired(false),
    ),
];

module.exports = {
  commands,
  commandPayload: commands.map((command) => command.toJSON()),
};
