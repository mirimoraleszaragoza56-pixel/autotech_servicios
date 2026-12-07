# ==============================================================================
# Stage 1: Compilar Frontend Angular 19 (producción, same-origin /api)
# ==============================================================================
FROM node:20-alpine AS frontend-builder

WORKDIR /frontend
COPY frontend/autotech-angular/package.json frontend/autotech-angular/package-lock.json ./
RUN npm ci

COPY frontend/autotech-angular/ ./
RUN npm run build

# ==============================================================================
# Stage 2: Backend CodeIgniter 4 (PHP 8.3 + Apache) + SPA Angular compilada
# ==============================================================================
FROM php:8.3-apache

RUN apt-get update && apt-get install -y \
    libicu-dev \
    zip \
    unzip \
    git \
    default-mysql-client \
    && docker-php-ext-install intl mysqli pdo_mysql \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf \
    && printf '<Directory /var/www/html/public>\n    Options -Indexes +FollowSymLinks\n    AllowOverride All\n    Require all granted\n</Directory>\n' > /etc/apache2/conf-available/ci4.conf \
    && a2enconf ci4

WORKDIR /var/www/html

# Instalar dependencias PHP de CodeIgniter 4
COPY backend/autotech-codeigniter/composer.json backend/autotech-codeigniter/composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction --no-progress

# Copiar código del backend y script SQL
COPY backend/autotech-codeigniter/ /var/www/html/
COPY database/autotech_taller.sql /var/www/html/database/autotech_taller.sql

# Copiar el frontend Angular compilado dentro de /public
COPY --from=frontend-builder /frontend/dist/autotech-angular/browser/ /var/www/html/public/

# Configurar .htaccess unificado: /api/* -> CodeIgniter 4, resto -> Angular SPA
RUN cat > /var/www/html/public/.htaccess <<'EOF'
DirectoryIndex index.html index.php
Options -Indexes

<IfModule mod_rewrite.c>
    Options +FollowSymlinks
    RewriteEngine On

    # Enviar cualquier petición /api/* al controlador frontal de CodeIgniter 4
    RewriteRule ^api(/.*)?$ index.php/$0 [L,NC,QSA]

    # Pasar encabezado Authorization si existe
    RewriteCond %{HTTP:Authorization} .
    RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]

    # Servir archivos estáticos existentes (JS, CSS, media, favicon)
    RewriteCond %{REQUEST_FILENAME} -f
    RewriteRule ^ - [L]

    # Fallback SPA de Angular Router
    RewriteRule ^ index.html [L]
</IfModule>
EOF

# Permisos de escritura para CodeIgniter 4
RUN mkdir -p /var/www/html/writable/cache \
    /var/www/html/writable/logs \
    /var/www/html/writable/session \
    /var/www/html/writable/uploads \
    /var/www/html/writable/debugbar \
    && chown -R www-data:www-data /var/www/html/writable \
    && chmod -R 775 /var/www/html/writable

# Entrypoint (convierte CRLF a LF por seguridad en Windows)
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
    && chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
