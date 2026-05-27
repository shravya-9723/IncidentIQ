import Database from 'better-sqlite3';

const db = new Database('incidentiq.db');
db.pragma('foreign_keys = ON');

const createIncidentsTableSql = `
  CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high', 'critical')),
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'investigating', 'resolved', 'closed')),
    reporter_name TEXT NOT NULL,
    latest_update TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`;

db.exec(`
  ${createIncidentsTableSql}

  CREATE TABLE IF NOT EXISTS incident_updates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    incident_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    author_name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ai_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    incident_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('summary', 'next_actions')),
    result_text TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
  );
`);

function ensureClosedStatusSupported() {
  const table = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'incidents'")
    .get();

  if (!table?.sql || table.sql.includes("'closed'")) return;

  db.pragma('foreign_keys = OFF');
  db.exec(`
    CREATE TABLE incidents_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high', 'critical')),
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'investigating', 'resolved', 'closed')),
      reporter_name TEXT NOT NULL,
      latest_update TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    INSERT INTO incidents_new (
      id, title, description, priority, status, reporter_name, latest_update, created_at, updated_at
    )
    SELECT
      id, title, description, priority, status, reporter_name, latest_update, created_at, updated_at
    FROM incidents;

    DROP TABLE incidents;
    ALTER TABLE incidents_new RENAME TO incidents;
  `);
  db.pragma('foreign_keys = ON');
}

ensureClosedStatusSupported();

const incidentFields = `
  id, title, description, priority, status, reporter_name, latest_update, created_at, updated_at
`;

export function listIncidents() {
  return db.prepare(`SELECT ${incidentFields} FROM incidents ORDER BY datetime(updated_at) DESC`).all();
}

export function createIncident({ title, description, priority, reporter_name }) {
  const result = db
    .prepare(
      `INSERT INTO incidents (title, description, priority, reporter_name, latest_update)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(title, description || '', priority || 'medium', reporter_name, description || '');

  return getIncidentById(result.lastInsertRowid);
}

export function getIncidentById(id) {
  return db.prepare(`SELECT ${incidentFields} FROM incidents WHERE id = ?`).get(id);
}

export function getIncidentWithDetails(id) {
  const incident = getIncidentById(id);
  if (!incident) return null;

  const updates = db
    .prepare(
      `SELECT id, incident_id, message, author_name, created_at
       FROM incident_updates
       WHERE incident_id = ?
       ORDER BY datetime(created_at) ASC, id ASC`
    )
    .all(id);

  const latest_ai_result = db
    .prepare(
      `SELECT id, incident_id, type, result_text, created_at
       FROM ai_results
       WHERE incident_id = ?
       ORDER BY datetime(created_at) DESC, id DESC
       LIMIT 1`
    )
    .get(id);

  return { ...incident, updates, latest_ai_result: latest_ai_result || null };
}

export function updateIncidentStatus(id, status) {
  db.prepare(
    `UPDATE incidents
     SET status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(status, id);

  return getIncidentById(id);
}

export function createIncidentUpdate(id, { message, author_name }) {
  const insert = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO incident_updates (incident_id, message, author_name)
         VALUES (?, ?, ?)`
      )
      .run(id, message, author_name);

    db.prepare(
      `UPDATE incidents
       SET latest_update = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(message, id);

    return result.lastInsertRowid;
  });

  const updateId = insert();
  return db
    .prepare('SELECT id, incident_id, message, author_name, created_at FROM incident_updates WHERE id = ?')
    .get(updateId);
}

export function saveAIResult(id, type, resultText) {
  const result = db
    .prepare(
      `INSERT INTO ai_results (incident_id, type, result_text)
       VALUES (?, ?, ?)`
    )
    .run(id, type, resultText);

  return db
    .prepare('SELECT id, incident_id, type, result_text, created_at FROM ai_results WHERE id = ?')
    .get(result.lastInsertRowid);
}

export default db;
