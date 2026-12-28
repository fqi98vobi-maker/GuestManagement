#!/bin/sh
# 사용: MONGO_URI=... sh scripts/backup.sh  (mongodump 필요, cron으로 매일 실행)
set -eu
umask 077
dir="${BACKUP_DIR:-backups}"
mkdir -p "$dir"
mongodump --uri="$MONGO_URI" --gzip --archive="$dir/db-$(date +%F).gz"
tar -czf "$dir/uploads-$(date +%F).tar.gz" uploads
find "$dir" -type f -mtime +14 -delete
