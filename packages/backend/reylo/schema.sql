CREATE TABLE lobbies (
    id TEXT UNIQUE NOT NULL PRIMARY KEY,
    display_name TEXT
);

CREATE TABLE magic_links (
    id TEXT UNIQUE NOT NULL PRIMARY KEY,
    email TEXT NOT NULL,
    secret_hash TEXT UNIQUE NOT NULL,
    timestamp INTEGER NOT NULL,
    validated INTEGER,
    session_secret_hash TEXT NOT NULL,
    session_ua TEXT NOT NULL,
    session_ip TEXT NOT NULL
);

CREATE TABLE media_objects (
    id INTEGER UNIQUE NOT NULL PRIMARY KEY,
    faucet_data TEXT NOT NULL,
    title TEXT,
    image_url TEXT,
    duration_ms INTEGER,

    lobby_id INTEGER,
    FOREIGN KEY (lobby_id)
        REFERENCES lobbies(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

CREATE TABLE tokens (
    refresh_token_id TEXT UNIQUE NOT NULL PRIMARY KEY,
    refresh_token_secret_hash TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    timestamp INTEGER NOT NULL,
    session_ua TEXT NOT NULL,
    session_ip TEXT NOT NULL
);

CREATE TABLE users (
    id INTEGER UNIQUE NOT NULL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT
);

CREATE TABLE lobby_users (
    flags INTEGER,

    lobby_id INTEGER,
    user_id INTEGER,
    FOREIGN KEY (lobby_id)
        REFERENCES lobbies(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

CREATE TABLE public_key_credentials (
    public_key TEXT NOT NULL,
    counter INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    external_id TEXT NOT NULL,
    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
);

CREATE TABLE webauthn_challenges (
    challenge_id TEXT NOT NULL,
    challenge TEXT NOT NULL,
    timestamp INTEGER NOT NULL
);
