# GlamBook - Negocio, costes, alcance y precios

Resumen de las decisiones de negocio e infraestructura. No es documentacion tecnica
del codigo (eso esta en README, MULTI_TENANT_PLAN y CUTOVER_PROD), sino la base para
comercializar la app como SaaS.

## 1. Alcance de la infraestructura

La app es **offline-first** (Zustand + localStorage, sincronizacion en background por
cola FIFO). Eso significa que la lectura no toca el servidor y las escrituras se suben
pequenas y escalonadas. Conclusion: la concurrencia/RAM **no es el cuello de botella**
que parece en apps normales.

### Tipos de limite (Supabase)

| Tipo | Que mide | Se reinicia |
|---|---|---|
| Acumulativo (para siempre) | Tamano BBDD, almacenamiento de archivos | No, solo crece |
| Mensual (vuelve a 0 cada mes) | MAU, salida/egress, cache | Si, dia 1 de cada mes |
| Tiempo real (instantaneo) | RAM, CPU | No se acumula, mide el "ahora" |

### Plan gratuito (Free)

- Solo para pruebas propias y 2-5 salones piloto.
- **El proyecto se pausa tras 7 dias de inactividad y no tiene backups.** Inaceptable
  para clientes que pagan.
- Regla: en cuanto cobres a alguien, saltar a Pro. No exprimir el free con clientes de pago.

### Plan Pro (~25 USD / ~23 EUR al mes)

- 8 GB BBDD, 50 GB egress, sin pausas, soporte por email.
- **Copias diarias automaticas (7 dias de retencion) se activan solas al pasar a Pro.**
  No hay que configurar nada. PITR (restaurar a un minuto exacto) es un add-on aparte y
  no hace falta para una app de citas.
- El upgrade Free -> Pro es sobre el mismo proyecto: los datos siguen intactos (misma URL
  y keys), no se migra nada.

### Estimacion de capacidad (escenario 20 citas/dia por negocio)

- Una "cita completa" (cita + cliente + servicio) pesa ~2 KB. ~1 MB/mes por negocio.
- BBDD 500 MB (free): cientos de negocios un mes, o ~40-50 con varios anos de historial.
- Egress 5 GB (free): ~450 negocios activos/mes.
- Con Pro (8 GB BBDD, 250 GB egress) escalas a cientos de negocios antes de notar costes por uso.

### Imagenes

Si en el futuro se anaden fotos antes/despues: NO usar el almacenamiento de Supabase para
fotos pesadas. Optimizar a ~100 KB o usar almacenamiento externo y guardar solo la URL.
Para texto la app va sobrada.

## 2. Costes fijos (al comercializar)

| Coste | Importe | Notas |
|---|---|---|
| Supabase Pro | ~23 EUR/mes (25 USD) | 8 GB BBDD, backups diarios, sin pausas |
| Dominio | ~1 EUR/mes | ~12 EUR/ano |
| Hosting web | 0 EUR | Vercel/Netlify free; el producto principal es el APK |
| Google Play | ~2 EUR/mes primer ano | 25 USD pago unico amortizado |
| **Total recurrente** | **~25-27 EUR/mes** | |

El pago por MAU extra (0.00325 USD) y por GB extra no se toca hasta tener cientos de
negocios. Son centimos.

## 3. Precios y posicionamiento

### Contexto competencia

- Booksy: 34,99 EUR/mes. Es un **marketplace**: trae clientes nuevos al salon.
- Fresha: 19,95 EUR (independiente) / 12,95 EUR por miembro. Marketplace + monetiza
  comisiones de pago y clientes nuevos (por eso parece "barato"/"gratis").

### Posicionamiento de GlamBook

No competir ni en precio ni en funcionalidades con ellos (se pierde en ambos). Ellos
**traen clientes**; GlamBook no. GlamBook es una herramienta de **gestion simple, rapida,
offline, sin comisiones por cita, datos del salon y trato cercano**. Esa es la venta. Un
salon pequeno no quiere 40 funciones, quiere abrir la agenda y que vaya rapido.

### Recomendacion de precio

- **Entrada: 9,99 EUR/mes.** Numero psicologico asumible para un autonomo, claramente por
  debajo de todos. Break-even en 3 clientes (27 EUR coste / 9 EUR).
- Mas adelante, con mas funciones: plan "Pro" a 14,99-19,99 EUR y dejar 9,99 como basico.
- Freemium (gratis hasta X citas/clientes, de pago al pasar) es una opcion para captar a
  quien es reacio a pagar, pero complica codigo y costes: dejar para mas adelante.

### Rentabilidad (a 9,99 EUR/mes, coste base ~27 EUR)

| Salones | Ingreso | Coste | Beneficio neto |
|---|---|---|---|
| 3 | ~30 EUR | ~27 EUR | break-even |
| 5 | ~50 EUR | ~27 EUR | ~23 EUR |
| 15 | ~150 EUR | ~27 EUR | ~123 EUR |
| 30 | ~300 EUR | ~30 EUR | ~270 EUR |
| 50 | ~500 EUR | ~35 EUR | ~465 EUR |

Hasta ~50 salones sigues practicamente en el coste base. El plan Pro escala mucho antes de
que los costes por uso se noten.

## 4. Lo que falta para poder cobrar

Orden recomendado:

1. **Cutover del multi-tenant/login a produccion** (detras de `VITE_AUTH`). Sin aislamiento
   por `user_id` + RLS no hay SaaS. Ver `CUTOVER_PROD.md` y `MULTI_TENANT_PLAN.md`. Es el
   bloqueante numero uno.
2. **Planes de pago + prueba gratis** (7-14 dias, como la competencia).
3. **Pasarela de pago** (Stripe: gestiona suscripciones, trials y cancelaciones; los planes
   se modelan dentro de Stripe).

## 5. Nota de privacidad del repo

El README esta limpio: credenciales como placeholders, sin nombres propios ni datos
sensibles. Apto para repo publico. Lo unico que NUNCA debe subirse es el `.env.local` real
(verificar que esta en `.gitignore`).
