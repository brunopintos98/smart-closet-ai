# Decision log

Formato: fecha · decisión · motivo · alternativas descartadas.

## V1 (22/11/2026)

### 1. Recomendación por reglas, no con un LLM
- **Decisión:** motor de reglas determinista (`RuleBasedRecommender`) con puntaje ponderado: formalidad 25 %, abrigo 25 %, lluvia 15 %, colores 20 %, repetición 15 %, y −15 puntos por regla rota.
- **Motivo:** la consigna pide no usar APIs pagas en V1. Además, las reglas son explicables (cada motivo sale de una regla concreta), testeables, gratis, funcionan sin conexión y no mandan datos a terceros.
- **Preparado para V2:** la UI depende solo de la interfaz `OutfitRecommender` (asíncrona). Un `LlmRecommender` va a implementar la misma interfaz y caer al motor de reglas si falla, tarda o devuelve algo inválido. El cambio se hace en un solo lugar: `getRecommender()`.
- **Descartado:** LLM en V1 (costo, latencia, explicaciones no verificables).

### 2. Datos solo en el navegador
- **Decisión:** metadatos en `localStorage`, fotos en IndexedDB (`idb-keyval`). Sin cuentas, base de datos ni servidor con datos personales.
- **Motivo:** privacidad por diseño. Fotos de ropa y hábitos de vestimenta son datos personales, y en algunos casos pueden revelar datos sensibles (religión, salud). Como el prototipo no los recolecta ni los guarda en servidores propios, reduce al mínimo las obligaciones que la Ley 18.331 (Uruguay) y la Ley 25.326 (Argentina) imponen a quien mantiene bases de datos personales (registro, consentimiento informado, derechos de acceso/rectificación/supresión, medidas de seguridad). Esto es una lectura del equipo, no un dictamen legal: si V2 suma cuentas o sincronización, hay que revisarlo con asesoría. El usuario puede borrar todo desde el perfil.
- **Costo aceptado:** no hay sincronización entre dispositivos y los datos se pierden si se borra el navegador (queda como "Próximamente").
- **Lo que sí sale del dispositivo:** coordenadas redondeadas (~1 km) o el nombre de la ciudad buscada, que pasan por nuestro route handler hacia Open-Meteo.
- **Fallback:** si el almacenamiento está bloqueado (modo incógnito estricto), la app funciona en memoria y lo avisa.

### 3. Open-Meteo como proveedor de clima
- **Decisión:** Open-Meteo (forecast + geocoding).
- **Motivo:** no requiere API key ni registro (sin secretos en V1), da pronóstico por hora (necesario para usar la mañana y la tarde) y probabilidad de precipitación, y el geocoding acepta `language=es`.
- **Términos revisados (22/11/2026):** uso no comercial, < 10.000 llamadas/día, 5.000/hora, 600/minuto, límite por IP; licencia CC BY 4.0 con link de atribución visible (está en el footer). Los términos advierten que en Vercel el límite puede alcanzarse antes por IPs compartidas.
- **Si el producto se vuelve comercial:** contratar el plan pago de Open-Meteo o cambiar de proveedor (el parser está aislado en `src/lib/weather/openMeteo.ts`).

### 4. Route handlers propios como proxy (`/api/weather`, `/api/geocode`)
- **Decisión:** el cliente nunca llama a Open-Meteo directamente.
- **Motivo:** un solo punto para timeout (4 s), validación de parámetros, cache y manejo de errores. También permite cambiar de proveedor o agregar una API key sin tocar el cliente.
- **Cache:** mapa en memoria por instancia (15 min clima, 24 h geocoding) + `Cache-Control: public, s-maxage=…` en respuestas exitosas, para que el CDN de Vercel también las sirva. Las coordenadas se redondean a 2 decimales (~1 km), así usuarios cercanos comparten cache y no se manda una ubicación más precisa de lo necesario. Los errores se responden con `no-store`.
- **Nota:** no pude verificar en esta sesión la documentación de Vercel sobre cómo trata `s-maxage` en funciones, porque el entorno bloqueaba vercel.com. Hay que confirmarlo mirando el header `x-vercel-cache` una vez desplegado. La cache en memoria funciona igual.

### 5. Temperatura de la mañana y de la tarde, no solo la actual
- **Decisión:** se usa la mínima entre 7 y 11 h (para decidir el abrigo) y la máxima entre 13 y 18 h (para la capa base), y la probabilidad de lluvia máxima entre 7 y 22 h.
- **Motivo:** el usuario elige la ropa a la mañana para todo el día. A las 7 puede hacer 9 °C y a las 15, 22 °C.

### 6. Fallback de clima manual
- **Decisión:** si el pronóstico falla, la app pide temperatura y lluvia a mano y sigue recomendando.
- **Motivo:** la función principal no puede depender de una API gratuita sin SLA. No se inventa una curva diaria: mañana y tarde usan el valor elegido.

### 7. Compresión de fotos en el cliente
- **Decisión:** redimensionar a 1024 px en el lado más largo y recomprimir a JPEG hasta ~400 KB con `<canvas>`, respetando la orientación EXIF.
- **Motivo:** fotos de celular de 3 a 12 MB llenarían IndexedDB y harían lenta la app. La foto nunca sale del dispositivo.

### 8. Ilustraciones SVG propias para el guardarropa de muestra
- **Decisión:** dibujos planos por tipo de prenda, coloreados según la prenda.
- **Motivo:** no usar fotos de terceros ni marcas (derechos de imagen y de marca). Se ve prolijo y la demo funciona desde el primer segundo.

### 9. Stack y UI
- **Decisión:** Next.js 16 (App Router, `create-next-app`), TypeScript estricto, Tailwind v4, componentes propios (sin shadcn/ui), íconos `lucide-react`, Vitest para la lógica.
- **Motivo:** la app necesita pocos componentes (sheet, toast, badges). Escribirlos fue más simple que sumar shadcn/ui y sus dependencias.
- **Estado:** `useSyncExternalStore` sobre stores persistentes chicos, sin librerías de estado.

### 10. Textos centralizados sin i18n
- **Decisión:** todos los textos en `src/copy/es-AR.ts`. Los motivos del recomendador son códigos estructurados que ese archivo convierte en frases.
- **Motivo:** se pueden revisar todos los textos juntos. Además, el motor queda libre de texto, lo que facilita los tests y el reemplazo por un LLM en V2.

### 11. Chat simulado por palabras clave
- **Decisión:** detección de palabras clave sin tildes, por palabra completa y con prioridad (evento formal > deporte > oficina > cena > casual).
- **Motivo:** muestra el flujo conversacional esperado sin costo de LLM. Está etiquetado como "Simulado".

## V2 (27/11/2026)

### 12. Primera función con IA: "Catalogar con IA", no el recomendador con LLM
- **Decisión:** la primera función de IA completa los datos de una prenda a partir de su foto.
- **Motivo:** el cuello de botella de V1 es cargar la ropa propia (7 campos por prenda). Sin un guardarropa propio, el recomendador solo funciona con la muestra. El motor de reglas ya elige y explica bien; un LLM ahí sumaría costo y latencia con poca mejora visible. Queda para después, cuando los usuarios tengan su ropa cargada.

### 13. Modelo: Claude Haiku 5.5, esfuerzo bajo, structured outputs
- **Decisión:** `claude-haiku-5-5`, `effort: "low"`, `max_tokens: 2048`, respuesta con `output_config.format` (esquema Zod) y validación posterior propia (`normalizeCatalogOutput`).
- **Motivo:** es una clasificación simple de una imagen. Precios oficiales consultados el 27/11/2026: Haiku 5.5 US$ 0,10 / 0,50 por millón de tokens (entrada / salida) vs. Sonnet 5.5 US$ 2 / 10. Una foto de 1024 px son ~1.000 a 1.370 tokens de imagen (`⌈ancho/28⌉ × ⌈alto/28⌉`). Estimado: ~US$ 0,0005 por foto con Haiku vs. ~US$ 0,009 con Sonnet. Las estimaciones se confirman con los logs `catalog: usage`.
- **Pendiente:** comparar Haiku vs. Sonnet con ~20 fotos reales antes de una versión productiva.
- **Fallback:** cualquier error deja el formulario manual funcionando con un mensaje claro.

### 14. Protecciones contra abuso (sin login)
- **Decisión:** (1) crédito prepago chico en Anthropic, sin recarga automática, en una key y workspace propios del proyecto; (2) tope diario global en Upstash Redis (default 300 fotos por día), reservado **antes** de la llamada paga; (4) solo `image/jpeg` de hasta 600 KB y 1100 px, instrucciones fijas sin texto del usuario, respuesta acotada; (6) la key vive solo en el servidor.
- **Motivo:** sin login no se puede impedir el abuso, pero sí acotar el peor caso. Con Haiku y el tope por defecto: ~US$ 0,15 por día con el consumo estimado y como mucho ~US$ 0,35 en el peor caso (300 llamadas que agoten los 2.048 tokens de salida).
- **Falla cerrada:** en producción, sin Redis configurado (o si no responde), la IA se apaga. En desarrollo el contador es en memoria.
- **Descartado por ahora:** límite por IP (aporta poco con un tope global chico) y código de acceso para la demo (fácil de sumar si hace falta).

### 15. Privacidad: la foto sale del dispositivo solo si el usuario lo pide
- **Decisión:** la foto se envía a Anthropic únicamente al tocar "Catalogar con IA", con un aviso visible antes del botón. El servidor no la guarda ni la registra en logs (solo se registran conteos de tokens).
- **Motivo:** V1 prometía que las fotos nunca salían del dispositivo. Romper esa promesa en silencio no es aceptable. Respecto de las leyes 25.326 y 18.331, enviar fotos a un proveedor externo es una transferencia de datos que hay que informar. Esto es una lectura del equipo, no un dictamen legal; para una versión productiva hay que revisar los términos de retención de datos de Anthropic y redactar una política de privacidad.

### 16. Contador diario con Upstash Redis
- **Decisión:** `@upstash/redis` (REST), con las variables `UPSTASH_REDIS_REST_*` o las `KV_REST_API_*` que carga la integración de Vercel.
- **Motivo:** las funciones de Vercel corren en varias instancias sin memoria compartida, así que un contador en memoria no sirve como tope real. Upstash funciona por HTTP (no necesita conexiones persistentes) y tiene plan gratis.

### 17. Detectar varias prendas en una foto (28/11/2026)
- **Decisión:** el mismo endpoint `/api/catalog` devuelve una lista de prendas (hasta 8), cada una con su recuadro en píxeles. Hay una pantalla nueva, "Detectar prendas en una foto", donde el usuario revisa nombre y categoría, elige cuáles agregar y se guardan con un recorte de la foto como imagen. El formulario de una prenda usa la de mayor tamaño y avisa si había más.
- **Motivo:** la prueba real mostró que el caso de uso natural es una foto con la ropa puesta (por ejemplo, frente al espejo). La versión anterior rechazaba fotos con personas por una instrucción del prompt.
- **Recortes:** se hacen en el dispositivo, con un margen de 8 %, sobre la misma imagen comprimida que vio el modelo. Para fotos de hasta 1024 px, la documentación de Anthropic sobre coordenadas indica que la imagen no se redimensiona, así que los píxeles coinciden. Los recuadros son aproximados; si uno es inválido o muy chico, se usa el dibujo de la prenda.
- **Validación:** cada prenda se valida por separado, así una mala no descarta toda la foto.
- **Costo:** sigue siendo una llamada por foto; `max_tokens` pasa de 2.048 a 3.000. Peor caso por llamada con Haiku 5.5: ~US$ 0,0017. Con el tope por defecto de 300 por día, el máximo diario sube a ~US$ 0,51 (antes ~0,35). El consumo real se ve en los logs `catalog: usage`, que ahora también registran cuántas prendas se encontraron.
- **Privacidad:** la foto puede incluir la cara del usuario. El aviso antes de enviar lo dice explícitamente. Las instrucciones le piden al modelo describir solo la ropa y nunca identificar a la persona.

### 18. Reintento automático del clima (28/11/2026)
- **Decisión:** el cliente reintenta una vez, a los 1,5 s, si `/api/weather` falla. El timeout hacia Open-Meteo pasa de 4 a 6 s.
- **Motivo:** en la preview de Vercel el clima falló una vez y, al rato, el mismo endpoint respondió bien. La causa exacta no quedó registrada; lo más probable es un rechazo o una demora momentánea de Open-Meteo hacia IPs compartidas. Si los dos intentos fallan, sigue el fallback manual.

## V3 (28/11/2026): recomendación con IA

### 19. Las reglas arman, la IA elige y explica
- **Decisión:** `/api/recommend` corre el motor de reglas en el servidor, le pasa a Claude Haiku 5.5 los mejores 15 conjuntos (con ids cortos `c1`...`c15`, sin ids de prendas ni fotos) y la IA devuelve hasta 3 elegidos con 1 a 3 motivos en voseo. `applyAiPicks` descarta ids desconocidos o repetidos; el resto de la lista sigue en el orden de las reglas, así "Probá otra" funciona igual.
- **Motivo:** la IA nunca puede recomendar una prenda que el usuario no tiene ni saltear reglas duras (lluvia, formalidad), porque solo elige entre candidatos válidos. La entrada es chica (texto), así que es barato. Lo que mejora es visible en la demo: entiende lo que escribís y explica mejor.
- **Descartado:** que la IA arme conjuntos libremente (inventa prendas, rompe reglas, prompts más largos) y Sonnet 5.5 (~15 a 20 veces más caro por recomendación).
- **Abrigo opcional:** si el usuario escribió algo, el pool también incluye variantes con abrigo aunque el clima no lo pida ("puede refrescar"). Esas variantes restan puntaje (más con calor), así que las reglas solas nunca las ponen primero.

### 20. Chat "Contame a dónde vas" pasa de Simulado a Funciona
- **Decisión:** con IA activa, el texto (hasta 200 caracteres) viaja como contexto. La detección de palabras clave se mantiene para preseleccionar la ocasión. Sin IA, el chat vuelve a ser "Simulado".
- **Inyección de instrucciones:** el texto va dentro del JSON como dato, las instrucciones fijas le dicen al modelo que nunca lo trate como orden, y la salida está forzada a un esquema que solo admite ids de candidatos y motivos cortos (máximo 180 caracteres, que se muestran como texto). En el peor caso, un texto malicioso solo puede cambiar el orden o el texto de los motivos de su propia recomendación.

### 21. Protecciones y privacidad de la recomendación
- **Tope diario separado:** 500 por día (`RECOMMEND_DAILY_LIMIT`), con un contador aparte del de fotos, reservado antes de cada llamada. Si se pasa el tope o falla Redis, deciden las reglas y la app lo avisa. Si falta ropa, se responde sin llamar a la IA ni gastar cupo.
- **Pedido acotado:** cuerpo de hasta 64 KB, hasta 120 prendas y 60 conjuntos recientes, campos validados con Zod, `max_tokens` de 2.000 y timeout de 12 s más 1 reintento.
- **Costo estimado:** ~2.000 tokens de entrada y ~400 a 1.000 de salida: ~US$ 0,0005 a 0,001 por recomendación con Haiku 5.5 y un peor caso de ~US$ 0,0012. Con 500 por día, el máximo diario ronda US$ 0,60. Se confirma con los logs `recommend: usage`.
- **Privacidad:** se envían nombre, categoría, color, abrigo, formalidad, ocasiones y lluvia de cada prenda, más el clima, la ocasión y el texto del chat; nunca fotos. El aviso está debajo de "Armame un conjunto". Si la app no pudo confirmar que la IA está activa (y por lo tanto no mostró el aviso), recomienda en el dispositivo sin enviar nada.

### 22. Sin guardarropa de muestra ni etiqueta "Simulado" (28/11/2026)
- **Decisión:** se eliminan el guardarropa de muestra y la etiqueta "Simulado". La app arranca vacía y el Estudio invita a cargar ropa, primero con "Detectar prendas en una foto". En pantalla solo queda "Próximamente"; lo que funciona no lleva etiqueta. Si la IA no está configurada o no responde, se muestra un mensaje y sigue el camino manual.
- **Motivo:** con la detección de prendas por foto, cargar la ropa propia lleva un minuto, y el guardarropa de muestra ya no aporta. Lo único que seguía simulado era el chat sin IA, que en el despliegue real siempre tiene IA.
- **Reemplaza:** la decisión 8 (ilustraciones de muestra). Las ilustraciones SVG siguen en uso para prendas sin foto. El guardarropa de 13 prendas queda solo como dato de prueba (`testWardrobe.ts`).
- **Costo aceptado:** la demo ya no funciona "desde el primer segundo", como pedía la especificación original. Antes de presentar, conviene cargar algunas prendas en el dispositivo de la demo.

### 23. Detalle de prenda y fotos en recomendaciones con IA (28/11/2026)
- **Decisión:** al tocar una prenda, en el Estudio o en el Guardarropa, se abre su detalle con la foto del usuario, la ilustración y todos sus datos. Desde el Guardarropa también se puede editar.
- **Bug corregido:** el servidor de recomendación recibe las prendas sin la referencia a la foto (por privacidad), así que los conjuntos volvían sin foto y se guardaban así. Ahora `rehydrateGarments` reemplaza cada prenda de la respuesta por la del usuario con el mismo id.
- **Nombre "Ilustración", no "generada con IA":** el dibujo lo hace la app con SVG según el tipo y el color. Claude no genera imágenes; generar una foto con IA requeriría otro servicio pago. Se rotula como lo que es.
- **Motivos de la IA:** las instrucciones ahora prohíben mencionar el puntaje, "las reglas", candidatos o ids, que son internos (en producción aparecía "con puntaje 97").

## V4 (07/12/2026): Estudio con avatar

### 24. El clima pasa a una píldora en el encabezado del Estudio
- **Decisión:** la tarjeta de clima deja de ocupar la parte de arriba del Estudio. En su lugar hay una píldora chica arriba a la derecha (temperatura, lluvia y ciudad) que abre la tarjeta completa en una hoja, con cambio de ciudad y modo manual. El botón "Armame un conjunto" queda fijo abajo en el celular.
- **Motivo:** el equipo quiere que lo primero que se vea sea la pregunta "¿Qué me pongo hoy?" y el conjunto. El clima sigue siendo una entrada clave de las reglas, por eso no se esconde: la píldora siempre muestra el dato que usa la recomendación, y si el pronóstico falló lo marca en color de advertencia.
- **Descartado:** ponerlo en el header general de la app. Ese header aparece en Guardarropa y Compras, donde el clima no aporta, y obligaba a sacar `useWeather` a un estado global.

### 25. Avatar 2D dibujado por la app, no generado con IA
- **Decisión:** el Estudio muestra un avatar plano en SVG que se pone el conjunto. Cada prenda se dibuja según su tipo y su color, con la misma lógica que las ilustraciones del guardarropa. El cuerpo sale de tres medidas (hombros, cintura y cadera), así que cada prenda se ajusta sola a cualquier silueta sin dibujos nuevos. La lógica de capas (`avatarLayers`) y la geometría viven en `src/lib/avatar/`, son puras y tienen tests.
- **Capas:** de atrás hacia adelante: abajo, calzado (las botas tapan el ruedo), arriba, prenda entera y abrigo. Con vestido no se dibujan arriba ni abajo. "Ver sin abrigo" solo cambia la vista; el conjunto y sus motivos no cambian.
- **Motivo:** cuesta cero por uso, funciona sin conexión, no manda fotos de la persona a nadie y es determinista. Claude Haiku no genera imágenes. Un probador virtual con IA generativa necesitaría otro proveedor pago y enviar una foto de la persona, con implicancias de privacidad que el equipo no puede evaluar para este prototipo.
- **Costo aceptado:** el avatar no reproduce estampados ni el corte real de la prenda; muestra tipo y color. Las fotos reales siguen debajo, en "Lo que llevás".
- **Sin cara:** el avatar no tiene rasgos a propósito, para que cualquiera pueda verse en él.
- **Botón principal:** "Armame un conjunto" queda fijo abajo solo mientras es el próximo paso (sin conjunto o con el conjunto desactualizado). Con un conjunto al día, "Probá otra" y "Guardar" pasan al pie del avatar.

### 26. Personalización del avatar sin medidas ni fotos
- **Decisión:** el perfil (y el botón de paleta del avatar) permite elegir tono de piel (5), peinado (4), color de pelo (5) y contextura (3: recta, con curvas, hombros anchos). Se guarda en `localStorage` (`smart-closet:v1:avatar`); "Borrar mis datos" lo vuelve al original. Los cambios se ven al tocarlos, sin botón de guardar.
- **Motivo:** que la persona se reconozca en el avatar sin pedirle medidas ni una foto. Las contexturas son neutras y no se asumen por la ropa que tiene la persona.
- **Reemplaza:** "Avatar con tus medidas" (Próximamente). Con tres contexturas el avatar no usa medidas reales, así que se renombra "Tu avatar" para no prometer de más.
- **Nada sale del dispositivo:** no hace falta aviso previo ni cambiar `copy.about.privacy`.

### 27. Diseño de la prenda (`pattern`) y avatar en Guardados
- **Decisión:** las prendas tienen un campo opcional `pattern` (liso, rayas, cuadros, lunares, estampado). Se elige en el formulario y la IA lo devuelve al catalogar, en la misma llamada. Las ilustraciones y el avatar lo dibujan con un `<pattern>` SVG cuyo trazo es oscuro sobre telas claras y claro sobre telas oscuras. Cada conjunto guardado muestra el avatar con ese conjunto.
- **Costo:** sin llamadas nuevas. El campo suma unos pocos tokens de salida por prenda en `/api/catalog`; el tope diario y las validaciones no cambian.
- **Robustez:** en el esquema de salida el campo es obligatorio, para que el modelo siempre lo complete. Al normalizar, un valor ausente o desconocido no descarta la prenda: queda sin diseño y se dibuja lisa. Las prendas guardadas antes de este cambio no tienen el campo y también se dibujan lisas.
- **Fuera de alcance:** la recomendación no usa el diseño todavía (por ejemplo, evitar rayas con cuadros). Sería una regla nueva con sus tests.

### 28. El avatar recuerda lo que tiene puesto y se puede vestir a mano
- **Decisión:** lo que tiene puesto el avatar se guarda en `localStorage` (`smart-closet:v1:worn`): un id de prenda por lugar, la ocasión, el día y si vino de una recomendación o lo armó la persona. Al volver, el avatar sigue vestido. "Cambiar prendas" abre la ropa por categoría y cada toque viste o desviste; una prenda entera reemplaza arriba y abajo, y al revés. "Guardar" guarda lo que tiene puesto, venga de donde venga, si está completo (calzado y arriba con abajo, o prenda entera).
- **Ids, no copias:** si editás una prenda, el avatar la muestra con los cambios. Si borraste alguna, el conjunto se olvida entero, porque mostrarlo a medias confunde.
- **Motivos solo si corresponden:** el puntaje y "Por qué este conjunto" aparecen solo mientras el avatar tiene puesta exactamente la recomendación actual. Si lo armaste vos o es de otra visita, se muestra de dónde viene y no se inventan motivos.
- **Detalle técnico:** con `cacheComponents`, Next.js no permite `new Date()` durante el prerender de un componente cliente. El Estudio solo lee la fecha cuando hay un conjunto guardado, cosa que nunca pasa en el servidor.
- **Descartado (por ahora):** generar el avatar o vestirlo con IA generativa. Claude no genera imágenes, y hacerlo implicaría otro proveedor pago, mandar una foto de la cara a un tercero (datos biométricos) y aceptar que la prenda generada no se parezca a la real. Queda como visión del producto, a evaluar con proveedores y costos verificados.

## V5 (07/12/2026): la IA siempre decide

### 29. Un solo campo "¿A dónde vas hoy?", la IA elige la ocasión y 2 opciones
- **Decisión:** se sacan los botones de ocasión (Oficina, Casual, Cena, Deporte, Evento formal) y el chat aparte. Queda un solo campo de texto debajo del título; al enviarlo, el avatar se viste. El servidor corre las reglas una vez por ocasión y se queda con hasta 3 conjuntos de cada una (el siguiente cambia al menos dos prendas cuando se puede), 15 en total. Claude Haiku 5.5 recibe esos candidatos con su ocasión, las ocasiones que el guardarropa no puede cubrir, el clima y el texto, y devuelve la ocasión y hasta 2 conjuntos de esa ocasión. Las 2 opciones se ven como miniaturas al costado del avatar; un toque le pone una u otra. Reemplaza a "Probá otra" y al contador "Opción n de m".
- **Motivo:** el equipo quiere que la recomendación sea siempre de la IA y que la persona escriba su plan con sus palabras en lugar de clasificarlo. "Opción 1 de 2" sin forma visible de ver la segunda confundía; ahora las opciones están a la vista.
- **Sin respaldo de reglas:** si la IA no está configurada, no responde, devuelve algo inválido o se llegó al tope diario, la app muestra "No pudimos armar el conjunto" con el motivo y aclara que es un prototipo con uso acotado de la IA. Se puede vestir el avatar a mano. Antes, las reglas respondían solas y la app lo rotulaba; el equipo prefirió que quede claro que la recomendación es de la IA.
- **Validación:** la salida estructurada exige `occasion` dentro de las 5 conocidas. Solo cuentan los candidatos de la ocasión elegida; ids desconocidos, repetidos o de otra ocasión se ignoran, y se toman como máximo 2. Si el texto pide una ocasión que el guardarropa no puede cubrir (por ejemplo, un casamiento sin calzado formal), el modelo la elige sin conjuntos y la app muestra qué falta, como antes.
- **Costo:** sigue siendo una llamada por envío con el mismo tope diario (`RECOMMEND_DAILY_LIMIT`), `max_tokens` 2000 y esfuerzo bajo. El texto de entrada crece poco: cada candidato suma su ocasión y la lista de ocasiones no disponibles. Si ninguna ocasión tiene conjuntos posibles, la app responde sin llamar a la IA (lo que falta se calcula con las reglas, en el servidor, sin costo). El aviso de lo que se envía sigue visible debajo del campo antes de enviar, y la ocasión ya no viaja desde el dispositivo.
- **Campo arriba, no fijo abajo:** se probó el campo fijo al pie, estilo chat, pero en un celular tapaba el avatar y los botones "Cambiar prendas" y "Guardar". Arriba, debajo de la pregunta, no tapa nada y la pregunta y el avatar quedan primero.

