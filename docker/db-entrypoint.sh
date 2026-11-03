#!/bin/sh
set -eu
mkdir -p /run/miniaula
if [ ! -s /run/miniaula/db-password ]; then
  if [ -n "${INITIAL_DB_PASSWORD:-}" ]; then
    printf '%s' "$INITIAL_DB_PASSWORD" > /run/miniaula/db-password
  else
    head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' > /run/miniaula/db-password
  fi
fi
if [ ! -s /run/miniaula/jwt-secret ]; then
  if [ -n "${INITIAL_JWT_SECRET:-}" ]; then
    printf '%s' "$INITIAL_JWT_SECRET" > /run/miniaula/jwt-secret
  else
    head -c 48 /dev/urandom | od -An -tx1 | tr -d ' \n' > /run/miniaula/jwt-secret
  fi
fi
chmod 444 /run/miniaula/db-password /run/miniaula/jwt-secret
unset INITIAL_DB_PASSWORD INITIAL_JWT_SECRET
exec /usr/local/bin/docker-entrypoint.sh postgres
