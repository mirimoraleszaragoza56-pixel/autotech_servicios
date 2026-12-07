# Guía de Despliegue en Internet — AutoTech Servicios

Cumple con el requisito obligatorio: **la aplicación debe estar publicada en internet (Frontend + Backend + Base de Datos MySQL)**.

---

## Paso 1: Subir tu proyecto completo a GitHub
Desde `c:\xampp\htdocs\proyecto-final`:
```powershell
git init
git add .
git commit -m "Proyecto final AutoTech Servicios completo (Fases 1 a 6)"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/autotech-servicios.git
git push -u origin main
```

---

## Paso 2: Publicar Backend (CodeIgniter 4) + Base de Datos (MySQL) en Railway
1. Entra a https://railway.app e inicia sesión con tu cuenta de **GitHub**.
2. Crea un **New Project → Add MySQL** (esto crea tu base de datos MySQL en la nube).
3. En la pestaña **Connect / Variables** de MySQL copia `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD` y `MYSQLDATABASE`.
4. Importa el archivo `database/autotech_servicios.sql` usando MySQL Workbench, DBeaver o Railway Query.
5. En el mismo proyecto de Railway haz clic en **New → GitHub Repo** y selecciona `autotech-servicios` (Railway detectará automáticamente el `Dockerfile` de la raíz).
6. En **Variables** del servicio Backend agrega:
   - `CI_ENVIRONMENT=production`
   - `app.baseURL=https://TU-BACKEND.up.railway.app/`
   - `app.indexPage=`
   - `database.default.hostname=${{MySQL.MYSQLHOST}}`
   - `database.default.database=${{MySQL.MYSQLDATABASE}}`
   - `database.default.username=${{MySQL.MYSQLUSER}}`
   - `database.default.password=${{MySQL.MYSQLPASSWORD}}`
   - `database.default.port=${{MySQL.MYSQLPORT}}`
   - `CORS_ALLOWED_ORIGINS=https://TU-FRONTEND.vercel.app`
   - `cookie.secure=true`
   - `cookie.samesite=None`
7. Genera el dominio público en **Settings → Networking → Generate Domain** y verifica `https://TU-BACKEND.up.railway.app/api/health`.

---

## Paso 3: Publicar Frontend (Vue 3) en Vercel
1. Entra a https://vercel.com con tu cuenta de **GitHub**.
2. Haz clic en **Add New → Project** y elige `autotech-servicios`.
3. En **Root Directory**, selecciona **`frontend`**.
4. En **Environment Variables**, agrega:
   - `VITE_API_URL` = `https://TU-BACKEND.up.railway.app/api`
5. Haz clic en **Deploy**.
6. Copia el enlace final (`https://autotech-servicios.vercel.app`) y asegúrate de que esté puesto exactamente igual en `CORS_ALLOWED_ORIGINS` en Railway.

---

## Credenciales de demostración
- **Administrador:** `admin` / `Admin2026`
- **Recepcionista:** `recep` / `Recep2026`
- **Mecánicos:** `carlos` / `Mecanico2026` y `ana` / `Mecanico2026`
