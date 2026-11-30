INSERT 
    INTO tokens ( user_id,  refresh_token_id,  refresh_token_secret_hash,  timestamp,  session_ua,  session_ip)
    VALUES      (:user_id, :refresh_token_id, :refresh_token_secret_hash, :timestamp, :session_ua, :session_ip)