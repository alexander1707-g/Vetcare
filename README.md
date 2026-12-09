# VetCare

Sistema web de gestión para una clínica veterinaria, desarrollado como proyecto final de la asignatura **Bases de Datos**. Integra una base de datos relacional en la nube (PostgreSQL en Neon), una API REST construida con Node.js y Express, y una interfaz web estática desarrollada con HTML, CSS y JavaScript.

| Recurso | Enlace |
| --- | --- |
| Frontend (Vercel) | https://vetcare-frontend-eosin.vercel.app/ |
| Backend (Render) | https://vetcare-k3uk.onrender.com/ |
| Repositorio | https://github.com/alexander1707-g/Vetcare |

> **Nota:** El backend está desplegado en el plan gratuito de Render. La primera petición después de un periodo de inactividad puede tardar en responder.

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

La clínica VetCare necesita centralizar la información de sus clientes, mascotas, veterinarios, citas, vacunaciones y ventas. El proyecto busca organizar estos datos mediante una base de datos relacional y facilitar su consulta desde una aplicación web.

Entre los problemas que busca atender se encuentran:

- **Datos duplicados:** un mismo cliente puede aparecer varias veces con información diferente.
- **Información difícil de consultar:** encontrar el historial de una mascota o sus vacunaciones puede requerir varias búsquedas.
- **Ausencia de indicadores:** es necesario consultar información como la cantidad de citas atendidas por veterinario y otros datos de interés para la clínica.

**Objetivo:** construir una aplicación que centralice la información en una base de datos relacional, la exponga mediante una API REST y permita consultar y gestionar los datos desde una interfaz web. Las consultas se desarrollan directamente en SQL, sin utilizar un ORM.

**Alcance del equipo:** el proyecto utiliza una base de datos común de 16 tablas. El trabajo se distribuye entre dos integrantes de backend y dos de frontend. Cada integrante de backend desarrolla su módulo y sus respectivos reportes, mientras que el equipo de frontend trabaja en la interfaz y su integración con la API.

---

## 2. Integrantes y distribución del trabajo

| Integrante | Rol | Responsabilidad |
| --- | --- | --- |
| Heidy Lizeth Conde Jaimes | Backend | CRUD de `veterinarians` (Veterinarios) y cuatro reportes de veterinarios |
| Gender Alexander Camacho Garcia | Backend | CRUD de `pets` (Mascotas) y cuatro reportes de mascotas |
| Geydi Charith Portilla Mantilla | Frontend | Desarrollo de la interfaz web e integración con la API |
| Julieth Daniela Gutierrez Tarazona | Frontend | Desarrollo de la interfaz web e integración con la API |

El trabajo compartido incluye la configuración de la base de datos en Neon, el servidor Express, la conexión con PostgreSQL, el despliegue y la documentación del proyecto.

---

## 3. Tecnologías

| Tecnología | Uso en el proyecto |
| --- | --- |
| PostgreSQL | Motor de base de datos relacional |
| Neon | Servicio en la nube para alojar PostgreSQL |
| Node.js (v20 o superior) | Entorno de ejecución del backend |
| Express | Servidor HTTP y definición de la API REST |
| `pg` | Conexión de Node.js con PostgreSQL y ejecución de consultas |
| `dotenv` | Carga de variables de entorno |
| `cors` | Control de los orígenes autorizados para consumir la API |
| HTML, CSS y JavaScript | Desarrollo de la interfaz web |
| Git y GitHub | Control de versiones y alojamiento del repositorio |
| Vercel y Render | Despliegue del frontend y backend |

---

## 4. Arquitectura

El sistema se organiza en tres capas. El frontend se comunica con el backend mediante HTTP y JSON, mientras que el backend realiza las consultas a PostgreSQL. El frontend no se conecta directamente a la base de datos.

```text
┌──────────────────┐   HTTP + JSON    ┌────────────────────────┐   SQL (SSL)    ┌──────────────────┐
│     Frontend     │ ───────────────► │   API REST (Express)   │ ─────────────► │  PostgreSQL      │
│ HTML / CSS / JS  │ ◄─────────────── │ routes → controllers   │ ◄───────────── │  en Neon         │
│                  │                  │ → models → queries     │                │ esquema vetcare  │
└──────────────────┘                  └────────────────────────┘                └──────────────────┘
```

### Flujo de una petición

1. El frontend realiza una solicitud mediante `fetch()`.
2. La ruta identifica el endpoint y dirige la petición al controlador.
3. El controlador valida los datos y llama al modelo correspondiente.
4. El modelo ejecuta la consulta SQL parametrizada mediante `pg`.
5. El backend devuelve una respuesta JSON o un mensaje de error con su código HTTP correspondiente.

---

## 5. Base de datos

La base de datos se llama `vetcare` y utiliza el esquema `vetcare`. Contiene 16 tablas organizadas en cuatro módulos:

| Módulo | Tablas | Datos de prueba |
| --- | --- | --- |
| Clientes y mascotas | `clients`, `species`, `breeds`, `pets` | 60 clientes, 85 mascotas |
| Veterinarios y citas | `specialties`, `veterinarians`, `appointments`, `services`, `appointment_services` | 10 veterinarios, 180 citas |
| Vacunación | `vaccines`, `vaccinations` | 8 vacunas, 121 aplicaciones |
| Tienda | `categories`, `suppliers`, `products`, `sales`, `sale_items` | 42 productos, 110 ventas |

Las tablas utilizan llaves primarias y foráneas, restricciones `NOT NULL`, `UNIQUE` y `CHECK`, además de valores por defecto.

### Relaciones principales

- Un cliente puede tener varias mascotas.
- Cada mascota pertenece a una raza y cada raza a una especie.
- Una cita relaciona una mascota con un veterinario.
- Cada veterinario pertenece a una especialidad.
- Los servicios asociados a una cita se registran en `appointment_services`.
- Una vacunación relaciona una mascota, una vacuna y el veterinario que la aplicó.
- Una venta pertenece a un cliente y sus productos se registran en `sale_items`.

### Scripts incluidos en `database/`

| Script | Función |
| --- | --- |
| `00_database_roles.sql` | Configura la base de datos y los usuarios `vetcare_admin` y `vetcare_app` |
| `01_schema.sql` | Crea el esquema y las 16 tablas |
| `02_seed.sql` | Inserta los datos de prueba |
| `03_permissions.sql` | Asigna los permisos del usuario de aplicación |

**Precaución:** `00_database_roles.sql` y `01_schema.sql` contienen instrucciones que eliminan y vuelven a crear objetos de la base de datos. Deben ejecutarse únicamente en una base nueva o desechable. No deben ejecutarse en una base cuyos datos se quieran conservar.

### Usuarios de la base de datos

| Usuario | Permisos | Uso |
| --- | --- | --- |
| `vetcare_admin` | Administración de la base, esquema y tablas | Configuración y ejecución de scripts |
| `vetcare_app` | Permisos de consulta y modificación de datos | Conexión utilizada por el backend |

---

## 6. Seguridad y decisiones de diseño

- **Consultas parametrizadas:** las consultas SQL utilizan parámetros como `$1`, `$2` y `$3`, evitando concatenar directamente los valores recibidos.
- **Principio de mínimo privilegio:** el backend utiliza el usuario `vetcare_app`, que no necesita permisos para crear o eliminar tablas.
- **Credenciales protegidas:** las cadenas de conexión se almacenan en archivos de entorno que no deben subirse al repositorio.
- **Arquitectura por capas:** las rutas, controladores, modelos y consultas se encuentran separados para facilitar el mantenimiento.
- **Manejo de errores:** los errores de restricciones de PostgreSQL se traducen a mensajes comprensibles sin exponer detalles internos de la base de datos.
- **CORS configurable:** los orígenes autorizados pueden controlarse mediante la variable `CORS_ORIGIN`.

---

## 7. Instalación y ejecución

### Requisitos

- Node.js 20 o superior.
- Una base de datos PostgreSQL configurada en Neon.
- Python 3, opcional, para servir el frontend localmente.

### 7.1 Preparar la base de datos en Neon

1. Crear un proyecto en Neon.
2. Configurar la base de datos y los usuarios utilizando los scripts de la carpeta `database/`.
3. Ejecutar los scripts correspondientes en el orden indicado, teniendo en cuenta la advertencia sobre los scripts destructivos.
4. Verificar que las tablas y los datos de prueba se hayan creado correctamente.

### 7.2 Configurar el backend

Desde la raíz del proyecto, abrir PowerShell y ejecutar:

```powershell
cd backend
npm install
Copy-Item .env.example .env.local
```

Configurar `backend/.env.local` con los datos de conexión:

```env
DATABASE_URL=postgresql://vetcare_app:CONTRASEÑA@HOST/vetcare?sslmode=require
PORT=3000
```

Variables de entorno:

| Variable | Descripción | Obligatoria |
| --- | --- | --- |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL con el usuario `vetcare_app` | Sí |
| `PORT` | Puerto del servidor. Por defecto, `3000` | No |
| `CORS_ORIGIN` | Origen autorizado para consumir la API | No |
| `DB_SSL` | Permite configurar el uso de SSL | No |

El backend carga primero `.env.local` y después `.env`. Estos archivos no deben subirse a GitHub.

### 7.3 Iniciar el servidor

Dentro de la carpeta `backend`:

```powershell
npm run dev
```

Para iniciar el servidor sin el modo de desarrollo:

```powershell
npm start
```

El servidor utiliza el puerto configurado en `PORT`, cuyo valor predeterminado es `3000`.

### 7.4 Iniciar el frontend

En otra terminal, desde la raíz del proyecto:

```powershell
py -m http.server 5500 --bind 127.0.0.1 --directory frontend
```

Abrir en el navegador:

```text
http://127.0.0.1:5500
```

La URL del backend se define con la variable de entorno `API_URL` (en Vercel o en `frontend/.env.local`). El script `frontend/scripts/generar-env.js` la vuelca en `frontend/js/env.js` durante el build y `frontend/js/config.js` la lee.

---

## 8. Estructura del repositorio

```text
Vetcare-main/
├── backend/
│   ├── server.js
│   ├── db.js
│   ├── package.json
│   ├── .env.example
│   ├── routes/
│   │   ├── index.js
│   │   ├── veterinarians.routes.js
│   │   ├── veterinarians.reportes.routes.js
│   │   └── mascotas.reportes.routes.js
│   ├── controllers/
│   │   ├── veterinarians.controller.js
│   │   ├── veterinarians.reportes.controller.js
│   │   └── mascotas.reportes.controller.js
│   ├── models/
│   │   ├── veterinarians.model.js
│   │   ├── veterinarians.reportes.model.js
│   │   └── mascotas.reportes.model.js
│   ├── queries/
│   │   ├── veterinarians.queries.js
│   │   ├── veterinarians.reportes.queries.js
│   │   └── mascotas.reportes.queries.js
│   └── utils/
│       ├── manejarRespuesta.js
│       ├── erroresBD.js
│       └── validarVeterinario.js
├── database/
│   ├── 00_database_roles.sql
│   ├── 01_schema.sql
│   ├── 02_seed.sql
│   └── 03_permissions.sql
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── js/
│       ├── config.js                  # URL base de la API (local / Render)
│       ├── utilidades.js              # DOM, texto seguro, notificaciones, paneles
│       ├── api.js                     # Peticiones fetch reutilizables
│       ├── diagnostico.js             # Vista Diagnóstico y Conexión
│       ├── especialidades.js          # Desplegable de especialidades
│       ├── formulario-veterinarios.js # Formularios crear y editar
│       ├── veterinarios.js            # Listado, búsqueda, paginación y estado
│       ├── reportes.js                # Vista de reportes
│       └── main.js                    # Navegación e inicialización
├── sql/
│   ├── crud.sql
│   └── reportes.sql
├── .gitignore
└── README.md
```

---

## 9. Referencia de la API

Las respuestas de los listados utilizan una estructura general como:

```json
{
  "ok": true,
  "total": 0,
  "data": []
}
```

Los errores utilizan una estructura como:

```json
{
  "ok": false,
  "error": "Mensaje del error"
}
```

### Diagnóstico

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/` | Comprueba que la API está activa |
| `GET` | `/api/health` | Comprueba el estado de la conexión con la base de datos |

### Veterinarios

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/veterinarios` | Consulta el listado de veterinarios y la información relacionada |
| `GET` | `/api/veterinarios/:id` | Consulta un veterinario por su identificador |
| `GET` | `/api/veterinarios/especialidades` | Consulta las especialidades disponibles |
| `POST` | `/api/veterinarios` | Registra un veterinario |
| `PUT` | `/api/veterinarios/:id` | Actualiza la información de un veterinario |
| `DELETE` | `/api/veterinarios/:id` | Desactiva un veterinario |
| `PATCH` | `/api/veterinarios/:id/activar` | Reactiva un veterinario |

El listado acepta parámetros de búsqueda, filtros y paginación:

- `q`: texto de búsqueda.
- `campo`: campo de búsqueda (`veterinario` o `cliente`).
- `estado`: filtro por estado (`activos` o `inactivos`).
- `limite`: cantidad de resultados por página.
- `pagina`: número de página.

**Importante:** el listado actual devuelve filas relacionadas con las citas, por lo que un mismo veterinario puede aparecer en varias filas. También contempla veterinarios que no tienen citas.

### Reportes

| Prefijo | Descripción |
| --- | --- |
| `/api/reportes/veterinarios` | Reportes del módulo de veterinarios |
| `/api/reportes/mascotas` | Reportes del módulo de mascotas |

---

## 10. Módulo de Veterinarios

**Tabla asignada:** `veterinarians`.

Este módulo permite consultar, registrar, actualizar, desactivar y reactivar veterinarios. También incluye consultas para obtener información de especialidades y reportes relacionados con las citas.

### 10.1 CRUD

| Operación | Método y ruta | Comportamiento |
| --- | --- | --- |
| Listar | `GET /api/veterinarios` | Consulta veterinarios con información relacionada, búsqueda, filtros y paginación |
| Consultar por ID | `GET /api/veterinarios/:id` | Obtiene un registro específico |
| Especialidades | `GET /api/veterinarios/especialidades` | Consulta las especialidades disponibles |
| Crear | `POST /api/veterinarios` | Registra un nuevo veterinario |
| Editar | `PUT /api/veterinarios/:id` | Actualiza los datos del registro |
| Desactivar | `DELETE /api/veterinarios/:id` | Realiza una desactivación lógica |
| Reactivar | `PATCH /api/veterinarios/:id/activar` | Activa nuevamente el registro |

La desactivación es lógica: el registro permanece en la base de datos y su estado cambia a inactivo.

Los campos utilizados para crear o actualizar un veterinario son:

- `specialty_id`
- `document_number`
- `professional_card`
- `first_name`
- `last_name`
- `phone`
- `email`
- `hire_date`
- `is_active` (opcional)

La fecha de contratación utiliza el formato `AAAA-MM-DD`. Si no se envía `is_active` al crear, el registro queda activo. Si se omite al actualizar, se conserva el estado actual.

### 10.2 Validaciones

El módulo cuenta con validaciones para controlar los datos recibidos antes de ejecutar las consultas.

- Se verifica que el cuerpo de la petición sea válido.
- Se revisan los campos obligatorios y sus límites de longitud.
- Se valida el formato del correo electrónico.
- Se comprueba que la fecha tenga el formato `AAAA-MM-DD` y corresponda a una fecha real.
- Se valida que el teléfono tenga al menos siete dígitos.
- Se comprueba que el identificador de especialidad sea un entero positivo.
- Se valida que el identificador de la ruta sea un entero positivo.
- Se verifica que el estado enviado sea de tipo booleano.

### 10.3 Manejo de errores

| Situación | Código HTTP | Descripción |
| --- | --- | --- |
| Datos inválidos | 400 | La información enviada no cumple las validaciones |
| Documento, tarjeta profesional o correo duplicados | 409 | El registro entra en conflicto con información existente |
| Especialidad inexistente | 409 | La especialidad seleccionada no existe |
| Restricción de llave foránea | 409 | La operación no puede realizarse por registros relacionados |
| Veterinario inexistente | 404 | No se encontró el registro solicitado |
| Error interno | 500 | Se produjo un error durante el procesamiento |

Los errores de PostgreSQL se procesan mediante `erroresBD.js`, evitando mostrar información interna de la base de datos.

### 10.4 Reportes

El módulo incluye cuatro reportes construidos mediante consultas SQL con diferentes tipos de relaciones y funciones de agregación.

| Pregunta del negocio | Ruta | Técnica SQL |
| --- | --- | --- |
| ¿Cuáles son las 50 citas más recientes y qué veterinario, especialidad, mascota y cliente están relacionados? | `/citas-recientes` | `JOIN` entre varias tablas y `ORDER BY` |
| ¿Qué veterinarios no tienen citas asignadas? | `/veterinarios-sin-citas` | `LEFT JOIN` y `IS NULL` |
| ¿Cuántas citas tiene cada veterinario y cuál fue su cita más reciente? | `/citas-por-veterinario` | `COUNT`, `MAX` y `GROUP BY` |
| ¿Qué veterinarios tienen al menos 20 citas completadas? | `/veterinarios-con-20-o-mas-citas-completadas` | `GROUP BY` y `HAVING` |

Por compatibilidad, se mantienen dos rutas anteriores como alias:

| Ruta antigua | Reporte al que corresponde |
| --- | --- |
| `/veterinarios-por-especialidad` | `/citas-recientes` |
| `/veterinarios-mas-de-cinco-citas` | `/veterinarios-con-20-o-mas-citas-completadas` |

Las consultas de referencia se encuentran en `sql/reportes.sql` y las utilizadas por la API en `backend/queries/veterinarians.reportes.queries.js`.

---

## 11. Módulo de Mascotas

**Tabla asignada:** `pets`.

Este módulo está a cargo del integrante responsable del backend de mascotas. Su objetivo es gestionar la información de las mascotas y relacionarla con sus propietarios, razas y especies.

### Reportes

| Pregunta del negocio | Ruta | Técnica SQL |
| --- | --- | --- |
| ¿Qué mascotas tiene cada cliente, con su raza y especie? | `/mascotas-por-cliente` | `INNER JOIN` |
| ¿Qué mascotas nunca han tenido una cita? | `/sin-citas` | `LEFT JOIN` e `IS NULL` |
| ¿Cuántas mascotas hay por especie y cuál es su peso promedio? | `/por-especie` | `COUNT`, `AVG`, `MIN`, `MAX` y `GROUP BY` |
| ¿Qué clientes tienen más de una mascota? | `/clientes-varias-mascotas` | `GROUP BY` y `HAVING` |

Las consultas de los reportes se encuentran documentadas en `sql/reportes.sql`.

---

## 12. Frontend

El frontend es una interfaz web estática desarrollada con HTML, CSS y JavaScript. Se comunica con el backend mediante solicitudes `fetch()`.

Actualmente, para el módulo de veterinarios, la interfaz permite consultar información en modo de solo lectura.

| Funcionalidad | Estado actual |
| --- | --- |
| Diagnóstico y conexión | Disponible según la configuración del frontend |
| Listado de veterinarios y citas | Disponible |
| Búsqueda | Disponible |
| Filtros | Disponibles |
| Paginación | Disponible |
| Formularios del CRUD de veterinarios | No incluidos actualmente |
| Páginas de reportes de veterinarios | No incluidas actualmente |

La URL del backend se configura con la variable de entorno `API_URL`: en Vercel (Settings > Environment Variables, valor `https://vetcare-k3uk.onrender.com`, sin barra final) y en local mediante `frontend/.env.local` (ver `frontend/.env.example`). En Vercel usa Root Directory `frontend`, Build Command `npm run build` y Output Directory `.`.

---

## 13. Despliegue

| Componente | Plataforma | Configuración |
| --- | --- | --- |
| Base de datos | Neon | PostgreSQL, base `vetcare`, esquema `vetcare` y usuario `vetcare_app` |
| Backend | Render | Directorio raíz `backend`, comando `npm start` |
| Frontend | Vercel | Directorio `frontend` |

En Render se debe configurar la variable `DATABASE_URL` con la cadena de conexión correspondiente a Neon.

También se recomienda definir `CORS_ORIGIN` con el origen del frontend para controlar qué sitios pueden consumir la API.

Los cambios realizados en el código local deben publicarse en el repositorio y desplegarse para que estén disponibles en el backend de producción. Por lo tanto, la documentación de las rutas implementadas localmente no implica que todas estén disponibles todavía en Render.

---

## 14. Estado de avance

| Requisito | Estado |
| --- | --- |
| Base de datos PostgreSQL en Neon | Configurada |
| Esquema de 16 tablas y datos de prueba | Implementado |
| Servidor Express conectado a PostgreSQL | Implementado |
| Listado de veterinarios | Implementado |
| Búsqueda, filtros y paginación | Implementados |
| Consulta de veterinario por ID | Implementada |
| Consulta de especialidades | Implementada |
| Registro y actualización de veterinarios | Implementados |
| Desactivación y reactivación de veterinarios | Implementadas |
| Validación de datos y manejo de errores | Implementados |
| Cuatro reportes de veterinarios | Implementados |
| Cuatro reportes de mascotas | Documentados en el módulo correspondiente |
| Consultas SQL de referencia | Disponibles en `sql/` |
| Frontend de veterinarios | Consulta de solo lectura |
| Formularios CRUD de veterinarios en frontend | No incluidos actualmente |
| Páginas de reportes de veterinarios en frontend | No incluidas actualmente |
| Publicación de los últimos cambios locales en Render | Pendiente de actualización |

---

## 15. Solución de problemas

| Problema | Posible causa y solución |
| --- | --- |
| `Missing script: "dev"` | El comando se ejecutó fuera de `backend`. Entrar primero en esa carpeta. |
| Falta la variable `DATABASE_URL` | Revisar que exista `backend/.env.local` y que contenga la variable correctamente configurada. |
| Error de conexión con PostgreSQL | Verificar el host, la contraseña, la base de datos y el usuario de conexión. |
| El frontend no carga datos | Comprobar que el backend esté activo y que la variable `API_URL` esté definida en Vercel (y redesplegar). |
| Error de CORS | Configurar `CORS_ORIGIN` con el origen exacto del frontend. |
| La primera petición a Render tarda | El servicio gratuito puede entrar en reposo. Esperar a que termine el arranque. |
| Una ruta funciona localmente, pero devuelve 404 en Render | Comprobar que los últimos cambios se hayan enviado al repositorio y que Render haya completado el despliegue. |
| Error al ejecutar los scripts de la base | Verificar la base seleccionada, el usuario utilizado y el orden de ejecución. No ejecutar scripts destructivos sobre una base con información que se quiera conservar. |

---

## 16. Capturas de pantalla

### VetCare project in Neon

![VetCare project created in Neon](image.png)

### Veterinarians table with sample data in Neon

![Veterinarians table in the vetcare schema](image-1.png)

### VetCare GitHub repository

![VetCare GitHub repository](image-2.png)

### Earlier Express server configuration

![Express server setup and backend route mounting](image-3.png)

### Initial veterinarian GET route

![Initial version of the veterinarian GET route](image-4.png)

### Commit adding descriptive aliases and pagination

![Commit changes for veterinarian aliases and pagination](image-5.png)

### Frontend branch merge into main

![Commit merging the frontend branch into main](image-6.png)

### Implement veterinarian CRUD operations

![Implement veterinarian CRUD operations](image-7.png)

### Add veterinarian reports and SQL queries

![Add veterinarian reports and SQL queries](image-8.png)
