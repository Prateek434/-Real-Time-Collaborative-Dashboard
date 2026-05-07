-- ============================================
-- Real-Time Collaborative Dashboard — Phase 1
-- Database Schema
-- ============================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. USERS TABLE
-- Stores registered user accounts
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(100)  NOT NULL,
    email       VARCHAR(255)  UNIQUE NOT NULL,
    password    VARCHAR(255)  NOT NULL,  -- bcrypt hash
    avatar_url  VARCHAR(500),
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for fast email lookups during login
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ============================================
-- 2. DASHBOARDS TABLE
-- Stores dashboard metadata (the canvas)
-- ============================================
CREATE TABLE IF NOT EXISTS dashboards (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title       VARCHAR(200)  NOT NULL DEFAULT 'Untitled Dashboard',
    description TEXT,
    owner_id    UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    layout      JSONB         DEFAULT '[]'::jsonb,  -- widget positions (Phase 2)
    is_public   BOOLEAN       DEFAULT false,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for listing dashboards by owner
CREATE INDEX IF NOT EXISTS idx_dashboards_owner ON dashboards(owner_id);

-- ============================================
-- 3. DATASETS TABLE
-- Stores uploaded CSV data as JSONB
-- ============================================
CREATE TABLE IF NOT EXISTS datasets (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name         VARCHAR(200)  NOT NULL,
    file_name    VARCHAR(255)  NOT NULL,     -- original filename
    columns      JSONB         NOT NULL,     -- array of column names
    data         JSONB         NOT NULL,     -- array of row objects
    row_count    INTEGER       DEFAULT 0,
    owner_id     UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    dashboard_id UUID          REFERENCES dashboards(id) ON DELETE SET NULL,
    created_at   TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for listing datasets by owner
CREATE INDEX IF NOT EXISTS idx_datasets_owner ON datasets(owner_id);
-- Index for listing datasets by dashboard
CREATE INDEX IF NOT EXISTS idx_datasets_dashboard ON datasets(dashboard_id);

-- ============================================
-- 4. WIDGETS TABLE (Phase 2)
-- Stores chart widget configurations
-- ============================================
CREATE TABLE IF NOT EXISTS widgets (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dashboard_id UUID          NOT NULL REFERENCES dashboards(id) ON DELETE CASCADE,
    dataset_id   UUID          REFERENCES datasets(id) ON DELETE SET NULL,
    type         VARCHAR(20)   NOT NULL DEFAULT 'bar',       -- bar, line, pie, area, doughnut
    title        VARCHAR(200)  DEFAULT 'Untitled Chart',
    config       JSONB         DEFAULT '{}'::jsonb,           -- x_column, y_column, colors, etc.
    position     JSONB         DEFAULT '{"x":0,"y":0,"w":6,"h":4}'::jsonb,
    version      INTEGER       DEFAULT 1,                     -- OCC Phase 5
    created_at   TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at   TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for listing widgets by dashboard
CREATE INDEX IF NOT EXISTS idx_widgets_dashboard ON widgets(dashboard_id);

-- ============================================
-- Helper: Auto-update "updated_at" column
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to users table
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to dashboards table
DROP TRIGGER IF EXISTS update_dashboards_updated_at ON dashboards;
CREATE TRIGGER update_dashboards_updated_at
    BEFORE UPDATE ON dashboards
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to widgets table
DROP TRIGGER IF EXISTS update_widgets_updated_at ON widgets;
CREATE TRIGGER update_widgets_updated_at
    BEFORE UPDATE ON widgets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 5. DASHBOARD ROLES TABLE (Phase 4)
-- Stores role-based permissions (editor, viewer)
-- ============================================
CREATE TABLE IF NOT EXISTS dashboard_roles (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dashboard_id UUID          NOT NULL REFERENCES dashboards(id) ON DELETE CASCADE,
    user_id      UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role         VARCHAR(20)   NOT NULL DEFAULT 'viewer', -- 'editor', 'viewer'
    created_at   TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(dashboard_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_dashboard_roles_dashboard ON dashboard_roles(dashboard_id);
CREATE INDEX IF NOT EXISTS idx_dashboard_roles_user ON dashboard_roles(user_id);

-- ============================================
-- 6. DASHBOARD VERSIONS TABLE (Phase 4)
-- Stores JSONB snapshots of widgets and layout
-- ============================================
CREATE TABLE IF NOT EXISTS dashboard_versions (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dashboard_id UUID          NOT NULL REFERENCES dashboards(id) ON DELETE CASCADE,
    name         VARCHAR(200)  DEFAULT 'Untitled Version',
    snapshot     JSONB         NOT NULL, -- array of widgets
    created_by   UUID          REFERENCES users(id) ON DELETE SET NULL,
    created_at   TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dashboard_versions_dashboard ON dashboard_versions(dashboard_id);
