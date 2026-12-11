# VetCare

Sistema web de gestión para una clínica veterinaria, desarrollado como proyecto final de la asignatura **Bases de Datos**. Integra una base de datos relacional en la nube (PostgreSQL en Neon), una API REST con Node.js y Express, y una interfaz web estática en HTML, CSS y JavaScript. Todo el SQL está escrito a mano y parametrizado, sin ORM.

| Recurso | Enlace |
| --- | --- |
| Frontend (Vercel) | https://vetcare-frontend-eosin.vercel.app/ |
| Backend (Render) | API REST desplegada en Render |
| Repositorio | https://github.com/alexander1707-g/Vetcare |

---

## Tabla de contenido

1. [Contexto y objetivo](#1-contexto-y-objetivo)
2. [Integrantes y distribución del trabajo](#2-integrantes-y-distribución-del-trabajo)
3. [Tecnologías](#3-tecnologías)
4. [Arquitectura](#4-arquitectura)
5. [Base de datos](#5-base-de-datos)
6. [Seguridad y decisiones de diseño](#6-seguridad-y-decisiones-de-diseño)
7. [Cómo ejecutar el proyecto](#7-cómo-ejecutar-el-proyecto)
8. [Estructura del repositorio](#8-estructura-del-repositorio)
9. [Referencia de la API](#9-referencia-de-la-api)
10. [Módulo de Mascotas](#10-módulo-de-mascotas)
11. [Módulo de Veterinarios](#11-módulo-de-veterinarios)
12. [Frontend](#12-frontend)
13. [Pruebas](#13-pruebas)
14. [Funcionalidades del sistema](#14-funcionalidades-del-sistema)
15. [Capturas de pantalla](#15-capturas-de-pantalla)

---

## 1. Contexto y objetivo

La clínica VetCare lleva su información en cuadernos y hojas de cálculo. Esto genera tres problemas:

- **Datos duplicados:** un mismo cliente puede aparecer varias veces con información distinta.
- **Información difícil de consultar:** encontrar el historial de una mascota o sus vacunas exige varias búsquedas.
- **Ausencia de indicadores:** no hay forma de saber, por ejemplo, cuántas citas atiende cada veterinario.

**Objetivo:** centralizar la información en una base de datos relacional, exponerla mediante una API REST y permitir consultarla y gestionarla desde una interfaz web, escribiendo las consultas directamente en SQL.

**Alcance:** el esquema tiene 16 tablas de negocio, más la tabla `users` de la migración de autenticación (17 en total). La aplicación implementa el CRUD de **mascotas** y de **veterinarios**, la consulta de citas en modo lectura, ocho reportes y la autenticación. Los módulos de vacunación y tienda forman parte del modelo de datos y de los datos de prueba.

---

## 2. Integrantes y distribución del trabajo

| Integrante | Rol | Responsabilidad |
| --- | --- | --- |
| Heidy Lizeth Conde Jaimes | Backend | CRUD de `veterinarians` y cuatro reportes de veterinarios |
| Gender Alexander Camacho Garcia | Backend | CRUD de `pets` y cuatro reportes de mascotas |
| Geydi Charith Portilla Mantilla | Frontend | Interfaz web e integración con la API |
| Julieth Daniela Gutierrez Tarazona | Frontend | Interfaz web e integración con la API |

El trabajo compartido incluye la configuración de la base en Neon, el servidor Express, la conexión con PostgreSQL, el despliegue y la documentación.

---

## 3. Tecnologías

| Tecnología | Uso |
| --- | --- |
| PostgreSQL en Neon | Base de datos relacional en la nube |
| Node.js 20 o superior | Entorno de ejecución del backend |
| Express | Servidor HTTP y API REST |
| `pg` | Conexión y consultas a PostgreSQL |
| `bcryptjs` y `jsonwebtoken` | Contraseñas con bcrypt y sesiones con JWT |
| `dotenv` y `cors` | Variables de entorno y orígenes autorizados |
| HTML, CSS y JavaScript | Interfaz web sin frameworks |
| Git, GitHub, Vercel y Render | Control de versiones y despliegue |

---

## 4. Arquitectura

El sistema tiene tres capas. El frontend se comunica con el backend por HTTP y JSON, y solo el backend habla con PostgreSQL.

```text
┌──────────────────┐   HTTP + JSON    ┌────────────────────────┐   SQL (SSL)    ┌──────────────────┐
│     Frontend     │ ───────────────► │   API REST (Express)   │ ─────────────► │  PostgreSQL      │
│ HTML / CSS / JS  │ ◄─────────────── │ routes → controllers   │ ◄───────────── │  en Neon         │
│                  │                  │ → models → queries     │                │ esquema vetcare  │
└──────────────────┘                  └────────────────────────┘                └──────────────────┘
```

### Flujo de una petición

1. El frontend llama a `pedirALaApi()` (`api.js`), que envía el token en la cabecera `Authorization`.
2. `server.js` verifica el JWT y el rol, y la ruta dirige la petición al controlador.
3. El controlador valida los datos y llama al modelo.
4. El modelo ejecuta la consulta, guardada en la carpeta `queries/`, mediante la función `query()` de `db.js` (un `Pool` de conexiones).
5. La API responde un JSON con `ok`, `total` y `data`, o un error con su código HTTP.

---

## 5. Base de datos

La base se llama `vetcare` y usa el esquema `vetcare`. Tablas y columnas están en inglés; los datos de prueba, en español.

| Módulo | Tablas | Datos de prueba |
| --- | --- | --- |
| Clientes y mascotas | `clients`, `species`, `breeds`, `pets` | 60 clientes, 85 mascotas |
| Veterinarios y citas | `specialties`, `veterinarians`, `appointments`, `services`, `appointment_services` | 10 veterinarios, 180 citas |
| Vacunación | `vaccines`, `vaccinations` | 8 vacunas, 121 aplicaciones |
| Tienda | `categories`, `suppliers`, `products`, `sales`, `sale_items` | 42 productos, 110 ventas |
| Autenticación | `users` (migración `04_auth.sql`) | Sin datos de prueba |

Las tablas usan llaves primarias y foráneas, y restricciones `NOT NULL`, `UNIQUE`, `CHECK` y valores por defecto. Los datos incluyen casos pensados para practicar `LEFT JOIN`: clientes sin mascotas, mascotas sin citas y productos sin ventas.

### Relaciones principales

- Un cliente tiene varias mascotas; cada mascota pertenece a una raza y cada raza a una especie.
- Una cita relaciona una mascota con un veterinario; cada veterinario tiene una especialidad.
- Los servicios de una cita se registran en `appointment_services`.
- Una vacunación relaciona una mascota, una vacuna y el veterinario que la aplicó.
- Una venta pertenece a un cliente y sus productos están en `sale_items`.

### Scripts de `database/`

| Script | Función |
| --- | --- |
| `00_database_roles.sql` | Crea los usuarios `vetcare_admin` y `vetcare_app` y la base de datos |
| `01_schema.sql` | Crea el esquema y las 16 tablas |
| `02_seed.sql` | Inserta los datos de prueba |
| `03_permissions.sql` | Asigna los permisos del usuario de la aplicación |
| `04_auth.sql` | Crea `users`, el control de sesión (`token_version`) y sus permisos |

### Usuarios de la base de datos

| Usuario | Permisos | Uso |
| --- | --- | --- |
| `vetcare_admin` | Dueño de la base, el esquema y las tablas | Administración de la base. Nunca lo usa la aplicación |
| `vetcare_app` | `SELECT`, `INSERT`, `UPDATE` y `DELETE`; no puede crear, alterar ni borrar tablas, ni hacer `TRUNCATE`. En `users` no puede modificar la columna `role` | Conexión del backend |

---

## 6. Seguridad y decisiones de diseño

- **Consultas parametrizadas:** todos los valores del usuario viajan como parámetros (`$1`, `$2`…) y nunca se concatenan en el SQL.
- **Mínimo privilegio:** el backend se conecta como `vetcare_app`, que no puede alterar la estructura de la base.
- **Credenciales fuera del código:** la cadena de conexión y el secreto JWT viven en variables de entorno (`.env.local`), excluidas de Git. Solo `config.js` las lee.
- **Autenticación:** las contraseñas se guardan con bcrypt. El servidor valida en cada petición la firma del JWT, que la cuenta esté activa, el rol y que `token_version` coincida con el de la base. Por eso cerrar sesión, cambiar la contraseña o desactivar la cuenta invalida los tokens anteriores.
- **Control por roles:** toda la API de negocio exige el rol `admin`, y solo un administrador puede crear otros administradores.
- **Manejo de errores:** `erroresBD.js` traduce los errores de PostgreSQL (duplicados, llaves foráneas, restricciones `CHECK`) a mensajes claros y códigos 400, 409 o 500, sin exponer detalles internos.
- **Arquitectura por capas:** rutas, controladores, modelos y consultas están separados.
- **CORS configurable:** `CORS_ORIGIN` limita los orígenes que pueden consumir la API.
- **Frontend:** la URL de la API se inyecta en el build y el navegador no contiene secretos del servidor. Los textos de la base se escapan antes de mostrarse.

---

## 7. Cómo ejecutar el proyecto

**Requisitos:** Node.js 20 o superior y una base PostgreSQL (Neon).

**1. Base de datos.** En Neon, ejecute en orden los scripts de la carpeta `database/`: `00_database_roles.sql`, `01_schema.sql`, `02_seed.sql`, `03_permissions.sql` y `04_auth.sql`. Antes del `00`, defina contraseñas propias para los usuarios `vetcare_admin` y `vetcare_app`.

**2. Backend.**

```powershell
cd backend
npm install
Copy-Item .env.example .env.local
```

Complete `backend/.env.local` con `DATABASE_URL` (usuario `vetcare_app`), `JWT_SECRET`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`. Luego inicie el servidor:

```powershell
npm run dev
```

El servidor queda en el puerto 3000 y crea la cuenta del administrador inicial al arrancar.

**3. Frontend.**

```powershell
cd frontend
Copy-Item .env.example .env.local
npm run dev
```

En `frontend/.env.local`, `API_URL` apunta al backend (`http://localhost:3000`). Abra `http://localhost:5500` e inicie sesión con la cuenta del administrador.

**4. Pruebas.** Desde `backend`, `npm test` ejecuta las pruebas automáticas.

---

## 8. Estructura del repositorio

```text
Vetcare-main/
├── backend/
│   ├── server.js            # arranque, CORS, autenticación y rutas
│   ├── db.js                # Pool de conexiones y función query()
│   ├── config.js            # único archivo que lee las variables de entorno
│   ├── middleware/          # auth.middleware.js, roles.middleware.js
│   ├── routes/              # auth, mascotas, razas, veterinarios y reportes
│   ├── controllers/         # validan y responden
│   ├── models/              # ejecutan las consultas
│   ├── queries/             # SQL parametrizado
│   ├── validators/          # contrasena.validator.js, mascotas.validator.js
│   ├── utils/               # erroresBD.js, manejarRespuesta.js, validarVeterinario.js
│   └── test/                # pruebas con node --test
├── database/                # scripts 00 a 04
├── frontend/
│   ├── index.html           # panel (mascotas, veterinarios y reportes)
│   ├── login.html
│   ├── styles.css
│   ├── scripts/generar-env.js
│   └── js/                  # api, config, sesion, login, proteger-app, main,
│                            # mascotas, veterinarios, formulario-veterinarios,
│                            # especialidades, reportes, estadisticas, graficos,
│                            # calendario, tema, utilidades, diagnostico
├── sql/
│   ├── crud.sql             # consultas del CRUD
│   └── reportes.sql         # consultas de los reportes, con su pregunta
└── README.md
```

---

## 9. Referencia de la API

Los listados responden con `{ "ok": true, "total": 0, "data": [] }` y los errores con `{ "ok": false, "error": "Mensaje" }`.

### Diagnóstico y utilidades

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/` | Comprueba que la API está activa |
| `GET` | `/api/health` | Comprueba la conexión con la base |
| `GET` | `/api/tablas` | Lista las tablas existentes (solo `admin`) |
| `GET` | `/api/razas` | Lista todas las razas con su especie (solo `admin`) |

### Autenticación

Registro y login son públicos. El resto requiere `Authorization: Bearer <token>`.

| Método | Ruta | Acceso y descripción |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Público; crea una cuenta `user` |
| `POST` | `/api/auth/login` | Público; devuelve el JWT |
| `GET` | `/api/auth/me` | Autenticado; devuelve la cuenta del token |
| `PATCH` | `/api/auth/account` | Autenticado; cambia nombre, correo o contraseña, nunca el rol |
| `POST` | `/api/auth/logout` | Autenticado; invalida los tokens vigentes |
| `GET` | `/api/auth/admin/users` | Solo `admin`; lista cuentas |
| `POST` | `/api/auth/admin/users` | Solo `admin`; crea una cuenta `admin` |
| `PATCH` | `/api/auth/admin/users/:id/active` | Solo `admin`; activa o desactiva una cuenta |

El correo de cada cuenta es único y las contraseñas tienen entre 8 y 20 caracteres.

### Mascotas (solo `admin`)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/mascotas` | Lista las mascotas con dueño, raza y especie |
| `GET` | `/api/mascotas/:id` | Consulta una mascota |
| `POST` | `/api/mascotas` | Crea una mascota |
| `PUT` | `/api/mascotas/:id` | Edita una mascota |
| `DELETE` | `/api/mascotas/:id` | Elimina una mascota; responde 409 si tiene citas o vacunaciones |

### Veterinarios (solo `admin`)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/veterinarios` | Lista con búsqueda, filtros y paginación |
| `GET` | `/api/veterinarios/resumen` | Totales para las estadísticas |
| `GET` | `/api/veterinarios/especialidades` | Lista las especialidades |
| `GET` | `/api/veterinarios/:id` | Consulta un veterinario |
| `POST` | `/api/veterinarios` | Registra un veterinario |
| `PUT` | `/api/veterinarios/:id` | Edita un veterinario |
| `DELETE` | `/api/veterinarios/:id` | Desactiva (no borra) |
| `PATCH` | `/api/veterinarios/:id/activar` | Reactiva |

Parámetros del listado: `q` (texto), `campo` (`veterinario` o `cliente`), `estado` (`activos` o `inactivos`), `limite`, `pagina` y un rango de fechas de citas.

### Reportes (solo `admin`)

| Prefijo | Rutas |
| --- | --- |
| `/api/reportes/mascotas` | `/mascotas-por-cliente`, `/sin-citas`, `/por-especie`, `/clientes-varias-mascotas` |
| `/api/reportes/veterinarios` | `/citas-recientes`, `/veterinarios-sin-citas`, `/citas-por-veterinario`, `/veterinarios-con-20-o-mas-citas-completadas` |

---

## 10. Módulo de Mascotas

**Tabla asignada:** `pets`. Permite listar, consultar, crear, editar y eliminar mascotas, siempre unidas a su dueño, raza y especie.

### 10.1 CRUD

| Operación | Ruta | SQL |
| --- | --- | --- |
| Listar | `GET /api/mascotas` | `SELECT` con `INNER JOIN` a `clients`, `breeds` y `species` |
| Consultar | `GET /api/mascotas/:id` | Igual, con `WHERE p.id = $1` |
| Crear | `POST /api/mascotas` | `INSERT … VALUES ($1, …)` |
| Editar | `PUT /api/mascotas/:id` | `UPDATE … WHERE id = $n` |
| Eliminar | `DELETE /api/mascotas/:id` | `DELETE … WHERE id = $1` |

La raza se indica por `breed_id` (el formulario la elige de una lista desplegable) o por los textos `species` y `breed`; en ese caso, si no existen, se crean. Si llegan los dos, manda `breed_id`.

### 10.2 Validaciones

- `name`: obligatorio, máximo 60 caracteres.
- `client_id`: entero positivo de un cliente existente.
- `breed_id` o `species` y `breed`: la raza debe existir o crearse a partir de los textos.
- `sex`: `Macho` o `Hembra`.
- `birth_date`: opcional; fecha real `AAAA-MM-DD`, desde 1900 y no futura.
- `weight_kg`: opcional; número entre 0.01 y 999.99.
- `color`: opcional, máximo 40 caracteres.

### 10.3 Manejo de errores

| Situación | Código | Descripción |
| --- | --- | --- |
| Datos inválidos o restricción `CHECK` | 400 | Se devuelve la lista de errores |
| Mascota inexistente | 404 | No se encontró el registro |
| Eliminar una mascota con citas o vacunaciones | 409 | La base impide borrar (llave foránea, código 23503) y la API responde con un mensaje claro |
| Error interno | 500 | Mensaje genérico, sin detalles de la base |

### 10.4 Reportes

| Pregunta del negocio | Ruta | Técnica SQL |
| --- | --- | --- |
| ¿Qué mascotas tiene cada cliente, con su raza y especie? | `/mascotas-por-cliente` | `INNER JOIN` de varias tablas |
| ¿Qué mascotas nunca han tenido una cita? | `/sin-citas` | `LEFT JOIN` y `IS NULL` |
| ¿Cuántas mascotas hay por especie y cuál es su peso promedio? | `/por-especie` | `COUNT`, `AVG`, `MIN`, `MAX` y `GROUP BY` |
| ¿Qué clientes tienen más de una mascota? | `/clientes-varias-mascotas` | `GROUP BY` y `HAVING` |

---

## 11. Módulo de Veterinarios

**Tabla asignada:** `veterinarians`. Permite consultar, registrar, editar, desactivar y reactivar veterinarios. Las citas se consultan en modo lectura.

### 11.1 CRUD

| Operación | Ruta | Comportamiento |
| --- | --- | --- |
| Listar | `GET /api/veterinarios` | Con especialidad, búsqueda, filtros y paginación (`LIMIT` y `OFFSET` parametrizados) |
| Consultar | `GET /api/veterinarios/:id` | Un registro por identificador |
| Crear | `POST /api/veterinarios` | Registra un nuevo veterinario |
| Editar | `PUT /api/veterinarios/:id` | Actualiza los datos |
| Desactivar | `DELETE /api/veterinarios/:id` | Desactivación lógica: el registro permanece con `is_active = false` |
| Reactivar | `PATCH /api/veterinarios/:id/activar` | Vuelve a activarlo |

Campos para crear o editar: `specialty_id`, `document_number`, `professional_card`, `first_name`, `last_name`, `phone`, `email`, `hire_date` (`AAAA-MM-DD`) e `is_active` (opcional; por defecto activo al crear y sin cambios al editar).

### 11.2 Validaciones

- El cuerpo de la petición es válido y los campos obligatorios respetan su longitud máxima.
- El correo tiene formato válido y el teléfono, al menos siete dígitos.
- La fecha de contratación es una fecha real.
- `specialty_id` y el identificador de la ruta son enteros positivos.
- `is_active` es booleano.

### 11.3 Manejo de errores

| Situación | Código | Descripción |
| --- | --- | --- |
| Datos inválidos | 400 | No cumplen las validaciones |
| Documento, tarjeta profesional o correo duplicados | 409 | Violación de `UNIQUE` |
| Especialidad inexistente o registros relacionados | 409 | Violación de llave foránea |
| Veterinario inexistente | 404 | No se encontró el registro |
| Error interno | 500 | Mensaje genérico |

### 11.4 Reportes

| Pregunta del negocio | Ruta | Técnica SQL |
| --- | --- | --- |
| ¿Cuáles son las 50 citas más recientes y qué veterinario, especialidad, mascota y dueño tienen? | `/citas-recientes` | `JOIN` de varias tablas y `ORDER BY` |
| ¿Qué veterinarios no tienen citas? | `/veterinarios-sin-citas` | `LEFT JOIN` e `IS NULL` |
| ¿Cuántas citas tiene cada veterinario y cuál fue la más reciente? | `/citas-por-veterinario` | `COUNT`, `MAX` y `GROUP BY` |
| ¿Qué veterinarios tienen al menos 20 citas completadas? | `/veterinarios-con-20-o-mas-citas-completadas` | `GROUP BY` y `HAVING` |

Las consultas de referencia están en `sql/reportes.sql` y las que usa la API, en `backend/queries/`.

---

## 12. Frontend

Interfaz de una sola página con tres vistas: **Mascotas**, **Veterinarios y citas** y **Reportes**. Se comunica con la API mediante `fetch()`.

| Archivo | Función |
| --- | --- |
| `login.js` y `sesion.js` | Inicio de sesión y almacenamiento del token |
| `proteger-app.js` | Valida la sesión con `/api/auth/me` antes de mostrar el panel; solo entra `admin` |
| `api.js` | Todas las llamadas a la API; adjunta el token y, ante un 401, cierra la sesión |
| `config.js` y `env.js` | URL de la API, generada en el build desde `API_URL` |
| `mascotas.js` | Tabla, búsqueda, formulario con listas desplegables, edición y eliminación con confirmación |
| `veterinarios.js`, `formulario-veterinarios.js`, `especialidades.js` | Tabla, filtros, formulario, desactivar y reactivar |
| `calendario.js` | Selector de rango de fechas para las citas |
| `reportes.js` | Los ocho reportes, con su pregunta y su tabla |
| `estadisticas.js` y `graficos.js` | Tarjetas de resumen y gráficos de dona |
| `tema.js` | Modo claro y oscuro |

Los errores de la API se muestran como mensajes claros junto al formulario, nunca como una pantalla rota.

---

## 13. Pruebas

Las pruebas del backend usan el ejecutor de Node (`node --test`) y cubren los validadores de contraseña, mascotas y veterinarios, y el middleware de roles.

---

## 14. Funcionalidades del sistema

| Funcionalidad | Estado |
| --- | --- |
| Esquema de 16 tablas y datos de prueba | Implementado |
| Migración de autenticación (`users`) | Implementada |
| Servidor Express conectado a PostgreSQL | Implementado |
| CRUD de mascotas (backend y frontend) | Implementado |
| CRUD de veterinarios, con desactivación y reactivación | Implementado |
| Búsqueda, filtros y paginación de veterinarios | Implementados |
| Citas en modo lectura | Implementadas |
| Validación de datos y manejo de errores | Implementados |
| Cuatro reportes de mascotas y cuatro de veterinarios | Implementados |
| Autenticación JWT, roles y cierre de sesión | Implementados |
| Gestión de cuentas por el administrador | Implementada en la API |
| Estadísticas, gráficos y modo oscuro | Implementados |
| Pruebas automáticas del backend | Implementadas |
| Modelo de datos completo (vacunación, servicios y tienda) | Implementado en la base de datos |

---

## 15. Capturas de pantalla

### Proyecto VetCare en Neon

![Vista del proyecto VetCare creado en Neon](image.png)

### Tabla de veterinarios con datos de prueba en Neon

![Tabla de veterinarios del esquema vetcare en Neon](image-1.png)

### Repositorio de VetCare en GitHub

![Página del repositorio de VetCare en GitHub](image-2.png)

### Configuración inicial del servidor Express

![Configuración de Express y montaje de rutas del backend](image-3.png)

### Primera ruta GET de veterinarios

![Versión inicial de la ruta GET de veterinarios](image-4.png)

### Commit de alias descriptivos y paginación

![Cambios del commit para agregar alias descriptivos y paginación](image-5.png)

### Integración de la rama frontend en main

![Commit que integra la rama frontend en main](image-6.png)

### Operaciones CRUD de veterinarios

![Commit de implementación de operaciones CRUD para veterinarios](image-7.png)

### Reportes de veterinarios y consultas SQL

![Commit que agrega reportes de veterinarios y consultas SQL](image-8.png)

### Reunión de equipo en Microsoft Teams

![Reunión remota de integrantes del proyecto en Microsoft Teams](image-9.png)

### Actualizaciones del frontend

![Historial de GitHub con actualizaciones del frontend](image-10.png)

### Historial de commits del repositorio

![Historial de cambios de VetCare en GitHub](image-11.png)

### Panel de reportes de VetCare

![Panel con reportes de mascotas y veterinarios](image-12.png)

### Reunión de seguimiento del proyecto

![Integrantes del equipo durante una reunión en Microsoft Teams](image-13.png)

### Cambios del módulo de mascotas

![Historial de GitHub con cambios de CRUD y configuración del módulo de mascotas](image-14.png)

### Reemplazo del diagnóstico por la vista CRUD de mascotas

![Historial de commits sobre el módulo de mascotas](image-15.png)

### Reunión de trabajo

![Integrantes reunidos en Microsoft Teams](image-16.png)

### Actualizaciones de reportes

![Commit que actualiza los reportes y su panel lateral](image-17.png)

### Sesión de trabajo del equipo

![Participantes en una reunión de Microsoft Teams](image-18.png)

### Revisión del backend y la base de datos

![Pantalla compartida con archivos del backend y una consulta SQL de permisos](image-19.png)

### Cambios en el formulario de registro

![Commit para agregar el botón de registro y marcar los campos obligatorios](image-20.png)

### Controles de contraseña en el registro

![Historial de commits sobre mostrar y ocultar la contraseña durante el registro](image-21.png)

### Simplificación del registro de cuentas

![Commit que simplifica el registro de cuentas](image-22.png)

### Cambios recientes del frontend y la API

![Commits relacionados con reportes, mascotas y configuración de la API](image-23.png)

### Cambios recientes de la interfaz

![Historial de GitHub con actualizaciones recientes de la interfaz](image-24.png)

### Ajustes del frontend

![Commits de ajustes de la interfaz](image-25.png)

### Implementación del modo oscuro

![Historial de cambios del modo oscuro y otras actualizaciones](image-26.png)

### Organización del backend

![Historial de la organización de carpetas del backend](image-27.png)
