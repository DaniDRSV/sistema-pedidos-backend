# Formato de respuestas

Todas las rutas responden con el mismo formato.

```json
{ "success": true, "message": "OK", "data": {} }
{ "success": false, "message": "Stock insuficiente para uno o más productos.", "error": { "code": "CONFLICT", "details": [] } }
```

| HTTP | `error.code` |
| --- | --- |
| 400 | `VALIDATION_ERROR` |
| 401 | `UNAUTHORIZED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT` |
| 500 | `INTERNAL_ERROR` |

# API de pedidos

| Método y ruta | Rol | Descripción |
| --- | --- | --- |
| `POST /api/orders` | `CLIENT` | Crea el pedido. Body: `{ "items": [{ "productId": 1, "quantity": 2 }], "addressId": 4, "notes": "...", "paymentMethod": "CASH_ON_DELIVERY" }`. En lugar de `addressId` se puede enviar `address` con el texto. |
| `GET /api/orders/me` | `CLIENT` | Pedidos del cliente autenticado. |
| `GET /api/orders/preparation?status=` | `ADMIN`, `DELIVERY` | Cola de pedidos, filtrable por estado. |
| `GET /api/orders/:id` | Dueño, repartidor asignado o `ADMIN` | Detalle de un pedido. |
| `PATCH /api/orders/:id/status` | `ADMIN` | Cambia el estado. Body: `{ "status": "EN_PREPARACION", "reason": "..." }`. Estados: `PAGADO`, `EN_PREPARACION`, `LISTO_PARA_DESPACHO`, `CANCELADO`. Al cancelar se devuelve el stock. |

# API de reparto

Todas las rutas de esta sección requieren `Authorization: Bearer <token>`.

| Método y ruta | Rol | Descripción |
| --- | --- | --- |
| `GET /api/deliveries/couriers` | `ADMIN` | Lista repartidores activos. Incluye `available` y `activeOrders`; un repartidor está disponible cuando no tiene pedidos en preparación o en camino. |
| `GET /api/deliveries/orders/me` | `DELIVERY` | Devuelve los pedidos asignados al repartidor autenticado. |
| `PUT /api/deliveries/orders/:id/assignment` | `ADMIN` | Asigna un pedido en `EN_PREPARACION` o `LISTO_PARA_DESPACHO`. Body: `{ "deliveryId": 3 }`. |
| `DELETE /api/deliveries/orders/:id/assignment` | `ADMIN`, `DELIVERY` | El administrador o el repartidor asignado retira la asignación antes de que el pedido salga a reparto. |
| `PATCH /api/deliveries/orders/:id/accept` | `DELIVERY` | El repartidor asignado acepta el pedido. |
| `PATCH /api/deliveries/orders/:id/start` | `DELIVERY` | Cambia un pedido propio y aceptado de `LISTO_PARA_DESPACHO` a `EN_CAMINO`. |
| `PATCH /api/deliveries/orders/:id/complete` | `DELIVERY` | Cambia un pedido propio de `EN_CAMINO` a `ENTREGADO`; también deja el pago contra entrega como pagado. |

El único método de pago es `CASH_ON_DELIVERY` (RF-06): el pedido nace `CREADO` con pago `PENDING` y queda `PAID` al entregarse.

Ciclo de vida: `CREADO` → `EN_PREPARACION` → `LISTO_PARA_DESPACHO` → `EN_CAMINO` → `ENTREGADO`, con `CANCELADO` desde cualquier estado no final.

Las respuestas de pedidos incluyen ahora `deliveryId` y el objeto `delivery` cuando hay un repartidor asignado.

# API de usuarios

Todas las rutas requieren rol `ADMIN`.

| Método y ruta | Descripción |
| --- | --- |
| `GET /api/users?role=&search=` | Lista usuarios. `role`: `ADMIN`, `CLIENT` o `DELIVERY`. Incluye pedidos y total gastado (clientes) y entregas activas y completadas (repartidores). |
| `GET /api/users/:id` | Detalle de un usuario. |
| `GET /api/users/:id/orders` | Pedidos del cliente o entregas del repartidor. |
| `POST /api/users` | Crea un usuario. Body: `{ "fullName", "email", "phone", "password", "role", "deliveryProfile": { "vehicleType", "licensePlate", "driverLicense" } }`. `vehicleType`: `MOTORCYCLE`, `CAR` o `BICYCLE`. |
| `PUT /api/users/:id` | Edita nombre, correo, teléfono, rol y perfil de repartidor. |
| `PATCH /api/users/:id/status` | Activa o desactiva. No se permite desactivar la propia cuenta, al último administrador activo ni a un repartidor con entregas en curso. |
| `PATCH /api/users/:id/availability` | Marca a un repartidor como disponible o no disponible para asignaciones. |
| `PATCH /api/users/:id/password` | Restablece la contraseña. Body: `{ "password" }`. |

# API de direcciones

Rol `CLIENT`. Máximo 5 direcciones; solo una predeterminada.

| Método y ruta | Descripción |
| --- | --- |
| `GET /api/addresses` | Direcciones del cliente, la predeterminada primero. |
| `POST /api/addresses` | Body: `{ "title", "addressLine", "city", "isDefault" }`. |
| `PUT /api/addresses/:id` | Edita una dirección propia. |
| `DELETE /api/addresses/:id` | Elimina una dirección propia. |

# Reportes

| Método y ruta | Rol | Descripción |
| --- | --- | --- |
| `GET /api/reports/dashboard?days=7` | `ADMIN` | Resumen del día, ventas diarias, 5 productos más vendidos y pedidos por estado. `days`: 7, 14 o 30. |

# Tiempo real

Socket.IO en la misma URL del backend. El cliente se conecta con `auth: { token, correlationId }`.

| Evento | Quién lo recibe |
| --- | --- |
| `order:created` | Administradores y el cliente dueño del pedido |
| `order:updated` | Administradores, el cliente y el repartidor asignado |

Cada evento lleva `{ order, correlationId, sentAt }`. El `correlationId` es el mismo `x-correlation-id` de la petición HTTP que originó el cambio.

# Observabilidad y documentación

| Ruta | Descripción |
| --- | --- |
| `GET /health/live` | El proceso está vivo. |
| `GET /health/ready` | La base de datos responde. `503` si no. |
| `GET /api/docs` | Swagger UI. |
| `GET /api/docs.json` | Especificación OpenAPI 3. |

Los logs se escriben en JSON con `timestamp`, `level`, `message` y `correlationId`.
