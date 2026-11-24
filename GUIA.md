# BeautyStock · Guía rápida

## Cómo ejecutar

1. PostgreSQL debe estar encendido con la base `beautystock` (ya existe en este PC).
2. En la carpeta del proyecto:

   ```bash
   ./mvnw spring-boot:run
   ```

3. Abrir:
   - Administración: http://localhost:8080/admin/ (usuario `admin`; la contraseña está en `local.properties`, que no se sube a GitHub. Si clonas el proyecto en otro PC, copia `local.properties.example` como `local.properties` y llénalo)
   - Catálogo público: http://localhost:8080/catalogo/

Las tablas se crean solas (`spring.jpa.hibernate.ddl-auto=update`).

## Cómo está organizado el código

```
src/main/java/com/vivanet/beautystock/
├── entity/       Tablas de la base de datos (Producto, Lote, Compra, Venta, Pedido...)
├── repository/   Consultas a la base de datos (Spring Data JPA)
├── service/      Reglas del negocio (aquí está la lógica importante)
├── dto/          Datos que viajan como JSON entre navegador y servidor
├── web/          Controladores REST: las URLs /api/...
└── config/       Seguridad (login) y rutas de las páginas

src/main/resources/static/
├── css/estilos.css      Paleta y fuentes de Vivanta, modo claro/oscuro
├── img/                 Logo, isotipo y favicon de Vivanta
├── login.html           Inicio de sesión
├── admin/               Panel de administración (index.html + app.js) y recibo
└── catalogo/            Catálogo público con carrito y WhatsApp
```

El recorrido de una petición es siempre: **navegador → controlador (web) → servicio → repositorio → base de datos**.

## Reglas clave y dónde están

| Regla | Archivo |
|---|---|
| Lotes y PEPS (qué lote sale primero) | `service/InventarioService.java` → `salidaPeps` |
| Precio sugerido (+100 %, redondeo al millar) | `service/ProductoService.java` → `precioSugerido` |
| Venta: carrito, descuentos, crédito, advertencias, anulación | `service/VentaService.java` |
| Compra: lotes, costo vigente, pagos PP | `service/CompraService.java` |
| Pedidos del catálogo: reserva, confirmar → venta, cancelar | `service/PedidoService.java` |
| Consecutivos C-0001, V-0001, AC-0001, PP-0001, PED-0001, P-0001 | `service/ConsecutivoService.java` |
| Panel y alertas (stock bajo, vencimientos a 3 días) | `service/PanelService.java` |
| Reportes: ventas, utilidad y compras por día/semana/mes, comparación, rankings | `service/ReporteService.java` |
| Exportar a Excel (.xlsx armado sin librerías) | `service/Excel.java` |
| Usuario y contraseña (cifrada con BCrypt; cambiarla cierra las otras sesiones; ADMIN_PASSWORD = llave de emergencia) | `service/AdministradorService.java` |
| Gastos, retiros y gastos que se repiten (pendiente 3 días antes, sin tareas programadas) | `service/GastoService.java` |
| Marca configurable: nombre, frase, color, logos y políticas (Configuración) | `service/ConfiguracionService.java`, `js/marca.js` |

## Pendiente (siguientes bloques del DDI)

- Corrección de una venta ya registrada (hoy se puede anular y volver a registrar).
- Recuperación de contraseña por correo (hoy: cambiar ADMIN_PASSWORD en Render), lista de sesiones activas.
- Alertas y resúmenes automáticos por WhatsApp (hoy se usan enlaces wa.me).
- Analítica del catálogo, carritos abandonados, operación sin conexión.
- Copias de seguridad automáticas (cada 6 horas, 90 días) y descarga desde la app.

## Instalar el programa para otro negocio

Cada negocio tiene **su propia copia** del mismo código: su propio servicio web en Render, su propia base de datos en Neon y su propia carpeta en Cloudinary. Los datos nunca se mezclan. Cada vez que subes un cambio a GitHub (rama `main`), se publica en todos los servicios conectados al repositorio.

1. **Neon:** crea un proyecto **nuevo**. El plan gratis permite hasta 100 proyectos, cada uno con 100 CU-horas y 1 GB. Copia sus datos de conexión.
2. **Render:** crea un **Web Service nuevo** desde el mismo repositorio de GitHub (`davidhconstain-cpu/Vivanta`, rama `main`, Docker). Usa el plan **Starter** (7 USD al mes) para que no se duerma; el plan gratis se duerme y tarda cerca de un minuto en despertar. En **Health Check Path** pon `/login.html`.
3. **Render → Environment:** agrega las variables de la tabla de abajo.
4. **Despliega** y abre `https://<nuevo-servicio>.onrender.com/admin`. Inicia sesión y ve a **Configuración**:
   - Datos del negocio y WhatsApp.
   - **Marca:** frase de la marca y color principal.
   - **Logos:** sube los 3 logos (principal para fondo claro, para el catálogo en blanco y transparente, e ícono cuadrado).
   - **Políticas del negocio:** escríbelas.
5. Crea las categorías y los productos.

### Variables de entorno

| Variable | Qué poner | Ejemplo |
|---|---|---|
| `DB_URL` | Dirección de la base de datos nueva de Neon, en formato JDBC | `jdbc:postgresql://<host>/<db>?sslmode=require` |
| `DB_USER` | Usuario de la base de datos nueva de Neon | `<usuario-neon>` |
| `DB_PASSWORD` | Contraseña de la base de datos nueva de Neon | `<contraseña-neon>` |
| `ADMIN_USER` | Usuario del administrador (opcional; si no lo pones, es `admin`) | `admin` |
| `ADMIN_PASSWORD` | Contraseña inicial. Después la cambias desde el admin. Cambiar esta variable en Render restablece la contraseña (es la llave de emergencia) | `<contraseña-inicial>` |
| `CLOUDINARY_URL` | Puede ser la misma cuenta de Cloudinary | `cloudinary://<api_key>:<api_secret>@<nombre-de-la-nube>` |
| `CLOUDINARY_CARPETA` | Nombre de carpeta para este negocio, sin espacios. **Nunca** `vivanta` | `minegocio` |
| `NEGOCIO_NOMBRE` | Nombre del negocio, para el primer arranque | `Mi Negocio` |

### Cuidado

- Nunca apuntes dos servicios a la **misma** base de datos de Neon.
- Nunca uses `vivanta` como `CLOUDINARY_CARPETA`.
- Guarda las variables del segundo negocio en un gestor de contraseñas.
- Haz la copia de seguridad de cada base de datos por separado.

### Qué ve el negocio nuevo al empezar

Mientras el negocio no suba sus logos, el catálogo y el admin muestran el nombre del negocio escrito en lugar del logo. Si todavía no tiene políticas, el catálogo oculta la sección de políticas y sus enlaces.

## Restaurar una copia de seguridad (importante)

Las copias que se sacan de Neon con `pg_dump` traen unas líneas propias de Neon (`SET (pg_attver=...)`) que el PostgreSQL normal no entiende. Si se restaura con `pg_restore` directo, **se saltan tablas enteras sin avisar** (pasó con `administrador`, `gastos`, `gastos_recurrentes` y `retiros`). Por eso se restaura así, quitando esas líneas:

```bash
pg_restore -f - --no-owner --no-privileges "copia de seguridad/<archivo>.dump" | grep -v pg_attver | psql -h localhost -U postgres -d <base_nueva_vacia>
```

Después revisa que estén todas las tablas, por ejemplo: `select count(*) from gastos;`.
