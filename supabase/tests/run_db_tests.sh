#!/usr/bin/env bash
# يشغّل الـ migrations واختبارات RLS على Postgres مؤقت (يحتاج postgres مثبّت محلياً).
# لو شغّلتيه كـ root، السيرفر يشتغل بمستخدم postgres تلقائياً.
set -euo pipefail
PGBIN=${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1)}
PORT=${PORT:-54329}
AS=()
[ "$(id -u)" = 0 ] && AS=(runuser -u postgres --)
DIR=$("${AS[@]}" mktemp -d)
trap '"${AS[@]}" "$PGBIN/pg_ctl" -D "$DIR" stop -m fast >/dev/null 2>&1 || true; "${AS[@]}" rm -rf "$DIR"' EXIT
"${AS[@]}" "$PGBIN/initdb" -D "$DIR" -U postgres >/dev/null
"${AS[@]}" "$PGBIN/pg_ctl" -D "$DIR" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
PSQL=(psql -h "$DIR" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
HERE=$(cd "$(dirname "$0")" && pwd)
"${PSQL[@]}" < "$HERE/supabase_stub.sql"
for f in "$HERE"/../migrations/*.sql; do echo "migration: $(basename "$f")"; "${PSQL[@]}" < "$f"; done
"${PSQL[@]}" < "$HERE/rls_test.sql"
