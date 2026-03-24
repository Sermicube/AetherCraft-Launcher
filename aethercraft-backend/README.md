# AetherCraft Backend

API REST para el launcher de Minecraft AetherCraft. Gestiona autenticación OAuth con Microsoft/Mojang, whitelist de jugadores, roles de admin y sincronización de mods.

## Stack

- **Runtime**: Node.js 20 + TypeScript
- **Framework**: Fastify 4
- **ORM**: Prisma + PostgreSQL
- **Cache**: Redis (Upstash)
- **Storage**: Cloudflare R2 (compatible S3)
- **Deploy**: Railway

---

## Setup local

### 1. Requisitos
- Node.js 20+
- PostgreSQL 15+
- Redis (o cuenta Upstash gratuita)

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
```bash
cp .env.example .env
# Editar .env con tus valores
```

### 4. Configurar Microsoft Azure
1. Ve a [portal.azure.com](https://portal.azure.com) → **App registrations** → **New registration**
2. Nombre: `AetherCraft Launcher`
3. Supported account types: **Personal Microsoft accounts only**
4. Redirect URI: `http://localhost:3000/auth/callback` (Web)
5. En **Certificates & secrets** → crea un client secret
6. En **API permissions** → agrega `XboxLive.signin` y `offline_access`
7. Copia el `Application (client) ID` y el secret al `.env`

### 5. Configurar Cloudflare R2
1. Ve a [dash.cloudflare.com](https://dash.cloudflare.com) → **R2**
2. Crea un bucket llamado `aethercraft-files`
3. En **Manage R2 API Tokens** → crea un token con permisos de Edit
4. Copia endpoint, access key y secret al `.env`

### 6. Base de datos
```bash
npm run db:push       # Crea las tablas (desarrollo)
# o
npm run db:migrate    # Con historial de migraciones (producción)
```

### 7. Crear el owner inicial
```sql
-- Ejecutar en tu BD después del primer login del owner
-- O usar Prisma Studio: npm run db:studio
INSERT INTO users (id, microsoft_id, minecraft_uuid, minecraft_username, role, active)
VALUES (gen_random_uuid(), 'PENDING', 'TU-UUID-DE-MINECRAFT', 'TuUsername', 'owner', true);
```

### 8. Iniciar servidor
```bash
npm run dev    # Desarrollo con hot reload
npm run build && npm start  # Producción
```

---

## Deploy en Railway

```bash
# 1. Instala Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Crear proyecto
railway new

# 4. Agregar PostgreSQL y Redis
railway add postgresql
railway add redis

# 5. Configurar variables de entorno en Railway dashboard
# (todas las del .env.example)

# 6. Deploy
railway up
```

---

## Endpoints

| Método | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| GET | `/health` | Público | Estado del servidor |
| GET | `/auth/url` | Público | URL OAuth de Microsoft |
| POST | `/auth/callback` | Público | Intercambiar code → JWT |
| POST | `/auth/logout` | Player+ | Cerrar sesión |
| GET | `/whitelist` | Admin+ | Listar jugadores |
| GET | `/whitelist/lookup?username=` | Admin+ | Buscar en Mojang |
| POST | `/whitelist` | Admin+ | Agregar jugador |
| DELETE | `/whitelist/:uuid` | Admin+ | Remover jugador |
| GET | `/whitelist/admins` | Owner | Listar admins |
| POST | `/whitelist/admins` | Owner | Promover a admin |
| DELETE | `/whitelist/admins/:uuid` | Owner | Degradar admin |
| GET | `/files` | Player+ | Manifiesto de archivos |
| POST | `/files` | Admin+ | Subir archivo |
| DELETE | `/files/:id` | Admin+ | Desactivar archivo |
| GET | `/server/connect` | Player+ | Datos de conexión al servidor |
| GET | `/server/status` | Player+ | Estado del servidor |

---

## Flujo de autenticación

```
Launcher → GET /auth/url → Abre ventana OS con URL de Microsoft
Usuario hace login en Microsoft
Microsoft redirige a redirect_uri con ?code=xxx&state=yyy
Launcher → POST /auth/callback { code, state }
Backend: code → MS token → Xbox Live → XSTS → Minecraft token → perfil Mojang
Backend: verifica whitelist en BD
Backend: genera JWT firmado { sub, role, minecraftUuid, minecraftUsername }
Launcher: guarda JWT, renderiza UI según role
Todas las requests siguientes: Authorization: Bearer <jwt>
```
