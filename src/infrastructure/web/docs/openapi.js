const bearer = [{ bearerAuth: [] }];
const json = (schema) => ({ content: { 'application/json': { schema } } });
const ok = (description) => ({ description, ...json({ $ref: '#/components/schemas/Envelope' }) });
const errors = {
  400: { description: 'Datos inválidos', ...json({ $ref: '#/components/schemas/Error' }) },
  401: { description: 'Token ausente o inválido', ...json({ $ref: '#/components/schemas/Error' }) },
  403: { description: 'Rol sin permiso', ...json({ $ref: '#/components/schemas/Error' }) },
  404: { description: 'Recurso no encontrado', ...json({ $ref: '#/components/schemas/Error' }) },
  409: { description: 'Conflicto de negocio', ...json({ $ref: '#/components/schemas/Error' }) }
};
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };

const operation = (tag, summary, { auth = true, body, params = [], responses = { 200: ok('OK') } } = {}) => ({
  tags: [tag],
  summary,
  ...(auth && { security: bearer }),
  ...(params.length && { parameters: params }),
  ...(body && { requestBody: { required: true, ...json(body) } }),
  responses: { ...responses, ...(auth ? { 401: errors[401], 403: errors[403] } : {}), 400: errors[400] }
});

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Odyssey API',
    version: '1.0.0',
    description: 'API REST del sistema de pedidos y delivery Odyssey (célula CodeNest). Las respuestas usan el formato { success, message, data }. Los eventos en tiempo real se publican por Socket.IO: order:created y order:updated.'
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Envelope: {
        type: 'object',
        properties: { success: { type: 'boolean' }, message: { type: 'string' }, data: {} }
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          error: { type: 'object', properties: { code: { type: 'string' }, details: {} } }
        }
      },
      Login: {
        type: 'object',
        required: ['email', 'password'],
        properties: { email: { type: 'string', example: 'admin@codenest.com' }, password: { type: 'string' } }
      },
      Register: {
        type: 'object',
        required: ['fullName', 'email', 'phone', 'password'],
        properties: {
          fullName: { type: 'string' }, email: { type: 'string' }, phone: { type: 'string' }, password: { type: 'string' }
        }
      },
      Product: {
        type: 'object',
        required: ['categoryId', 'sku', 'name', 'price'],
        properties: {
          categoryId: { type: 'integer' }, sku: { type: 'string' }, name: { type: 'string' },
          description: { type: 'string' }, price: { type: 'number', minimum: 0.01 },
          stock: { type: 'integer', minimum: 0 }, imageUrl: { type: 'string' }
        }
      },
      Category: {
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' }, description: { type: 'string' }, imageUrl: { type: 'string' } }
      },
      Address: {
        type: 'object',
        required: ['title', 'addressLine'],
        properties: {
          title: { type: 'string', example: 'Casa' },
          addressLine: { type: 'string', example: 'Col. Ciudad Jardín, pasaje 3, casa #12' },
          city: { type: 'string', example: 'San Miguel' },
          isDefault: { type: 'boolean' }
        }
      },
      CreateOrder: {
        type: 'object',
        required: ['items'],
        properties: {
          items: {
            type: 'array',
            items: { type: 'object', properties: { productId: { type: 'integer' }, quantity: { type: 'integer' } } }
          },
          addressId: { type: 'integer', description: 'Dirección guardada del cliente' },
          address: { type: 'string', description: 'Dirección escrita, si no se usa addressId' },
          notes: { type: 'string' },
          paymentMethod: { type: 'string', enum: ['CASH_ON_DELIVERY'] }
        }
      },
      OrderStatus: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['PAGADO', 'EN_PREPARACION', 'LISTO_PARA_DESPACHO', 'CANCELADO'] },
          reason: { type: 'string' }
        }
      }
    }
  },
  paths: {
    '/health/live': { get: operation('Salud', 'Liveness: el proceso responde', { auth: false, responses: { 200: { description: 'UP' } } }) },
    '/health/ready': { get: operation('Salud', 'Readiness: la base de datos responde', { auth: false, responses: { 200: { description: 'READY' }, 503: { description: 'NOT_READY' } } }) },
    '/api/auth/register': { post: operation('Autenticación', 'Registrar cliente', { auth: false, body: { $ref: '#/components/schemas/Register' }, responses: { 201: ok('Usuario creado'), 409: errors[409] } }) },
    '/api/auth/login': { post: operation('Autenticación', 'Iniciar sesión y obtener JWT', { auth: false, body: { $ref: '#/components/schemas/Login' }, responses: { 200: ok('Token y usuario') } }) },
    '/api/categories': {
      get: operation('Catálogo', 'Listar categorías', { auth: false }),
      post: operation('Catálogo', 'Crear categoría (ADMIN)', { body: { $ref: '#/components/schemas/Category' }, responses: { 201: ok('Creada') } })
    },
    '/api/categories/{id}': {
      put: operation('Catálogo', 'Editar categoría (ADMIN)', { params: [idParam], body: { $ref: '#/components/schemas/Category' } }),
      delete: operation('Catálogo', 'Eliminar categoría (ADMIN)', { params: [idParam], responses: { 200: ok('Eliminada'), 409: errors[409] } })
    },
    '/api/products': {
      get: operation('Catálogo', 'Listar productos activos', { auth: false }),
      post: operation('Catálogo', 'Crear producto (ADMIN)', { body: { $ref: '#/components/schemas/Product' }, responses: { 201: ok('Creado') } })
    },
    '/api/products/{id}': {
      put: operation('Catálogo', 'Editar producto (ADMIN)', { params: [idParam], body: { $ref: '#/components/schemas/Product' } }),
      delete: operation('Catálogo', 'Eliminar producto (ADMIN)', { params: [idParam], responses: { 200: ok('Eliminado'), 409: errors[409] } })
    },
    '/api/addresses': {
      get: operation('Direcciones', 'Mis direcciones (CLIENT)'),
      post: operation('Direcciones', 'Guardar dirección (CLIENT)', { body: { $ref: '#/components/schemas/Address' }, responses: { 201: ok('Creada'), 409: errors[409] } })
    },
    '/api/addresses/{id}': {
      put: operation('Direcciones', 'Editar dirección (CLIENT)', { params: [idParam], body: { $ref: '#/components/schemas/Address' }, responses: { 200: ok('Actualizada'), 404: errors[404] } }),
      delete: operation('Direcciones', 'Eliminar dirección (CLIENT)', { params: [idParam], responses: { 200: ok('Eliminada'), 404: errors[404] } })
    },
    '/api/orders': { post: operation('Pedidos', 'Checkout transaccional (CLIENT)', { body: { $ref: '#/components/schemas/CreateOrder' }, responses: { 201: ok('Pedido creado'), 409: errors[409] } }) },
    '/api/orders/me': { get: operation('Pedidos', 'Historial y estado de mis pedidos (CLIENT)') },
    '/api/orders/preparation': { get: operation('Pedidos', 'Monitor de órdenes (ADMIN)', { params: [{ name: 'status', in: 'query', schema: { type: 'string' } }] }) },
    '/api/orders/{id}': { get: operation('Pedidos', 'Detalle de un pedido', { params: [idParam], responses: { 200: ok('Pedido'), 404: errors[404] } }) },
    '/api/orders/{id}/status': { patch: operation('Pedidos', 'Cambiar estado (ADMIN)', { params: [idParam], body: { $ref: '#/components/schemas/OrderStatus' }, responses: { 200: ok('Actualizado'), 409: errors[409] } }) },
    '/api/deliveries/couriers': { get: operation('Reparto', 'Repartidores activos (ADMIN)') },
    '/api/deliveries/orders/me': { get: operation('Reparto', 'Pedidos asignados al repartidor (DELIVERY)') },
    '/api/deliveries/orders/{id}/assignment': {
      put: operation('Reparto', 'Asignar repartidor (ADMIN)', { params: [idParam], body: { type: 'object', properties: { deliveryId: { type: 'integer' } } }, responses: { 200: ok('Asignado'), 409: errors[409] } }),
      delete: operation('Reparto', 'Retirar o rechazar asignación', { params: [idParam], responses: { 200: ok('Retirada'), 409: errors[409] } })
    },
    '/api/deliveries/orders/{id}/accept': { patch: operation('Reparto', 'Aceptar pedido (DELIVERY)', { params: [idParam], responses: { 200: ok('Aceptado'), 409: errors[409] } }) },
    '/api/deliveries/orders/{id}/start': { patch: operation('Reparto', 'Iniciar ruta (DELIVERY)', { params: [idParam], responses: { 200: ok('En camino'), 409: errors[409] } }) },
    '/api/deliveries/orders/{id}/complete': { patch: operation('Reparto', 'Marcar entregado (DELIVERY)', { params: [idParam], responses: { 200: ok('Entregado'), 409: errors[409] } }) },
    '/api/reports/dashboard': { get: operation('Reportes', 'Ventas diarias, productos populares y métricas (ADMIN)', { params: [{ name: 'days', in: 'query', schema: { type: 'integer', enum: [7, 14, 30] } }] }) },
    '/api/users': {
      get: operation('Usuarios', 'Listar usuarios (ADMIN)', { params: [{ name: 'role', in: 'query', schema: { type: 'string' } }, { name: 'search', in: 'query', schema: { type: 'string' } }] }),
      post: operation('Usuarios', 'Crear usuario (ADMIN)', { body: { type: 'object' }, responses: { 201: ok('Creado'), 409: errors[409] } })
    },
    '/api/users/{id}/status': { patch: operation('Usuarios', 'Activar o desactivar (ADMIN)', { params: [idParam] }) },
    '/api/users/{id}/availability': { patch: operation('Usuarios', 'Disponibilidad del repartidor (ADMIN)', { params: [idParam] }) }
  }
};
