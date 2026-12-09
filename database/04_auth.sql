-- Migración de autenticación para una base existente.
-- Ejecutar como vetcare_admin.
-- No elimina columnas legacy de verificación que ya existan en vetcare.users.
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
GRANT UPDATE (email, name, password_hash, is_active, token_version, updated_at)
    ON TABLE vetcare.users TO vetcare_app;
REVOKE TRUNCATE ON TABLE vetcare.users FROM vetcare_app;
GRANT USAGE, SELECT ON SEQUENCE vetcare.users_id_seq TO vetcare_app;

RESET ROLE;
COMMIT;