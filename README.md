# Smart Closet AI · Prototipo final

Asistente de estilo que te ayuda a decidir **qué ponerte hoy con la ropa que ya tenés**, según la ocasión y el clima del día.

Proyecto de MBA (Product, Technology & Operations 4.0, UCEMA). Esta es la versión final del prototipo: lo que se ve funciona de verdad, salvo lo marcado como "Próximamente" (ideas visibles que todavía no hacen nada); lo que funciona no lleva etiqueta. La página **Sobre este prototipo** (`/about`) tiene la lista completa.

**Usuario objetivo:** alguien que a la mañana, antes de salir, pierde tiempo eligiendo qué ponerse y termina usando siempre lo mismo.

## Estado de cada función

En las pantallas, lo que funciona no lleva etiqueta (es lo normal). Solo se marca lo **Próximamente**. La página `/about` lista todo, con su estado.

### ✅ Funciona
| Función | Detalle |
|---|---|
| Clima del día | Píldora arriba a la derecha del Estudio (temperatura, lluvia y ciudad); al tocarla se abre el detalle: mínima/máxima, cambio de ciudad y modo manual. Vía Open-Meteo. Usa la temperatura de la mañana (7-11 h) y de la tarde (13-18 h), no solo la actual. |
| Ubicación | Geolocalización del navegador. Si la rechazás o falla, usa Buenos Aires y podés buscar otra ciudad. |
| Clima manual | Si Open-Meteo no responde, aparece "No pudimos traer el clima" y cargás temperatura y lluvia a mano. La recomendación sigue andando. |
| ¿A dónde vas hoy? | Un solo campo de texto debajo del título. Escribís tu plan y la IA decide la ocasión (oficina, casual, cena, deporte o evento formal) y viste al avatar. Sin texto, arma uno para un día normal. No hay botones de ocasión. |
| Por qué este conjunto | Motivos en lenguaje simple ("Sumamos blazer azul marino porque a las 9 h hacen 11 °C"). Si ningún conjunto cumple todas las reglas, muestra el mejor posible y aclara qué regla no se cumple. |
| Avatar en el Estudio | Lo primero que ves: un avatar ilustrado (SVG, sin fotos ni IA) se pone el conjunto con los colores de tus prendas. "Ver sin abrigo" muestra lo de abajo. "Cambiar prendas" y "Guardar" están debajo del avatar, y las fotos reales de cada prenda, más abajo. |
| Vestir el avatar a mano | "Cambiar prendas" o "Elegir las prendas yo" abre tu ropa por categoría; cada toque viste o desviste al avatar. Una prenda entera reemplaza arriba y abajo. Se guarda como cualquier conjunto. |
| El avatar recuerda lo que tiene puesto | Al volver, el avatar sigue vestido con el último conjunto (recomendado o armado a mano). Si es de otro día lo marca ("Del sábado 5"). Si borraste una de esas prendas, vuelve a aparecer sin ropa. |
| Personalizar el avatar | Tono de piel, pelo, color de pelo y contextura, desde el perfil o el botón de paleta del avatar. Las prendas se ajustan solas a la contextura. Se guarda solo en el navegador; "Borrar mis datos" lo vuelve al original. |
| Dos opciones para probar | Si la IA encuentra dos conjuntos que van, aparecen como miniaturas al costado del avatar; un toque le pone uno u otro. |
| Guardarropa | Tu ropa: alta con foto (cámara o galería, a mano o detectada con IA), filtros por categoría, detalle de cada prenda (tu foto + la ilustración de la app y todos sus datos), edición y borrado. Arranca vacío: no hay guardarropa de muestra. |
| Guardados | Conjuntos con fecha, ocasión, clima del día y una miniatura del avatar con ese conjunto. Se pueden borrar. |
| Diseño de la prenda | Liso, rayas, cuadros, lunares o estampado. Se elige en el formulario o lo completa la IA al catalogar; las ilustraciones y el avatar lo dibujan. |
| Borrar mis datos | Desde el perfil, borra prendas, fotos y conjuntos del navegador, y vuelve el avatar al original. |
| Catalogar con IA | En el formulario de prenda, Claude Haiku 5.5 completa los datos a partir de la foto; el usuario revisa antes de guardar. Requiere configuración (ver abajo); si falta, la app muestra un mensaje y se completa a mano. |
| Recomendación con IA | Las reglas (arriba + abajo + calzado, o prenda entera + calzado, y abrigo si hace frío o llueve) arman hasta 3 conjuntos variados por ocasión, 15 en total. Claude Haiku 5.5 lee lo que escribiste, elige la ocasión y los 2 mejores, con una explicación en voseo. Siempre decide la IA: si falla o llega al tope diario, la app muestra un mensaje que explica qué pasó (es un prototipo con uso acotado de la IA) y se puede vestir el avatar a mano. |
| Detectar prendas en una foto | Subís una foto con la ropa puesta (por ejemplo, frente al espejo) y la IA detecta cada prenda con un recorte aproximado. Elegís cuáles agregar. Misma configuración que "Catalogar con IA". |

### 🟣 Próximamente (visible, no funcional)
- Asistente de compras por talle, color y presupuesto (sección Compras; el botón "Avisame cuando esté" solo muestra un mensaje y no guarda nada).
- Iniciar sesión y sincronizar entre dispositivos (perfil, arriba a la derecha).
- Compartir conjunto.

## Cómo funciona la recomendación

Funciones puras en `src/lib/recommendation/`, detrás de la interfaz `OutfitRecommender`. La única implementación es `LlmRecommender`: el servidor corre las reglas una vez por ocasión, se queda con hasta 3 conjuntos variados de cada una y Claude Haiku 5.5 elige la ocasión y los 2 mejores. Las reglas no responden solas. Cada conjunto candidato recibe un puntaje de 0 a 100:

| Regla | Peso | Qué mira |
|---|---|---|
| Formalidad | 25 % | Cada prenda vs. el rango de la ocasión (Oficina 3-4, Casual 1-3, Cena 3-4, Deporte 1-2, Evento formal 4-5). |
| Abrigo | 25 % | Abrigo necesario según la mínima de la mañana (< 17 °C); capa base según la máxima de la tarde y el frío de la mañana. |
| Lluvia | 15 % | Con 50 % o más de probabilidad, el calzado tiene que ser apto para lluvia y se suma abrigo. |
| Colores | 20 % | Neutros con un acento suman; dos acentos de la misma gama o con contraste conocido, bien; colores que compiten o 3+ acentos, mal. |
| Repetición | 15 % | Penaliza conjuntos guardados en los últimos 7 días. |

Cada regla rota resta 15 puntos, así que los conjuntos que cumplen todo quedan primero. Solo se combinan prendas marcadas como aptas para la ocasión. Si falta una parte de arriba, de abajo o un calzado apto, la app explica qué falta y ofrece detectar prendas en una foto o agregarlas a mano.

## Arquitectura

```mermaid
flowchart LR
  subgraph Browser["Navegador (celular)"]
    UI["Next.js App Router<br/>Estudio · Guardarropa · Guardados · Compras"]
    REC["lib/recommendation<br/>OutfitRecommender → LlmRecommender"]
    LS[("localStorage<br/>prendas, conjuntos, ciudad")]
    IDB[("IndexedDB<br/>fotos comprimidas")]
    UI --> REC
    UI <--> LS
    UI <--> IDB
  end
  subgraph Vercel["Vercel (route handlers)"]
    W["/api/weather<br/>timeout 6 s · cache 15 min"]
    G["/api/geocode<br/>timeout 6 s · cache 24 h"]
  end
  OM["Open-Meteo<br/>forecast + geocoding"]
  UI -- "lat/lon redondeadas" --> W --> OM
  UI -- "nombre de ciudad" --> G --> OM
  C["/api/catalog<br/>JPEG ≤ 600 KB · tope diario"]
  UI -- "foto (solo si tocás Catalogar con IA)" --> C --> AN["Anthropic API<br/>Claude Haiku 5.5"]
  C <--> R[("Upstash Redis<br/>contador diario")]
  RA["/api/recommend<br/>reglas por ocasión → 15 candidatos · tope diario"]
  REC -- "datos de prendas (sin fotos) + nota" --> RA --> AN
  RA <--> R
```

- **Sin backend propio ni base de datos.** Todo lo del usuario queda en el navegador.
- **Route handlers como proxy de Open-Meteo:** el cliente nunca llama directo a la API externa. Ahí se aplican timeout, validación, redondeo de coordenadas (~1 km) y cache (en memoria por instancia + `Cache-Control: s-maxage` para el CDN).
- **Punto de extensión:** `getRecommender()` en `src/lib/recommendation/index.ts` es el único lugar donde se elige el motor.

```
src/
├── app/            # Rutas (/, /wardrobe, /saved, /shopping, /about) y /api/*
├── components/     # UI (studio/, wardrobe/, StatusBadge, Sheet, Toast…)
├── copy/es-AR.ts   # TODOS los textos visibles, en español rioplatense
├── lib/
│   ├── recommendation/  # Motor de reglas + tests (sin React)
│   ├── weather/         # Open-Meteo: URLs, parser, hook y fallback manual
│   ├── storage/         # localStorage e IndexedDB con fallback en memoria
│   ├── image/           # Compresión de fotos en el cliente
│   ├── store/           # Estado persistente (useSyncExternalStore)
└── types/          # Tipos de dominio
```

## Manejo de errores

| Caso | Qué ve el usuario |
|---|---|
| Open-Meteo no responde o tarda (> 6 s) | Un reintento automático; si vuelve a fallar, "No pudimos traer el clima" + controles de temperatura y lluvia + Reintentar. |
| Geolocalización rechazada o no disponible | Buenos Aires por defecto, con aviso y buscador de ciudades. |
| Ciudad no encontrada | "No encontramos …. Probá con otro nombre o sumá el país". |
| Guardarropa vacío o insuficiente | Aviso en el Estudio + lista de lo que falta, con "Detectar prendas en una foto" / "Agregar prenda". |
| Ningún conjunto cumple todas las reglas | Se muestra el mejor posible con la lista de reglas que no se cumplen. |
| La IA no responde, no está configurada o llegó al tope diario | "No pudimos armar el conjunto" con el motivo: es un prototipo y el uso de la IA está acotado. No hay respaldo automático con las reglas; se puede vestir el avatar a mano. |
| Foto muy grande | Se redimensiona a 1024 px y se recomprime a JPEG (≤ ~400 KB) en el dispositivo. Archivos que no son imagen se rechazan. |
| localStorage / IndexedDB bloqueados | Aviso arriba de la página; la app sigue funcionando en memoria. |

## Correrlo localmente

Requisitos: Node.js 20.9 o superior (probado con Node 22).

```bash
npm install
```

```bash
npm run dev
```

Abrí http://localhost:3000. Sin variables de entorno la app abre y podés cargar ropa a mano y vestir el avatar, pero no recomienda ni cataloga. Para las funciones con IA en local alcanza con `ANTHROPIC_API_KEY` en `.env.local` (en desarrollo el tope diario se cuenta en memoria).

```bash
npm test
```

```bash
npm run lint
```

```bash
npm run build
```

## Desplegar en Vercel

**Desde la web (recomendado):**
1. Entrá a https://vercel.com/new e iniciá sesión con GitHub.
2. Elegí **Import** en el repo `smart-closet-ai`. Si es privado y no aparece, tocá "Adjust GitHub App Permissions" y dale acceso a ese repo.
3. Vercel detecta Next.js solo: build `next build`, output por defecto.
4. Cargá las variables de [Configuración de la IA](#configuración-de-la-ia-catalogar-detectar-prendas-y-recomendar). Sin ellas la app despliega igual, pero no recomienda.
5. Tocá **Deploy**. Cada push a `main` vuelve a desplegar.

**Desde la terminal:**

```bash
npm i -g vercel
```

```bash
vercel
```

```bash
vercel --prod
```

## Configuración de la IA: catalogar, detectar prendas y recomendar

La IA queda **apagada** si falta alguna de estas variables. La app sigue abriendo: se carga la ropa a mano y se viste el avatar a mano, pero no hay recomendación.

| Variable | Obligatoria | Qué es |
|---|---|---|
| `ANTHROPIC_API_KEY` | Sí | API key de Anthropic. Usá una key propia del proyecto, en un workspace separado, con crédito prepago chico y sin recarga automática (es el tope de gasto real). |
| `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` (o `KV_REST_API_URL` y `KV_REST_API_TOKEN`) | Sí, en producción | Contador del tope diario compartido entre instancias. Si faltan en producción, la IA se apaga (falla cerrada). |
| `CATALOG_DAILY_LIMIT` | No (300) | Fotos analizadas por día entre todos los usuarios. |
| `RECOMMEND_DAILY_LIMIT` | No (500) | Recomendaciones con IA por día entre todos los usuarios. Al llegar, la app avisa con un mensaje. |

En Vercel: Project → Settings → Environment Variables, y volvé a desplegar. Para Redis, la integración de Upstash del Marketplace de Vercel carga las variables sola.

**Protecciones contra abuso:** (1) tope de gasto con crédito prepago en Anthropic; (2) tope diario global reservado antes de cada llamada; (3) solo JPEG de hasta 600 KB y 1100 px, instrucciones fijas sin texto del usuario y respuesta acotada a 3.000 tokens; (4) la key vive solo en el servidor. Costo estimado: ~US$ 0,0005 a 0,001 por foto, con un peor caso de ~US$ 0,0017 (logs `catalog: usage`). Recomendación: solo texto, ~US$ 0,0005 a 0,001, peor caso ~US$ 0,0012 (logs `recommend: usage`).

## Open-Meteo: términos de uso

Revisados el 22/11/2026 en https://open-meteo.com/en/terms y https://open-meteo.com/en/licence:
- La API gratuita es **solo para uso no comercial** (un proyecto educativo entra) y tiene límites de 10.000 llamadas por día, 5.000 por hora y 600 por minuto.
- Los límites se aplican por IP. Los términos advierten que en proveedores como **Vercel** el límite puede alcanzarse antes porque se comparten IPs. Por eso la app cachea y, si igual falla, ofrece el clima manual.
- Los datos están bajo **CC BY 4.0**: el footer incluye el link "Datos del clima: Open-Meteo.com".
- Si el producto pasara a ser comercial, habría que contratar un plan pago.

## Privacidad

No hay cuentas ni servidores con datos personales. Las prendas, fotos y conjuntos quedan solo en el navegador. **Excepción, funciones con IA:** al tocar "Catalogar con IA" o "Detectar prendas", esa foto (con tu imagen, si aparecés) se envía a Anthropic a través de nuestro servidor, que no la guarda; la app lo avisa antes de enviarla. Los recortes de cada prenda se hacen en el dispositivo. Para recomendar se envían los datos de las prendas (sin fotos), el clima y el texto de "¿A dónde vas hoy?"; la app lo avisa debajo del campo, antes de enviar. Si la app no pudo confirmar que la IA está activa, no envía nada y el campo queda deshabilitado con un aviso. Al servidor llegan las coordenadas redondeadas a 2 decimales (~1 km), que se reenvían a Open-Meteo, y el nombre de la ciudad buscada. Ver `docs/decision-log.md`.

## Documentación

- [`docs/decision-log.md`](docs/decision-log.md): decisiones técnicas y sus motivos.
- [`CLAUDE.md`](CLAUDE.md): convenciones para próximas iteraciones.
