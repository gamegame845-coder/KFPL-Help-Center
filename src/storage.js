const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_GUILD_CONFIG = {
  staffRoleId: null,
  managerRoleId: null,
  englishRoleId: null,
  ticketCategoryId: null,
  logChannelId: null,
  panelChannelId: null,
  maxOpenTicketsPerUser: 2,
};

const DEFAULT_DATA = {
  guilds: {},
  tickets: {},
  nextTicketNumber: 1,
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createGuildState(raw = {}) {
  return {
    config: { ...clone(DEFAULT_GUILD_CONFIG), ...(raw.config || {}) },
    fields: raw.fields || {},
  };
}

function normalizeData(raw) {
  const data = {
    ...clone(DEFAULT_DATA),
    ...(raw || {}),
  };

  data.guilds = raw?.guilds || {};
  data.tickets = raw?.tickets || {};
  data.nextTicketNumber = Number.isInteger(raw?.nextTicketNumber)
    ? raw.nextTicketNumber
    : 1;

  for (const [guildId, guildState] of Object.entries(data.guilds)) {
    data.guilds[guildId] = createGuildState(guildState);
  }

  if (raw?.config || raw?.fields) {
    data.legacy = createGuildState({
      config: raw.config,
      fields: raw.fields,
    });
  }

  delete data.config;
  delete data.fields;
  return data;
}

function ensureGuild(data, guildId) {
  if (!guildId) {
    throw new Error("guildId is required.");
  }

  if (!data.guilds[guildId]) {
    data.guilds[guildId] = data.legacy
      ? createGuildState(data.legacy)
      : createGuildState();
  }

  return data.guilds[guildId];
}

class Storage {
  constructor(filePath) {
    this.filePath = path.resolve(filePath || "data/data.json");
  }

  ensureFile() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (!fs.existsSync(this.filePath)) {
      this.write(clone(DEFAULT_DATA));
    }
  }

  read() {
    this.ensureFile();
    const raw = fs.readFileSync(this.filePath, "utf8");
    return normalizeData(JSON.parse(raw));
  }

  write(data) {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const normalized = normalizeData(data);
    delete normalized.legacy;

    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, `${JSON.stringify(normalized, null, 2)}\n`);
    fs.renameSync(tempPath, this.filePath);
  }

  update(mutator) {
    const data = this.read();
    const result = mutator(data);
    this.write(data);
    return result;
  }
}

module.exports = {
  DEFAULT_GUILD_CONFIG,
  Storage,
  ensureGuild,
};
