# Backend Centro Repuestos

API monolitica modular para la gestion operativa de un centro de repuestos y servicios automotrices.

## Proposito

El backend centraliza la gestion de clientes, vehiculos, catalogos, citas y mantenimientos. Un mantenimiento puede asociar repuestos, servicios y notificaciones programadas para el seguimiento del vehiculo.

## Reglas de negocio principales

- Un cliente puede tener uno o varios vehiculos.
- Las citas y mantenimientos pertenecen a un vehiculo.
- Un mantenimiento puede incluir varios productos y servicios mediante tablas de detalle.
- Las notificaciones se programan a partir de los mantenimientos y pueden enviarse por WhatsApp.
- El acceso se organiza por roles: `superadmin`, `administrador` y `cliente`.
- `superadmin` administra usuarios y permisos globales; `administrador` gestiona la operacion y clientes; `cliente` consulta sus propios recursos.
- Los registros principales utilizan auditoria y eliminacion logica para conservar trazabilidad.

## Arquitectura

El proyecto utiliza una arquitectura monolitica modular con separacion por responsabilidades:

```text
src/
├── config/        Configuracion y conexiones externas
├── controllers/   Adaptadores HTTP
├── middlewares/   Autenticacion, autorizacion y auditoria
├── models/        Persistencia y consultas MySQL
├── routes/        Contrato de endpoints
├── services/      Reglas de negocio y orquestacion
└── index.js       Punto de entrada de la API
migrations/        Evolucion versionada del esquema MySQL
scripts/           Herramientas de soporte y bootstrap
```

## Tecnologias

- Node.js
- Express 5
- MySQL 8 / mysql2
- JWT y bcrypt
- dotenv
- dayjs
- node-cron
- whatsapp-web.js

## Modulos actuales

- Autenticacion y recuperacion de cuenta.
- Usuarios, roles y auditoria.
- Clientes y vehiculos.
- Productos, marcas y proveedores.
- Servicios.
- Citas.
- Mantenimientos y sus detalles.
- Notificaciones y mensajeria de WhatsApp.

## Seguridad

La API valida JWT en rutas protegidas, verifica el estado del usuario y aplica permisos en el backend. Los campos de auditoria se obtienen del usuario autenticado y no del cliente HTTP. Las credenciales y secretos se gestionan mediante variables de entorno.

## Desarrollo

Requisitos: Node.js 18 o superior, npm y MySQL 8.

```bash
npm install
npm run dev
```

Comandos principales:

```bash
npm run dev
npm run migrate:status
npm run migrate
npm run bootstrap:superadmin
```

La configuracion local se define en `.env` a partir de `.env.example`.

## Documentacion relacionada

- [Analisis general y plan de mejoras](../ANALISIS_Y_PLAN_DE_MEJORAS.md)
- [Spec 001: auditoria, roles y soft delete](../docs/specs/001-auditoria-roles-soft-delete.md)
- [Spec 002: autenticacion, autorizacion y auditoria](../docs/specs/002-autenticacion-autorizacion-auditoria.md)
- [Spec 003: empleados, tecnicos, ordenes y pagos](../docs/specs/003-empleados-tecnicos-ordenes-pagos.md)
