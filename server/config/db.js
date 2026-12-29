import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";
dotenv.config();
import { config } from "dotenv";
config();

export const sql = neon(process.env.DATABASE_URL);

export async function initDB() {
  try {
    await sql.transaction([
      sql`
                CREATE TABLE IF NOT EXISTS users (
                    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    name                    VARCHAR(255) NOT NULL,
                    email                   VARCHAR(255) UNIQUE NOT NULL,
                    password                VARCHAR(255) NOT NULL,
                    storage_used            BIGINT NOT NULL DEFAULT 0,
                    storage_limit           BIGINT NOT NULL DEFAULT 1073741824,
                    theme                   VARCHAR(10) NOT NULL DEFAULT 'light',
                    language                VARCHAR(5) NOT NULL DEFAULT 'en',
                    reset_password_token    VARCHAR(128),
                    reset_password_expires  TIMESTAMPTZ,
                    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `,
      sql`
                CREATE TABLE IF NOT EXISTS folders (
                    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    name        VARCHAR(255) NOT NULL,
                    parent_id   UUID REFERENCES folders(id) ON DELETE SET NULL DEFAULT NULL,
                    owner_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    path        UUID[] NOT NULL DEFAULT '{}'::uuid[],
                    is_trashed  BOOLEAN NOT NULL DEFAULT FALSE,
                    trashed_at  TIMESTAMPTZ DEFAULT NULL,
                    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `,
      sql`
                CREATE TABLE IF NOT EXISTS files (
                    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    name          VARCHAR(255) NOT NULL,
                    original_name VARCHAR(255) NOT NULL,
                    mime_type     VARCHAR(128) NOT NULL,
                    size          BIGINT NOT NULL,
                    s3_key        VARCHAR(512) UNIQUE NOT NULL,
                    folder_id     UUID REFERENCES folders(id) ON DELETE SET NULL DEFAULT NULL,
                    owner_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    is_trashed    BOOLEAN NOT NULL DEFAULT FALSE,
                    trashed_at    TIMESTAMPTZ DEFAULT NULL,
                    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `,
      sql`
                CREATE TABLE IF NOT EXISTS share_links (
                    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    token         VARCHAR(64) UNIQUE NOT NULL,
                    resource_type VARCHAR(20) NOT NULL,
                    resource_id   UUID NOT NULL,
                    owner_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    permission    VARCHAR(20) NOT NULL DEFAULT 'download',
                    expires_at    TIMESTAMPTZ DEFAULT NULL,
                    access_count  INT NOT NULL DEFAULT 0,
                    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    CONSTRAINT unique_resource_owner UNIQUE (resource_id, owner_id)
                )
            `,
      sql`
                CREATE TABLE IF NOT EXISTS file_versions (
                    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    file_id       UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
                    version_num   INT NOT NULL,
                    name          VARCHAR(255) NOT NULL,
                    size          BIGINT NOT NULL,
                    s3_key        VARCHAR(512) NOT NULL,
                    mime_type     VARCHAR(128) NOT NULL,
                    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `,
      sql`
                CREATE TABLE IF NOT EXISTS activity_logs (
                    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    action        VARCHAR(64) NOT NULL,
                    details       TEXT,
                    ip_address    VARCHAR(45),
                    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `,
      sql`CREATE INDEX IF NOT EXISTS idx_file_versions_file ON file_versions (file_id, version_num DESC)`,
      sql`CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON activity_logs (user_id, created_at DESC)`,
      // Self-healing column backfill for existing databases (CREATE TABLE IF NOT EXISTS
      // never adds columns to an existing table). Keeps deployed Neon DB in sync.
      sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS theme VARCHAR(10) NOT NULL DEFAULT 'light'`,
      sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS language VARCHAR(5) NOT NULL DEFAULT 'en'`,
      sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_token VARCHAR(128)`,
      sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_expires TIMESTAMPTZ`,
      sql`CREATE INDEX IF NOT EXISTS idx_folders_owner_parent  ON folders (owner_id, parent_id, is_trashed)`,
      sql`CREATE INDEX IF NOT EXISTS idx_folders_owner_trashed ON folders (owner_id, is_trashed)`,
      sql`CREATE INDEX IF NOT EXISTS idx_folders_path          ON folders USING GIN (path)`,
      sql`CREATE INDEX IF NOT EXISTS idx_files_owner_folder         ON files (owner_id, folder_id, is_trashed)`,
      sql`CREATE INDEX IF NOT EXISTS idx_files_owner_trashed_date   ON files (owner_id, is_trashed, created_at DESC)`,
      sql`CREATE INDEX IF NOT EXISTS idx_files_owner_trashed_name   ON files (owner_id, is_trashed, name)`,
      sql`CREATE INDEX IF NOT EXISTS idx_shares_owner    ON share_links (owner_id, created_at DESC)`,
      sql`CREATE INDEX IF NOT EXISTS idx_shares_resource ON share_links (resource_id)`,
      // ===== Chat system tables =====
      sql`
                CREATE TABLE IF NOT EXISTS chats (
                    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    title               VARCHAR(255) NOT NULL,
                    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `,
      sql`
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    chat_id             UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
                    role                VARCHAR(10) NOT NULL,  -- 'user' or 'assistant'
                    content             TEXT NOT NULL,
                    file_ids            UUID[],  -- Optional: array of file references
                    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `,
      sql`CREATE INDEX IF NOT EXISTS idx_chat_messages_chat ON chat_messages (chat_id, created_at DESC)`,
      sql`CREATE INDEX IF NOT EXISTS idx_chats_user ON chats (user_id)`,
      // ===== End chat system tables =====
    ]);

    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Error initializing database:", error);
    throw error;
  }
}
