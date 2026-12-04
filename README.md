# VetCare

Sistema web de gestión para una clínica veterinaria, desarrollado como proyecto final de la asignatura **Bases de Datos**. Integra una base de datos relacional en la nube (PostgreSQL en Neon), una API REST con Node.js y Express, y una interfaz web en HTML, CSS y JavaScript.

| Recurso | Enlace |
| --- | --- |
| Frontend (Vercel) | https://vetcare-frontend-eosin.vercel.app/ |
| Backend (Render) | https://vetcare-k3uk.onrender.com/ |
| Repositorio | https://github.com/alexander1707-g/Vetcare |

> **Nota:** el backend está desplegado en el plan gratuito de Render, por lo que la primera petición después de un periodo de inactividad puede tardar cerca de 50 segundos.

---

## Tabla de contenido

1. [Contexto y objetivo](#1-contexto-y-objetivo)
2. [Integrantes y distribución del trabajo](#2-integrantes-y-distribución-del-trabajo)
3. [Tecnologías](#3-tecnologías)
4. [Arquitectura](#4-arquitectura)
5. [Base de datos](#5-base-de-datos)
6. [Seguridad y decisiones de diseño](#6-seguridad-y-decisiones-de-diseño)
7. [Instalación y ejecución](#7-instalación-y-ejecución)
8. [Estructura del repositorio](#8-estructura-del-repositorio)
9. [Referencia de la API](#9-referencia-de-la-api)
10. [Módulo de Veterinarios](#10-módulo-de-veterinarios)
11. [Módulo de Mascotas](#11-módulo-de-mascotas)
12. [Frontend](#12-frontend)
13. [Despliegue](#13-despliegue)
14. [Estado de avance](#14-estado-de-avance)
15. [Solución de problemas](#15-solución-de-problemas)
16. [Capturas de pantalla](#16-capturas-de-pantalla)

---

## 1. Contexto y objetivo

La clínica VetCare registraba su información en cuadernos y hojas de cálculo, lo que generaba tres problemas:

- **Datos duplicados:** un mismo cliente aparecía varias veces con teléfonos distintos.
- **Información difícil de encontrar:** consultar las vacunas de una mascota o la fecha de un refuerzo implicaba buscar manualmente.
- **Ausencia de indicadores:** no era posible saber qué veterinario atendía más citas ni qué productos se vendían más.

**Objetivo:** construir una aplicación que centralice la información en una base de datos relacional, la exponga mediante una API y permita gestionarla y consultarla desde una interfaz web, con todo el acceso a datos escrito en SQL de forma manual (sin ORM) y mediante consultas parametrizadas.

**Alcance del equipo:** la base de datos completa (16 tablas) es común a todo el proyecto. El equipo tiene cuatro integrantes, dos de backend y dos de frontend. Cada integrante de backend desarrolla un CRUD completo sobre una tabla asignada y una serie de reportes con `JOIN`, funciones de agregación, `GROUP BY` y `HAVING`; los integrantes de frontend construyen las pantallas que consumen esa API.

---

## 2. Integrantes y distribución del trabajo

El equipo está formado por cuatro integrantes: dos en backend y dos en frontend.

| Integrante | Rol | Responsabilidad |
| --- | --- | --- |
| _Heidy Lizeth Conde Jaimes_ | Backend | CRUD de `veterinarians` (Veterinarios) y 4 reportes de veterinarios |
| _Gender Alexander Camacho Garcia_ | Backend | CRUD de `pets` (Mascotas) y 4 reportes de mascotas |
| _Geydi Charith Portilla Mantilla_ | Frontend | Pantallas del módulo de Veterinarios y su página de reportes |
| _Julieth Daniela Gutierrez Tarazona_ | Frontend | Pantallas del módulo de Mascotas y su página de reportes |

Trabajo compartido: configuración de la base en Neon, servidor Express, conexión con `pg`, despliegue, README y presentación.

---

## 3. Tecnologías

| Tecnología | Uso en el proyecto |
| --- | --- |
| PostgreSQL | Motor de base de datos relacional |
| Neon | Servicio en la nube donde se aloja PostgreSQL |
| Node.js (v20 o superior) | Entorno de ejecución del backend |
| Express | Servidor HTTP y definición de la API REST |
| `pg` | Controlador que conecta Node.js con PostgreSQL y ejecuta consultas parametrizadas |
| `dotenv` | Carga de variables de entorno desde `.env.local` o `.env` |
| `cors` | Control de los orígenes autorizados para consumir la API |
| HTML, CSS y JavaScript | Interfaz de usuario y comunicación con la API mediante `fetch()` |
| Git y GitHub | Control de versiones y repositorio |
| Vercel y Render | Despliegue del frontend y del backend |

---

## 4. Arquitectura

El sistema se organiza en tres capas. **Todo el SQL se encuentra en el backend**; el frontend nunca se conecta directamente a la base de datos.

```
┌──────────────────┐   HTTP + JSON    ┌────────────────────────┐   SQL (SSL)    ┌──────────────────┐
│     Frontend     │ ───────────────► │   API REST (Express)   │ ─────────────► │  PostgreSQL      │
│ HTML / CSS / JS  │ ◄─────────────── │  routes → controllers  │ ◄───────────── │  en Neon         │
│                  │  GET POST PUT    │  → queries (SQL)       │  usuario       │  esquema vetcare │
└──────────────────┘  DELETE          └────────────────────────┘  vetcare_app   └──────────────────┘
```

### Flujo de una petición

1. El frontend solicita un recurso con `fetch()` (por ejemplo, `GET /api/veterinarios`).
2. La **ruta** identifica el endpoint y lo dirige al controlador.
3. El **controlador** valida los datos recibidos y llama a la función de consulta.
4. La **consulta** ejecuta el SQL parametrizado contra Neon mediante `pg`.
5. El resultado regresa en formato JSON con la estructura `{ ok, total, data }`, o con un mensaje de error claro.

---

## 5. Base de datos

La base se llama `vetcare` y todas sus tablas viven en el esquema `vetcare` (no se usa `public`). Contiene **16 tablas** organizadas en cuatro módulos y cargadas con datos de prueba:

| Módulo | Tablas | Datos de prueba |
| --- | --- | --- |
| Clientes y mascotas | `clients`, `species`, `breeds`, `pets` | 60 clientes, 85 mascotas |
| Veterinarios y citas | `specialties`, `veterinarians`, `appointments`, `services`, `appointment_services` | 10 veterinarios, 180 citas |
| Vacunación | `vaccines`, `vaccinations` | 8 vacunas, 121 aplicaciones |
| Tienda | `categories`, `suppliers`, `products`, `sales`, `sale_items` | 42 productos, 110 ventas |

Las tablas incluyen llaves primarias y foráneas, restricciones `NOT NULL`, `UNIQUE`, `CHECK` y valores por defecto. Los datos de prueba incluyen casos pensados para practicar `LEFT JOIN`: clientes sin mascotas, mascotas sin citas, veterinarios sin citas y productos sin ventas.

### Relaciones principales

- Un cliente tiene muchas mascotas; cada mascota pertenece a una raza y cada raza a una especie.
- Una cita relaciona una mascota con un veterinario; los servicios de cada cita se registran en `appointment_services`.
- Cada veterinario pertenece a una especialidad.
- Una vacunación relaciona una mascota, una vacuna y el veterinario que la aplicó.
- Una venta pertenece a un cliente y sus productos se registran en `sale_items`.

### Scripts incluidos (`database/`)

| Script | Función |
| --- | --- |
| `00_database_roles.sql` | Crea la base `vetcare` y los usuarios `vetcare_admin` y `vetcare_app` |
| `01_schema.sql` | Crea el esquema y las 16 tablas |
| `02_seed.sql` | Inserta los datos de prueba |
| `03_permissions.sql` | Asigna los permisos del usuario de la aplicación |

### Usuarios de la base

| Usuario | Permisos | Quién lo usa |
| --- | --- | --- |
| `vetcare_admin` | Dueño de la base, del esquema y de las tablas | Administración y scripts 01 a 03. Nunca la aplicación |
| `vetcare_app` | `SELECT`, `INSERT`, `UPDATE`, `DELETE`. Sin crear, alterar, borrar ni `TRUNCATE` | El backend, mediante `DATABASE_URL` |

---

## 6. Seguridad y decisiones de diseño

- **Sin ORM y sin concatenación de texto.** Cada consulta se escribe a mano y recibe sus valores por parámetros (`$1`, `$2`, …). El valor viaja separado del SQL, por lo que la base de datos nunca lo interpreta como código, lo que previene la inyección SQL.
- **Principio de mínimo privilegio.** La aplicación se conecta con `vetcare_app`; ante una eventual inyección, no podría eliminar tablas.
- **Credenciales fuera del repositorio.** La cadena de conexión se guarda en `backend/.env.local`, excluido mediante `.gitignore` (`.env`, `.env.*`). En el repositorio solo existe `.env.example`, sin datos reales.
- **Arquitectura por capas.** La separación entre rutas, controladores, modelos y consultas facilita el mantenimiento y permite identificar qué consulta ejecuta cada pantalla.
- **Manejo de errores de la base.** Los errores de restricciones (`UNIQUE`, `CHECK`, llave foránea) se traducen a mensajes comprensibles para el usuario, sin exponer detalles internos.
- **CORS configurable.** Por defecto se permiten todos los orígenes; en producción se restringe con la variable `CORS_ORIGIN`.

---

## 7. Instalación y ejecución

**Requisitos:** Node.js 20 o superior, una cuenta en [Neon](https://neon.tech) y, opcionalmente, Python 3 para servir el frontend de forma local.

### 7.1 Preparar la base de datos en Neon

1. Crear un proyecto en Neon.
2. En el **SQL Editor**, conectado a la base `neondb`, reemplazar las contraseñas de ejemplo en `database/00_database_roles.sql` por contraseñas propias y ejecutar el script.
   Este script elimina y vuelve a crear la base `vetcare` y los usuarios si ya existían.
3. Cambiar a la base `vetcare` y ejecutar, en este orden: `01_schema.sql`, `02_seed.sql` y `03_permissions.sql`.
4. Verificar la conexión con el usuario `vetcare_app`:

   ```sql
   SELECT COUNT(*) FROM pets;   -- debe devolver 85
   ```

Si algo falla, volver a ejecutar los cuatro scripts deja la base en su estado inicial.

### 7.2 Configurar el backend

Desde la raíz del proyecto (PowerShell):

```powershell
cd backend
npm install
Copy-Item .env.example .env.local
```

Editar `backend/.env.local` con la cadena de conexión de Neon (botón **Connect**, base `vetcare`, usuario `vetcare_app`):

```env
DATABASE_URL=postgresql://vetcare_app:CONTRASEÑA@HOST/vetcare?sslmode=require
PORT=3000
```

| Variable | Descripción | Obligatoria |
| --- | --- | --- |
| `DATABASE_URL` | Cadena de conexión a Neon con el usuario `vetcare_app` | Sí |
| `PORT` | Puerto del servidor (por defecto `3000`) | No |
| `CORS_ORIGIN` | Origen autorizado del frontend (por defecto, todos) | No |
| `DB_SSL` | Fuerza el uso de SSL (`true` / `false`); por defecto se detecta solo | No |

El backend busca primero `.env.local` y después `.env`. Ninguno de los dos debe subirse a GitHub.

### 7.3 Iniciar el servidor

Los comandos de `npm` se ejecutan **dentro de la carpeta `backend`**:

```powershell
npm run dev      # reinicia automáticamente al guardar cambios
npm start        # inicio normal
```

Si la conexión es correcta, la consola muestra `API VetCare escuchando en el puerto 3000`. Para verificarlo:

| Dirección | Resultado esperado |
| --- | --- |
| `http://localhost:3000/api/health` | Base `vetcare` y usuario `vetcare_app` |
| `http://localhost:3000/api/veterinarios` | Listado de 10 veterinarios con su especialidad |

### 7.4 Iniciar el frontend

En otra terminal, desde la raíz del proyecto:

```powershell
py -m http.server 5500 --bind 127.0.0.1 --directory frontend
```

Abrir `http://127.0.0.1:5500`. El archivo `frontend/config.js` apunta a `http://localhost:3000` cuando la página se sirve desde `localhost` o `127.0.0.1`, y a la URL de Render cuando está desplegada.

---

## 8. Estructura del repositorio

```
Vetcare-main/
├── backend/
│   ├── server.js                         Arranque de Express, CORS y montaje de rutas
│   ├── db.js                             Pool de conexión a PostgreSQL y función query()
│   ├── package.json                      Dependencias y scripts (start, dev)
│   ├── .env.example                      Plantilla de variables de entorno
│   ├── routes/
│   │   ├── index.js                      Agrupa las rutas de reportes
│   │   ├── veterinarians.routes.js       CRUD de veterinarios
│   │   ├── veterinarians.reportes.routes.js
│   │   └── mascotas.reportes.routes.js
│   ├── controllers/                      Validación de datos y respuesta HTTP
│   │   ├── veterinarians.controller.js
│   │   ├── veterinarians.reportes.controller.js
│   │   └── mascotas.reportes.controller.js
│   ├── models/                           Acceso a datos de los reportes
│   │   ├── veterinarians.reportes.model.js
│   │   └── mascotas.reportes.model.js
│   ├── queries/                          Consultas SQL escritas a mano
│   │   ├── veterinarians.queries.js
│   │   ├── veterinarians.reportes.queries.js
│   │   └── mascotas.reportes.queries.js
│   └── utils/
│       └── manejarRespuesta.js           Respuesta genérica de listados y errores
├── database/
│   ├── 00_database_roles.sql             Base y usuarios
│   ├── 01_schema.sql                     Esquema y 16 tablas
│   ├── 02_seed.sql                       Datos de prueba
│   └── 03_permissions.sql                Permisos de vetcare_app
├── frontend/
│   ├── index.html                        Pantallas de la aplicación
│   ├── app.js                            Llamadas a la API con fetch()
│   ├── config.js                         URL del backend (local o Render)
│   └── styles.css                        Estilos
├── sql/
│   ├── crud.sql                          Las 5 consultas del CRUD
│   └── reportes.sql                      Las consultas de reportes, comentadas
├── neon.ts                               Configuración de Neon
├── package.json                          Dependencias de Neon (raíz)
├── .gitignore                            Excluye node_modules y archivos .env
└── README.md
```

---

## 9. Referencia de la API

Las respuestas de listado tienen la forma `{ "ok": true, "total": n, "data": [...] }`. Los errores devuelven `{ "ok": false, "error": "mensaje" }` con el código HTTP correspondiente.

### Diagnóstico

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/` | Confirma que la API está activa; no consulta la base |
| `GET` | `/api/health` | Devuelve la base, el usuario y la hora del servidor PostgreSQL |
| `GET` | `/api/tablas` | Lista las tablas disponibles |
| `GET` | `/api/mascotas` | Consulta básica de 10 mascotas (`id`, `name`) |

### Veterinarios

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/veterinarios` | Lista veterinarios con su especialidad (`JOIN`) |
| `GET` | `/api/veterinarios/especialidades` | Lista de especialidades para el formulario |
| `POST` | `/api/veterinarios` | Crea un veterinario |
| `PUT` | `/api/veterinarios/:id` | Actualiza un veterinario |
| `DELETE` | `/api/veterinarios/:id` | Elimina un veterinario |

### Reportes

| Prefijo | Rutas |
| --- | --- |
| `/api/reportes/veterinarios` | `/veterinarios-por-especialidad`, `/veterinarios-sin-citas`, `/citas-por-veterinario`, `/veterinarios-mas-de-cinco-citas` |
| `/api/reportes/mascotas` | `/mascotas-por-cliente`, `/sin-citas`, `/por-especie`, `/clientes-varias-mascotas` |

---

## 10. Módulo de Veterinarios

**Tabla asignada:** `veterinarians`. El listado muestra el nombre de la especialidad mediante un `INNER JOIN` con `specialties`.

### 10.1 CRUD

| Operación | Método y ruta | Consulta SQL |
| --- | --- | --- |
| Listar | `GET /api/veterinarios` | `SELECT … INNER JOIN specialties … ORDER BY` |
| Especialidades | `GET /api/veterinarios/especialidades` | `SELECT id, name FROM vetcare.specialties` |
| Crear | `POST /api/veterinarios` | `INSERT … VALUES ($1, …, $9) RETURNING id` |
| Editar | `PUT /api/veterinarios/:id` | `UPDATE … WHERE id = $10 RETURNING id` |
| Eliminar | `DELETE /api/veterinarios/:id` | `DELETE … WHERE id = $1 RETURNING id` |

Cuerpo JSON para crear o editar: `specialty_id`, `document_number`, `professional_card`, `first_name`, `last_name`, `phone`, `email`, `hire_date` (`AAAA-MM-DD`) e `is_active` (opcional; por defecto activo).

### 10.2 Validaciones

- Todos los campos de texto son obligatorios y respetan el largo máximo de la columna.
- El correo debe tener un formato válido.
- La fecha de contratación debe tener el formato `AAAA-MM-DD` y ser una fecha real.
- La especialidad debe ser un identificador entero válido.
- El identificador de la ruta debe ser un entero positivo.

### 10.3 Errores controlados

| Situación | Origen | Código | Mensaje al usuario |
| --- | --- | --- | --- |
| Documento, tarjeta profesional o correo repetidos | `UNIQUE` (23505) | 409 | Ya están registrados |
| Especialidad inexistente | Llave foránea (23503) | 409 | La especialidad seleccionada no existe |
| Eliminar un veterinario con citas o vacunaciones | Llave foránea (23503) | 409 | No se puede eliminar porque tiene citas o vacunaciones asociadas |
| Datos que incumplen una restricción | `NOT NULL` / `CHECK` | 400 | Los datos enviados no son válidos |
| Veterinario inexistente | Sin filas afectadas | 404 | Veterinario no encontrado |

### 10.4 Reportes

| Pregunta del negocio | Ruta | Técnica SQL |
| --- | --- | --- |
| ¿Qué veterinarios trabajan en la clínica y cuál es su especialidad? | `/veterinarios-por-especialidad` | `INNER JOIN` |
| ¿Qué veterinarios no tienen citas asignadas? | `/veterinarios-sin-citas` | `LEFT JOIN` con `IS NULL` |
| ¿Cuántas citas ha atendido cada veterinario? | `/citas-por-veterinario` | `COUNT` + `GROUP BY` |
| ¿Qué veterinarios han atendido más de cinco citas? | `/veterinarios-mas-de-cinco-citas` | `GROUP BY` + `HAVING` |

---

## 11. Módulo de Mascotas

**Tabla asignada:** `pets`. El listado debe mostrar el dueño, la raza y la especie.

**Disponible actualmente:** consulta básica `GET /api/mascotas` (diagnóstico) y los cuatro reportes. El listado con `JOIN` está en `GET /api/reportes/mascotas/mascotas-por-cliente`.

_Sección a completar por el integrante responsable: rutas del CRUD, validaciones y manejo de errores._

### Reportes

| Pregunta del negocio | Ruta | Técnica SQL |
| --- | --- | --- |
| ¿Qué mascotas tiene cada cliente, con su raza y especie? | `/mascotas-por-cliente` | `INNER JOIN` de 4 tablas |
| ¿Qué mascotas nunca han tenido una cita? | `/sin-citas` | `LEFT JOIN` con `IS NULL` |
| ¿Cuántas mascotas hay por especie y cuál es su peso promedio? | `/por-especie` | `COUNT`, `AVG`, `MIN`, `MAX` + `GROUP BY` |
| ¿Qué clientes tienen más de una mascota? | `/clientes-varias-mascotas` | `GROUP BY` + `HAVING` |

Todas las consultas de reportes se encuentran en `sql/reportes.sql`, con la pregunta que responden escrita como comentario.

---

## 12. Frontend

Interfaz web estática (sin framework) que consume la API con `fetch()`. Está a cargo de los dos integrantes de frontend: uno trabaja las pantallas de Veterinarios y el otro las de Mascotas, cada uno con su listado, formulario y página de reportes. Incluye un menú lateral con cinco secciones:

| Sección | Contenido |
| --- | --- |
| Diagnóstico y conexión | Botón «Probar todo»: comprueba el backend, la base de datos, las tablas y el endpoint básico de mascotas |
| Mascotas y clientes | Tabla de mascotas y formulario de registro |
| Veterinarios y citas | Tabla de veterinarios y formulario para agendar citas |
| Vacunación | Formulario para registrar aplicaciones de vacunas |
| Tienda y ventas | Formulario para registrar ventas |

La URL del backend se define en `frontend/config.js` y cambia automáticamente entre entorno local y producción. La primera petición a Render puede tardar hasta 70 segundos, por lo que el frontend espera ese margen antes de mostrar un error de conexión.

---

## 13. Despliegue

| Componente | Plataforma | Configuración |
| --- | --- | --- |
| Base de datos | Neon | Base `vetcare`, esquema `vetcare`, usuario `vetcare_app` |
| Backend | Render | Directorio raíz `backend`, comando de inicio `npm start`, variable `DATABASE_URL` definida en el panel de Render |
| Frontend | Vercel | Carpeta `frontend`; la URL del backend se define en `frontend/config.js` |

En producción se recomienda definir `CORS_ORIGIN` con la URL del frontend para restringir los orígenes que pueden consumir la API.

---

## 14. Estado de avance

| Requisito | Estado |
| --- | --- |
| Base de datos en Neon (16 tablas con datos) | Completado |
| Servidor Express conectado a Neon | Completado |
| Listado de veterinarios con `JOIN` | Completado |
| CRUD de veterinarios (crear, editar, eliminar, especialidades) | Implementado |
| 4 reportes de veterinarios | Completado |
| 4 reportes de mascotas | Completado |
| Búsqueda, `GET` por id y desactivación de veterinarios | Pendiente |
| CRUD de mascotas | Pendiente |
| Página de reportes en el frontend | Pendiente |
| Carpeta `sql/` (`crud.sql` y `reportes.sql`) | Pendiente |
| Despliegue (Neon, Render y Vercel) | Configurado; verificar con la base real |

---

## 15. Solución de problemas

| Problema | Causa y solución |
| --- | --- |
| `Missing script: "dev"` | El comando se ejecutó en la raíz. Entrar primero a la carpeta `backend` |
| `Falta la variable DATABASE_URL` | No existe `backend/.env.local` (o quedó como `.env.local.txt`), o no tiene la variable. Crearlo a partir de `.env.example` |
| Error de conexión o de autenticación | Verificar que la cadena use el usuario `vetcare_app`, la base `vetcare` y la contraseña correcta; si Neon agrega `channel_binding=require`, probar sin ese parámetro |
| El frontend no carga datos | Verificar que el backend esté encendido y que la URL de `frontend/config.js` sea correcta |
| Error de CORS en producción | Definir `CORS_ORIGIN` con la URL exacta del frontend en Vercel |
| La primera petición a Render tarda | Es el arranque en frío del plan gratuito; esperar hasta un minuto |

---

## 16. Capturas de pantalla

| Pantalla | Captura |
| --- | --- |
![Proyecto en neon creado](image.png)
![Tablas desplegadas](image-1.png)
![Repositorio creado](image-2.png)
![Se configura Express, se registran las rutas y se inicia el servidor](image-3.png)
![Configuración de la ruta GET para consultar el listado de veterinarios](image-4.png)
