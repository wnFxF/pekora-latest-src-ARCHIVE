exports.up = async function (knex) {
  // Keep the legacy Kandi field in sync with discord_links.
  await knex.raw('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS discord_id TEXT');
  await knex.raw('CREATE UNIQUE INDEX IF NOT EXISTS user_discord_id_uq ON "user" (discord_id) WHERE discord_id IS NOT NULL');

  await knex.raw(`
    CREATE TABLE IF NOT EXISTS discord_links (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
      discord_id TEXT NOT NULL,
      discord_username TEXT NOT NULL,
      discord_display_name TEXT,
      verified BOOLEAN NOT NULL DEFAULT TRUE,
      verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      in_guild BOOLEAN,
      guild_checked_at TIMESTAMPTZ,
      CONSTRAINT discord_links_user_uq UNIQUE (user_id),
      CONSTRAINT discord_links_discord_uq UNIQUE (discord_id)
    )
  `);
  await knex.raw(`
    CREATE TABLE IF NOT EXISTS discord_oauth_states (
      state_hash TEXT PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await knex.raw('CREATE INDEX IF NOT EXISTS discord_oauth_states_expires_idx ON discord_oauth_states (expires_at)');
};

exports.down = async function (knex) {
  // Preserve user.discord_id: it may contain real linked-account data.
  await knex.raw('DROP TABLE IF EXISTS discord_oauth_states');
  await knex.raw('DROP TABLE IF EXISTS discord_links');
  await knex.raw('DROP INDEX IF EXISTS user_discord_id_uq');
};
