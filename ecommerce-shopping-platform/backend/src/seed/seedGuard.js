// Safety checks that run BEFORE the seed script connects to MongoDB or deletes anything.
// Pure function (no database access) so it can be tested on its own.

const PLACEHOLDER_DB = 'your_database_name';

// Returns the database name from a MongoDB URI, or '' when the URI has none
const dbNameFromUri = (uri) => {
  const m = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?#]*)/.exec(String(uri || ''));
  return m ? decodeURIComponent(m[1]) : '';
};

// Host part of the URI with any user:password removed, safe to print
const safeHostFromUri = (uri) => {
  const m = /^mongodb(?:\+srv)?:\/\/([^/]+)/.exec(String(uri || ''));
  if (!m) return 'unknown';
  const at = m[1].lastIndexOf('@');
  return at === -1 ? m[1] : m[1].slice(at + 1);
};

const checkSeedTarget = ({ mongoUri, allowedDb, nodeEnv }) => {
  if (nodeEnv === 'production') throw new Error('Refusing to seed in production');

  if (!allowedDb || !String(allowedDb).trim()) {
    throw new Error(
      'SEED_ALLOWED_DB is not set. Set it in .env to the exact database name inside MONGO_URI to allow seeding.'
    );
  }

  const dbName = dbNameFromUri(mongoUri);
  if (!dbName) throw new Error('MONGO_URI has no database name. Add one, for example .../my_test_db');
  if (dbName === PLACEHOLDER_DB || allowedDb === PLACEHOLDER_DB) {
    throw new Error('Database name is still the placeholder. Use your own disposable test database name.');
  }
  if (dbName !== allowedDb) {
    throw new Error(
      `SEED_ALLOWED_DB ("${allowedDb}") does not match the database in MONGO_URI ("${dbName}"). Nothing was deleted.`
    );
  }

  return { dbName, host: safeHostFromUri(mongoUri) };
};

module.exports = { checkSeedTarget, dbNameFromUri, safeHostFromUri };
