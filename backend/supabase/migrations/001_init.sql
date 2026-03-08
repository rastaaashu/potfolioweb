-- ============================================================================
-- RastamanOS – Initial Database Migration
-- ============================================================================

-- ---------- Helper: updated_at trigger function ----------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TABLES
-- ============================================================================

-- ---------- projects ----------

CREATE TABLE IF NOT EXISTS projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  long_description TEXT,
  tech_stack  TEXT[] DEFAULT '{}',
  image_url   TEXT,
  live_url    TEXT,
  repo_url    TEXT,
  category    TEXT NOT NULL DEFAULT 'other',
  featured    BOOLEAN NOT NULL DEFAULT FALSE,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- skills ----------

CREATE TABLE IF NOT EXISTS skills (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  category   TEXT NOT NULL DEFAULT 'other',
  icon       TEXT,
  level      INT NOT NULL DEFAULT 0 CHECK (level >= 0 AND level <= 100),
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER skills_updated_at
  BEFORE UPDATE ON skills
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- experience ----------

CREATE TABLE IF NOT EXISTS experience (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company     TEXT NOT NULL,
  role        TEXT NOT NULL,
  description TEXT,
  start_date  DATE NOT NULL,
  end_date    DATE,
  current     BOOLEAN NOT NULL DEFAULT FALSE,
  tech_stack  TEXT[] DEFAULT '{}',
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER experience_updated_at
  BEFORE UPDATE ON experience
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- contact_submissions ----------

CREATE TABLE IF NOT EXISTS contact_submissions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  subject    TEXT,
  message    TEXT NOT NULL CHECK (char_length(message) >= 10),
  read       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- analytics_events ----------

CREATE TABLE IF NOT EXISTS analytics_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type  TEXT NOT NULL,
  page        TEXT,
  referrer    TEXT,
  session_id  TEXT,
  user_agent  TEXT,
  ip_address  INET,
  metadata    JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- live_visitors ----------

CREATE TABLE IF NOT EXISTS live_visitors (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  socket_id    TEXT NOT NULL UNIQUE,
  session_id   TEXT,
  current_page TEXT,
  referrer     TEXT,
  user_agent   TEXT,
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- blog_posts ----------

CREATE TABLE IF NOT EXISTS blog_posts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  slug         TEXT NOT NULL UNIQUE,
  excerpt      TEXT,
  content      TEXT NOT NULL,
  cover_image  TEXT,
  tags         TEXT[] DEFAULT '{}',
  published    BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  author_id    UUID,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER blog_posts_updated_at
  BEFORE UPDATE ON blog_posts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_projects_slug       ON projects (slug);
CREATE INDEX IF NOT EXISTS idx_projects_category   ON projects (category);
CREATE INDEX IF NOT EXISTS idx_projects_active      ON projects (active);
CREATE INDEX IF NOT EXISTS idx_skills_category     ON skills (category);
CREATE INDEX IF NOT EXISTS idx_analytics_session   ON analytics_events (session_id);
CREATE INDEX IF NOT EXISTS idx_analytics_created   ON analytics_events (created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_events (event_type);
CREATE INDEX IF NOT EXISTS idx_contact_created     ON contact_submissions (created_at);
CREATE INDEX IF NOT EXISTS idx_blog_slug           ON blog_posts (slug);
CREATE INDEX IF NOT EXISTS idx_blog_published      ON blog_posts (published);
CREATE INDEX IF NOT EXISTS idx_live_visitors_socket ON live_visitors (socket_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE projects            ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills              ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience          ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events    ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_visitors       ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts          ENABLE ROW LEVEL SECURITY;

-- ---------- Public READ policies ----------

-- Anyone can read active projects
CREATE POLICY "Public read active projects"
  ON projects FOR SELECT
  USING (active = TRUE);

-- Anyone can read skills
CREATE POLICY "Public read skills"
  ON skills FOR SELECT
  USING (TRUE);

-- Anyone can read experience
CREATE POLICY "Public read experience"
  ON experience FOR SELECT
  USING (TRUE);

-- Anyone can read published blog posts
CREATE POLICY "Public read published blog posts"
  ON blog_posts FOR SELECT
  USING (published = TRUE);

-- ---------- Public INSERT policies ----------

-- Anyone can submit a contact form
CREATE POLICY "Public insert contact submissions"
  ON contact_submissions FOR INSERT
  WITH CHECK (TRUE);

-- Anyone can insert analytics events
CREATE POLICY "Public insert analytics events"
  ON analytics_events FOR INSERT
  WITH CHECK (TRUE);

-- Anyone can insert/update/delete live visitors (socket-managed)
CREATE POLICY "Public manage live visitors"
  ON live_visitors FOR ALL
  USING (TRUE)
  WITH CHECK (TRUE);

-- ---------- Admin (authenticated) WRITE policies ----------

CREATE POLICY "Admin full access projects"
  ON projects FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE POLICY "Admin full access skills"
  ON skills FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE POLICY "Admin full access experience"
  ON experience FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE POLICY "Admin full access contact submissions"
  ON contact_submissions FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE POLICY "Admin full access analytics events"
  ON analytics_events FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE POLICY "Admin full access blog posts"
  ON blog_posts FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);
