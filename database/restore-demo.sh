
#!/bin/bash
set -e

echo "Restoring Lexora demo database..."

pg_restore \
  --username="$POSTGRES_USER" \
  --dbname="$POSTGRES_DB" \
  --no-owner \
  --no-acl \
  --exit-on-error \
  /database/lexora_backup.dump

echo "Lexora demo database restored successfully."
