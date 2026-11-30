-- external_id is not null with no default, so the copy fails on a table that has rows: give it a default, or add it nullable, fill it, then make it not null
CREATE TABLE new_public_key_credentials (
    public_key TEXT NOT NULL,
    counter INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    external_id TEXT NOT NULL,
    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
);
insert into new_public_key_credentials (rowid, public_key, counter, user_id) select rowid, public_key, counter, user_id from public_key_credentials;
drop table public_key_credentials;
alter table new_public_key_credentials rename to public_key_credentials;
