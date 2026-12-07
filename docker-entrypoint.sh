#!/bin/sh
set -e

PORT="${PORT:-8080}"
DB_HOST="${MYSQLHOST:-${MYSQL_HOST:-localhost}}"
DB_PORT="${MYSQLPORT:-${MYSQL_PORT:-3306}}"
DB_NAME="${MYSQLDATABASE:-${MYSQL_DATABASE:-autotech_servicios}}"
DB_USER="${MYSQLUSER:-${MYSQL_USER:-root}}"
DB_PASS="${MYSQLPASSWORD:-${MYSQL_PASSWORD:-}}"

if [ -n "${RAILWAY_PUBLIC_DOMAIN}" ]; then
  BASE_URL="https://${RAILWAY_PUBLIC_DOMAIN}/"
  COOKIE_SECURE="true"
  CORS_ORIGINS="${CORS_ALLOWED_ORIGINS:-https://${RAILWAY_PUBLIC_DOMAIN}}"
else
  BASE_URL="${APP_BASE_URL:-http://localhost:${PORT}/}"
  COOKIE_SECURE="${COOKIE_SECURE:-false}"
  CORS_ORIGINS="${CORS_ALLOWED_ORIGINS:-http://localhost:${PORT}}"
fi

# Generar .env de CodeIgniter 4 en tiempo de ejecución usando variables de Railway
cat > /var/www/html/.env <<EOF
CI_ENVIRONMENT = ${CI_ENVIRONMENT:-production}
app.baseURL = '${BASE_URL}'
app.indexPage = ''
app.appTimezone = 'America/Mexico_City'
app.defaultLocale = 'es'

database.default.hostname = '${DB_HOST}'
database.default.database = '${DB_NAME}'
database.default.username = '${DB_USER}'
database.default.password = '${DB_PASS}'
database.default.DBDriver = MySQLi
database.default.DBPrefix =
database.default.port = ${DB_PORT}

CORS_ALLOWED_ORIGINS = '${CORS_ORIGINS}'

cookie.secure = ${COOKIE_SECURE}
cookie.httponly = true
cookie.samesite = 'Lax'
EOF

# Importar automáticamente la base de datos si MySQL está disponible y aún no existen las tablas
if [ -n "${DB_HOST}" ] && [ "${DB_HOST}" != "localhost" ] && [ -f /var/www/html/database/autotech_taller.sql ]; then
  echo "[AutoTech] Verificando conexión a MySQL (${DB_HOST}:${DB_PORT}/${DB_NAME})..."
  for i in 1 2 3 4 5 6 7 8 9 10; do
    if MYSQL_PWD="${DB_PASS}" mysql --protocol=TCP -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" "${DB_NAME}" -e "SELECT 1;" >/dev/null 2>&1; then
      TABLE_EXISTS=$(MYSQL_PWD="${DB_PASS}" mysql --protocol=TCP -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" "${DB_NAME}" -Nse "SHOW TABLES LIKE 'roles_puestos';" 2>/dev/null || true)
      if [ -z "${TABLE_EXISTS}" ]; then
        echo "[AutoTech] Base de datos vacía: importando database/autotech_taller.sql..."
        sed -E '/^[[:space:]]*CREATE DATABASE/Id; /^[[:space:]]*CHARACTER SET/Id; /^[[:space:]]*COLLATE/Id; /^[[:space:]]*USE[[:space:]]+autotech_servicios/Id' /var/www/html/database/autotech_taller.sql \
          | MYSQL_PWD="${DB_PASS}" mysql --protocol=TCP -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" --default-character-set=utf8mb4 "${DB_NAME}"
        echo "[AutoTech] Importación de 21 tablas completada."
      else
        echo "[AutoTech] Esquema ya existente en MySQL."
      fi
      break
    fi
    echo "[AutoTech] Esperando a MySQL (intento ${i}/10)..."
    sleep 2
  done
fi

# Configurar Apache en el puerto dinámico de Railway ($PORT)
sed -i "s/Listen 80/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/g" /etc/apache2/sites-available/000-default.conf

exec apache2-foreground
