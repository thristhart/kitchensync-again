import { DatabaseSync } from "node:sqlite";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw "Missing DATABASE_URL env variable";
}

const dbPath = databaseUrl.split("sqlite:")[1]!;

function createDatabase() {
  const database = new DatabaseSync(dbPath);
  database.exec(
    "pragma journal_mode = wal; pragma synchronous = normal; pragma busy_timeout = 5000;",
  );
  return database;
}

let db: DatabaseSync | undefined;

export function database() {
  return (db ??= createDatabase());
}
