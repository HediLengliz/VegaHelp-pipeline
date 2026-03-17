#!/bin/bash
# VegaOps Database Restore Script
# Usage: ./restore-db.sh <backup_dir>
# Example: ./restore-db.sh ./backups/20260317_085314

set -e

BACKUP_DIR="${1}"
CONTAINER="vegaops-postgres"
PG_USER="vegaops"

DATABASES=(
  "vegaops_users"
  "vegaops_identity"
  "vegaops_ticket"
  "vegaops_audit"
  "vegaops_asset"
  "vegaops_ai"
  "vegaops_notification"
  "vegaops_bitlocker"
)

# Validate input
if [ -z "${BACKUP_DIR}" ]; then
  echo "Usage: ./restore-db.sh <backup_dir>"
  echo ""
  echo "Available backups:"
  ls -1t ./backups/ 2>/dev/null | head -10 | while read d; do
    echo "  ./backups/${d}"
  done
  exit 1
fi

if [ ! -d "${BACKUP_DIR}" ]; then
  echo "ERROR: Backup directory not found: ${BACKUP_DIR}"
  exit 1
fi

# Check postgres container is running
if ! docker ps --filter "name=${CONTAINER}" --filter "status=running" -q | grep -q .; then
  echo "ERROR: ${CONTAINER} is not running. Start it first with: docker-compose up -d postgres"
  exit 1
fi

echo "Restoring from: ${BACKUP_DIR}"
echo ""
echo "WARNING: This will OVERWRITE all existing data in the target databases."
read -p "Are you sure? (yes/no): " CONFIRM
if [ "${CONFIRM}" != "yes" ]; then
  echo "Aborted."
  exit 0
fi

echo ""
echo "Starting restore..."
echo "=========================================="

for DB in "${DATABASES[@]}"; do
  FILE="${BACKUP_DIR}/${DB}.sql"
  if [ ! -f "${FILE}" ]; then
    echo "  [SKIP] ${DB} — backup file not found"
    continue
  fi

  echo -n "  Restoring ${DB}... "

  # Drop all existing tables in the database (clean restore)
  docker exec -i "${CONTAINER}" psql -U "${PG_USER}" -d "${DB}" -c "
    DROP SCHEMA public CASCADE;
    CREATE SCHEMA public;
    GRANT ALL ON SCHEMA public TO ${PG_USER};
  " > /dev/null 2>&1

  # Restore from dump
  docker exec -i "${CONTAINER}" psql -U "${PG_USER}" -d "${DB}" < "${FILE}" > /dev/null 2>&1

  echo "done"
done

echo "=========================================="
echo "Restore complete!"
echo ""
echo "IMPORTANT: Restart all services to let Flyway validate the restored schema:"
echo "  docker-compose restart"