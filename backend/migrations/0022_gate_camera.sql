-- 0022_gate_camera.sql — Gate "Path A" camera receiver (backend/src/gate-camera.js; owner inbox entry 82). TEST deployment only
-- (GATE_CAMERA = "test"). One row per camera plate event after normalising and de-duplicating. Plate text, region text, camera /
-- lane id, camera time, receive time, direction, confidence, state and a crop FLAG only: no column holds a picture or the
-- vendor's message. Rows are deleted after GATE_CAMERA_KEEP_HOURS (default 24) on the next write for the site.
CREATE TABLE IF NOT EXISTS gate_camera_events (
  site TEXT NOT NULL,
  id TEXT NOT NULL,
  source TEXT NOT NULL,
  camera_id TEXT NOT NULL DEFAULT '',
  lane_id TEXT NOT NULL DEFAULT '',
  plate TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  direction TEXT NOT NULL DEFAULT 'unknown',
  conf REAL,
  state TEXT NOT NULL DEFAULT 'new',
  crop INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  PRIMARY KEY (site, id)
);
CREATE INDEX IF NOT EXISTS gate_camera_events_site_recv ON gate_camera_events (site, received_at);
