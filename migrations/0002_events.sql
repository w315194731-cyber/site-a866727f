-- The site's event record. POST /api/_site/events (the measurement kit and the
-- site's own track() calls) writes one row per visit or key action, so the
-- owner's Studio data view can read the funnel: shape from
-- .shipsite/plan/owner-accounts.md "Events".
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT
);

CREATE INDEX IF NOT EXISTS shipsite_events_occurred ON shipsite_events (occurred_at);
CREATE INDEX IF NOT EXISTS shipsite_events_name ON shipsite_events (name, occurred_at);
