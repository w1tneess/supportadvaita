CREATE TABLE IF NOT EXISTS checkouts (
  id TEXT PRIMARY KEY,
  amount INTEGER NOT NULL,
  created INTEGER NOT NULL,
  matched INTEGER
);
CREATE INDEX IF NOT EXISTS by_amount ON checkouts(amount, created);
CREATE INDEX IF NOT EXISTS by_time ON checkouts(created);
CREATE TABLE IF NOT EXISTS receipts (
  fingerprint TEXT PRIMARY KEY,
  seen INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS by_age ON receipts(seen);
CREATE TABLE IF NOT EXISTS sources (
  source TEXT PRIMARY KEY,
  seen INTEGER NOT NULL
);
