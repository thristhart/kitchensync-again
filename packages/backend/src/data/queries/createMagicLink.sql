INSERT 
    INTO magic_links ( id,  email,  secret_hash,  timestamp,  session_secret_hash,  session_ua,  session_ip) 
    VALUES           (:id, :email, :secret_hash, :timestamp, :session_secret_hash, :session_ua, :session_ip)