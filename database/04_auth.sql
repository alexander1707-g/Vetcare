-- Migración de autenticación para una base existente.
-- Ejecutar como vetcare_admin.
BEGIN;
SET ROLE vetcare_admin;
SET search_path TO vetcare;

CREATE TABLE IF NOT EXISTS vetcare.users (
    id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    name          VARCHAR(120) NOT NULL DEFAULT 'Administrador',
    role          VARCHAR(30)  NOT NULL DEFAULT 'user'
                  CHECK (role IN ('user', 'admin')),
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    email_verified BOOLEAN     NOT NULL DEFAULT FALSE,
    email_verification_token_hash CHAR(64),
    email_verification_expires_at TIMESTAMPTZ,
    token_version INTEGER      NOT NULL DEFAULT 0,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique_idx
    ON vetcare.users (LOWER(email));

ALTER TABLE vetcare.users
    ALTER COLUMN role SET DEFAULT 'user';
ALTER TABLE vetcare.users
    ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vetcare.users
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE vetcare.users
    ALTER COLUMN email_verified SET DEFAULT FALSE;
ALTER TABLE vetcare.users
    ADD COLUMN IF NOT EXISTS email_verification_token_hash CHAR(64);
ALTER TABLE vetcare.users
    ADD COLUMN IF NOT EXISTS email_verification_expires_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_users_email_verification_token
    ON vetcare.users (email_verification_token_hash)
    WHERE email_verification_token_hash IS NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'users_role_check'
          AND conrelid = 'vetcare.users'::regclass
    ) THEN
        ALTER TABLE vetcare.users
            ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'));
    END IF;
END;
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE vetcare.users TO vetcare_app;
REVOKE UPDATE ON TABLE vetcare.users FROM vetcare_app;
GRANT UPDATE (email, name, password_hash, is_active, email_verified,
              email_verification_token_hash, email_verification_expires_at,
              token_version, updated_at)
    ON TABLE vetcare.users TO vetcare_app;
REVOKE TRUNCATE ON TABLE vetcare.users FROM vetcare_app;
GRANT USAGE, SELECT ON SEQUENCE vetcare.users_id_seq TO vetcare_app;

RESET ROLE;
COMMIT;