import { PGlite } from '@electric-sql/pglite'
import { type PGliteWithLive, live } from '@electric-sql/pglite/live'
import { electricSync } from '@electric-sql/pglite-sync'
import { TODOS_URL } from '../shared/app/config'
// import localSchemaMigrations from './local-schema.sql?raw'
import localSchemaMigrations from './local-schema';

// const schema = `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

// CREATE TABLE IF NOT EXISTS todo_synced (
//   id UUID PRIMARY KEY,
//   text TEXT NOT NULL,
//   status BOOLEAN NOT NULL,
//   write_id UUID
// );

// CREATE TABLE IF NOT EXISTS todo_local (
//   id UUID PRIMARY KEY,
//   text TEXT,
//   status BOOLEAN,
//   changed_columns TEXT[],
//   is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
//   write_id UUID NOT NULL
// );

// CREATE OR REPLACE VIEW todo AS
//   SELECT
//     COALESCE(local.id, synced.id) AS id,
//     CASE WHEN 'text' = ANY(local.changed_columns) THEN local.text ELSE synced.text END AS text,
//     CASE WHEN 'status' = ANY(local.changed_columns) THEN local.status ELSE synced.status END AS status
//   FROM todo_synced AS synced
//   FULL OUTER JOIN todo_local AS local
//     ON synced.id = local.id
//   WHERE local.id IS NULL OR local.is_deleted = FALSE;

// CREATE OR REPLACE FUNCTION delete_local_on_synced_insert_and_update_trigger()
// RETURNS TRIGGER AS $$
// BEGIN
//   DELETE FROM todo_local
//     WHERE id = NEW.id
//       AND write_id IS NOT NULL
//       AND write_id = NEW.write_id;
//   RETURN NEW;
// END;
// $$ LANGUAGE plpgsql;

// CREATE OR REPLACE FUNCTION delete_local_on_synced_delete_trigger()
// RETURNS TRIGGER AS $$
// BEGIN
//   DELETE FROM todo_local WHERE id = OLD.id;
//   RETURN OLD;
// END;
// $$ LANGUAGE plpgsql;

// CREATE OR REPLACE TRIGGER delete_local_on_synced_insert
// AFTER INSERT OR UPDATE ON todo_synced
// FOR EACH ROW
// EXECUTE FUNCTION delete_local_on_synced_insert_and_update_trigger();

// CREATE OR REPLACE TRIGGER delete_local_on_synced_delete
// AFTER DELETE ON todo_synced
// FOR EACH ROW
// EXECUTE FUNCTION delete_local_on_synced_delete_trigger();

// CREATE TABLE IF NOT EXISTS changes (
//   id BIGSERIAL PRIMARY KEY,
//   operation TEXT NOT NULL,
//   value JSONB NOT NULL,
//   write_id UUID NOT NULL,
//   transaction_id XID8 NOT NULL
// );

// CREATE OR REPLACE FUNCTION todo_insert_trigger()
// RETURNS TRIGGER AS $$
// DECLARE
//   local_write_id UUID := uuid_generate_v4();
// BEGIN
//   IF EXISTS (SELECT 1 FROM todo_synced WHERE id = NEW.id) THEN
//     RAISE EXCEPTION 'Cannot insert: id already exists in synced table';
//   END IF;
//   IF EXISTS (SELECT 1 FROM todo_local WHERE id = NEW.id) THEN
//     RAISE EXCEPTION 'Cannot insert: id already exists in local table';
//   END IF;
//   INSERT INTO todo_local (id, text, status, changed_columns, write_id)
//   VALUES (NEW.id, NEW.text, NEW.status, ARRAY['text', 'status'], local_write_id);
//   INSERT INTO changes (operation, value, write_id, transaction_id)
//   VALUES ('insert', jsonb_build_object('id', NEW.id, 'text', NEW.text, 'status', NEW.status), local_write_id, pg_current_xact_id());
//   RETURN NEW;
// END;
// $$ LANGUAGE plpgsql;

// CREATE OR REPLACE FUNCTION todo_update_trigger()
// RETURNS TRIGGER AS $$
// DECLARE
//   synced todo_synced%ROWTYPE;
//   local todo_local%ROWTYPE;
//   changed_cols TEXT[] := '{}';
//   local_write_id UUID := uuid_generate_v4();
// BEGIN
//   SELECT * INTO synced FROM todo_synced WHERE id = NEW.id;
//   SELECT * INTO local FROM todo_local WHERE id = NEW.id;
//   IF NOT FOUND THEN
//     IF NEW.text IS DISTINCT FROM synced.text THEN changed_cols := array_append(changed_cols, 'text'); END IF;
//     IF NEW.status IS DISTINCT FROM synced.status THEN changed_cols := array_append(changed_cols, 'status'); END IF;
//     INSERT INTO todo_local (id, text, status, changed_columns, write_id)
//     VALUES (NEW.id, NEW.text, NEW.status, changed_cols, local_write_id);
//   ELSE
//     UPDATE todo_local
//       SET
//         text = CASE WHEN NEW.text IS DISTINCT FROM synced.text THEN NEW.text ELSE local.text END,
//         status = CASE WHEN NEW.status IS DISTINCT FROM synced.status THEN NEW.status ELSE local.status END,
//         changed_columns = (
//           SELECT array_agg(DISTINCT col) FROM (
//             SELECT unnest(local.changed_columns) AS col
//             UNION
//             SELECT unnest(ARRAY['text', 'status']) AS col
//           ) AS cols
//           WHERE (
//             CASE
//               WHEN col = 'text' THEN COALESCE(NEW.text, local.text) IS DISTINCT FROM synced.text
//               WHEN col = 'status' THEN COALESCE(NEW.status, local.status) IS DISTINCT FROM synced.status
//             END
//           )
//         ),
//         write_id = local_write_id
//       WHERE id = NEW.id;
//   END IF;
//   INSERT INTO changes (operation, value, write_id, transaction_id)
//   VALUES ('update', jsonb_strip_nulls(jsonb_build_object('id', NEW.id, 'text', NEW.text, 'status', NEW.status)), local_write_id, pg_current_xact_id());
//   RETURN NEW;
// END;
// $$ LANGUAGE plpgsql;

// CREATE OR REPLACE FUNCTION todo_delete_trigger()
// RETURNS TRIGGER AS $$
// DECLARE
//   local_write_id UUID := uuid_generate_v4();
// BEGIN
//   IF EXISTS (SELECT 1 FROM todo_local WHERE id = OLD.id) THEN
//     UPDATE todo_local SET is_deleted = TRUE, write_id = local_write_id WHERE id = OLD.id;
//   ELSE
//     INSERT INTO todo_local (id, is_deleted, write_id) VALUES (OLD.id, TRUE, local_write_id);
//   END IF;
//   INSERT INTO changes (operation, value, write_id, transaction_id)
//   VALUES ('delete', jsonb_build_object('id', OLD.id), local_write_id, pg_current_xact_id());
//   RETURN OLD;
// END;
// $$ LANGUAGE plpgsql;

// CREATE OR REPLACE TRIGGER todo_insert
// INSTEAD OF INSERT ON todo
// FOR EACH ROW
// EXECUTE FUNCTION todo_insert_trigger();

// CREATE OR REPLACE TRIGGER todo_update
// INSTEAD OF UPDATE ON todo
// FOR EACH ROW
// EXECUTE FUNCTION todo_update_trigger();

// CREATE OR REPLACE TRIGGER todo_delete
// INSTEAD OF DELETE ON todo
// FOR EACH ROW
// EXECUTE FUNCTION todo_delete_trigger();

// CREATE OR REPLACE FUNCTION changes_notify_trigger()
// RETURNS TRIGGER AS $$
// BEGIN
//   NOTIFY changes;
//   RETURN NEW;
// END;
// $$ LANGUAGE plpgsql;

// CREATE OR REPLACE TRIGGER changes_notify
// AFTER INSERT ON changes
// FOR EACH ROW
// EXECUTE FUNCTION changes_notify_trigger();
// `;

const DATA_DIR = `idb://electric-write-patterns-example`

const registry = new Map<string, Promise<PGliteWithLive>>()

export default async function loadPGlite(): Promise<PGliteWithLive> {
  let loadingPromise = registry.get(`loadingPromise`)

  if (loadingPromise === undefined) {
    loadingPromise = _loadPGlite()

    registry.set(`loadingPromise`, loadingPromise)
  }

  return loadingPromise as Promise<PGliteWithLive>
}

async function _loadPGlite(): Promise<PGliteWithLive> {
  const pglite: PGliteWithLive = await PGlite.create(DATA_DIR, {
    extensions: {
      electric: electricSync(),
      live,
    },
  })

  await pglite.exec(localSchemaMigrations)

  await pglite.electric.syncShapeToTable({
    shape: {
      url: TODOS_URL,
      params: {
        table: `todo`,
      },
    },
    shapeKey: `todo`,
    table: `todo`,
    primaryKey: [`id`],
  })

  return pglite
}