/**
 * Every user-facing string lives here (Spanish, Río de la Plata, voseo).
 * Code stays in English; review all copy in one place.
 */
import type { Reason, RuleViolation } from "@/types/outfit";
import type { ColorId, GarmentCategory, GarmentPattern, Occasion, Warmth } from "@/types/wardrobe";

const lcFirst = (s: string) => (s ? s[0].toLocaleLowerCase("es-AR") + s.slice(1) : s);
const days = (n: number) => (n === 1 ? "1 día" : `${n} días`);

export const occasionLabels: Record<Occasion, string> = {
  office: "Oficina",
  casual: "Casual",
  dinner: "Cena",
  sport: "Deporte",
  formal: "Evento formal",
};

/** Used inside sentences: "para la oficina". */
const occasionInSentence: Record<Occasion, string> = {
  office: "la oficina",
  casual: "un plan casual",
  dinner: "una cena",
  sport: "hacer deporte",
  formal: "un evento formal",
};

export const categoryLabels: Record<GarmentCategory, { singular: string; plural: string }> = {
  top: { singular: "Parte de arriba", plural: "Partes de arriba" },
  bottom: { singular: "Parte de abajo", plural: "Partes de abajo" },
  outerwear: { singular: "Abrigo", plural: "Abrigos" },
  footwear: { singular: "Calzado", plural: "Calzado" },
  onePiece: { singular: "Prenda entera", plural: "Prendas enteras" },
};

export const warmthLabels: Record<Warmth, string> = {
  light: "Liviano",
  medium: "Medio",
  warm: "Abrigado",
};

export const patternLabels: Record<GarmentPattern, string> = {
  solid: "Liso",
  striped: "Rayas",
  checked: "Cuadros",
  dotted: "Lunares",
  print: "Estampado",
};

export const colorLabels: Record<ColorId, string> = {
  black: "Negro",
  white: "Blanco",
  gray: "Gris",
  navy: "Azul marino",
  beige: "Beige",
  camel: "Camel",
  brown: "Marrón",
  denim: "Denim",
  olive: "Verde oliva",
  red: "Rojo",
  burgundy: "Bordó",
  green: "Verde",
  lightBlue: "Celeste",
  yellow: "Amarillo",
  pink: "Rosa",
  orange: "Naranja",
  purple: "Violeta",
};

export const formalityLabels: Record<number, string> = {
  1: "Muy informal",
  2: "Informal",
  3: "Intermedia",
  4: "Formal",
  5: "Muy formal",
};

export function weatherCodeLabel(code: number | undefined): string {
  if (code === undefined) return "";
  if (code === 0) return "Despejado";
  if (code <= 2) return "Algo nublado";
  if (code === 3) return "Nublado";
  if (code === 45 || code === 48) return "Niebla";
  if (code >= 51 && code <= 57) return "Llovizna";
  if (code >= 61 && code <= 67) return "Lluvia";
  if (code >= 71 && code <= 77) return "Nieve";
  if (code >= 80 && code <= 82) return "Chaparrones";
  if (code >= 85 && code <= 86) return "Nevadas";
  if (code >= 95) return "Tormenta";
  return "";
}

export function formatReason(r: Reason): string {
  switch (r.code) {
    case "formalityMatch":
      return `Todas las prendas tienen la formalidad justa para ${occasionInSentence[r.occasion]}.`;
    case "addedOuterwearCold":
      return `Sumamos ${lcFirst(r.garment)} porque a las ${r.hour} h hacen ${r.temperature} °C.`;
    case "addedOuterwearRain":
      return `Sumamos ${lcFirst(r.garment)}: hay ${r.probability} % de probabilidad de lluvia.`;
    case "skippedOuterwearWarm":
      return `No hace falta abrigo: a la mañana ya hay ${r.temperature} °C.`;
    case "lightLayersHeat":
      return `Elegimos algo liviano: a las ${r.hour} h llega a ${r.temperature} °C.`;
    case "warmLayersCold":
      return `Priorizamos una prenda abrigada: a las ${r.hour} h hay ${r.temperature} °C.`;
    case "avoidedNonRainFootwear":
      return `Evitamos ${lcFirst(r.garment)}: hay ${r.probability} % de probabilidad de lluvia.`;
    case "rainFriendlyFootwear":
      return `${r.garment} aguanta la lluvia (${r.probability} % de probabilidad).`;
    case "neutralBase":
      return "Base de colores neutros: combina sin pensarlo.";
    case "accentOnNeutral":
      return `${r.garment} pone el color sobre una base neutra.`;
    case "sameColorFamily":
      return "Los colores son de la misma gama y van bien juntos.";
    case "goodContrast":
      return "Los colores contrastan bien entre sí.";
    case "notWornRecently":
      return "No lo guardaste en los últimos días.";
    case "freeText":
      return r.text;
  }
}

export function formatViolation(v: RuleViolation): string {
  switch (v.rule) {
    case "formality":
      return `${v.garment} no tiene la formalidad ideal para ${occasionInSentence[v.occasion]}.`;
    case "warmth":
      return v.direction === "tooWarm"
        ? `${v.garment} puede darte calor: a las ${v.hour} h hay ${v.temperature} °C.`
        : `${v.garment} puede quedarte liviano: a las ${v.hour} h hay ${v.temperature} °C.`;
    case "outerwear":
      return v.needed === "any"
        ? "Hoy conviene llevar abrigo y no encontramos uno apto para esta ocasión."
        : `Tu abrigo más adecuado puede quedarse corto: a las ${v.hour} h hay ${v.temperature} °C.`;
    case "rain":
      return `${v.garment} no es ideal con ${v.probability} % de probabilidad de lluvia, pero no encontramos otro calzado apto.`;
    case "color":
      return v.kind === "clash"
        ? "Los colores compiten un poco entre sí."
        : "Junta muchos colores a la vez.";
    case "repetition":
      return v.daysAgo === 0
        ? "Ya guardaste este conjunto hoy."
        : `Ya guardaste este conjunto hace ${days(v.daysAgo)}.`;
  }
}

export const copy = {
  appName: "Smart Closet AI",
  tagline: "Tu asistente de estilo para salir a tiempo.",

  nav: {
    studio: "Estudio",
    wardrobe: "Guardarropa",
    saved: "Guardados",
    shopping: "Compras",
  },

  status: {
    working: "Funciona",
    comingSoon: "Próximamente",
  },

  common: {
    cancel: "Cancelar",
    save: "Guardar",
    delete: "Borrar",
    edit: "Editar",
    close: "Cerrar",
    retry: "Reintentar",
    loading: "Cargando…",
  },

  storage: {
    unavailable:
      "Tu navegador no nos deja guardar datos (¿modo incógnito?). Podés usar la app, pero lo que cargues se pierde al cerrar la pestaña.",
    photosUnavailable:
      "No podemos guardar fotos en este navegador. Las vas a ver solo durante esta visita.",
  },

  weather: {
    title: "El clima de hoy",
    loading: "Buscando el clima…",
    now: "Ahora",
    minMax: (min: number, max: number) => `Mín. ${min}° · Máx. ${max}°`,
    rain: (p: number) => `${p} % lluvia`,
    morningAfternoon: (mh: number, mt: number, ah: number, at: number) =>
      `${mh} h: ${mt}° · ${ah} h: ${at}°`,
    currentLocation: "Tu ubicación",
    defaultLocationNote: "Usamos Buenos Aires porque no pudimos acceder a tu ubicación.",
    changeCity: "Cambiar ciudad",
    useMyLocation: "Usar mi ubicación",
    searchPlaceholder: "Buscá tu ciudad",
    searchButton: "Buscar",
    searching: "Buscando…",
    tooShort: "Escribí al menos 2 letras.",
    cityNotFound: (q: string) => `No encontramos "${q}". Probá con otro nombre o sumá el país (por ejemplo, "Rosario, Argentina").`,
    searchFailed: "No pudimos buscar ciudades ahora. Probá de nuevo en un rato.",
    errorTitle: "No pudimos traer el clima",
    errorBody: "Contanos cómo está el día y seguimos igual.",
    manualTitle: "Clima manual",
    manualTemperature: "Temperatura",
    manualRain: "¿Llueve o puede llover?",
    yes: "Sí",
    no: "No",
    manualActive: "Estás usando un clima cargado a mano.",
    backToLive: "Volver al pronóstico",
    setManually: "Cargarlo a mano",
    attribution: "Datos del clima: Open-Meteo.com",
    chip: {
      loading: "Clima…",
      manual: "a mano",
      noForecast: "sin pronóstico",
      open: "Ver el clima de hoy y cambiar la ciudad",
    },
  },

  studio: {
    eyebrow: "Estudio",
    title: "¿Qué me pongo hoy?",
    subtitle: "Elegí la ocasión y armamos un conjunto con tu ropa y el clima del día.",
    occasionLabel: "¿A dónde vas?",
    generate: "Armame un conjunto",
    tryAnother: "Probá otra",
    save: "Guardar",
    saved: "¡Guardado!",
    savedToast: "Guardamos el conjunto en Guardados.",
    share: "Compartir",
    whyTitle: "Por qué este conjunto",
    match: (score: number) => `${score} % de coincidencia`,
    bestEffortTitle: "Ningún conjunto cumple todas las reglas",
    bestEffortBody: "Este es el mejor posible con lo que tenés. Lo que no se cumple:",
    allShown: "Ya viste todas las opciones. Volvemos a la primera.",
    staleHint: "Cambiaste el clima, tu ropa o lo que escribiste. Tocá \"Armame un conjunto\" para actualizar.",
    thinking: "Eligiendo el conjunto…",
    aiConsent:
      "Con IA: al tocar el botón enviamos a Anthropic los datos de tus prendas (sin fotos), el clima, la ocasión y lo que escribas arriba.",
    engineAi: "Elegido con IA",
    fallback: {
      dailyLimit: "Hoy ya usamos todas las recomendaciones con IA. Este conjunto lo armaron las reglas.",
      unavailable: "La IA no respondió. Este conjunto lo armaron las reglas.",
    },
    optionCounter: (n: number, total: number) => `Opción ${n} de ${total}`,
    piecesTitle: "Lo que llevás",
    avatar: {
      region: "Tu avatar",
      hideOuterwear: "Ver sin abrigo",
      showOuterwear: "Ver con abrigo",
      wearing: (names: string[]) => `Tu avatar con ${names.join(", ")}`,
      undressed: "Tu avatar, todavía sin conjunto",
      empty: "Elegí a dónde vas y te vestimos.",
      emptyWardrobe: "Cargá tu ropa y te vestimos con ella.",
      insufficient: "Te faltan prendas para esta ocasión. Mirá abajo qué sumar.",
      manualLabel: "Lo armaste vos",
      todayLabel: "Tu conjunto de hoy",
      lastFrom: (day: string) => `Del ${day}`,
      manualNote: "Lo armaste vos, así que no tiene puntaje ni motivos. Si querés una sugerencia, tocá \"Armame un conjunto\".",
      todayNote: "Es el último conjunto que te sugerimos hoy. Para ver los motivos o más opciones, tocá \"Armame un conjunto\".",
      lastNote: (day: string) => `Es lo que tenías puesto el ${day}. Tocá "Armame un conjunto" para armar el de hoy.`,
    },
    dress: {
      title: "Vestí a tu avatar",
      open: "Cambiar prendas",
      openEmpty: "Elegir las prendas yo",
      done: "Listo",
      ready: "Listo para guardar. Tocá una prenda para cambiarla, o tocala de nuevo para sacarla.",
      incomplete: "Para guardarlo, sumá un calzado y una parte de arriba con una de abajo, o una prenda entera.",
      hint: "Una prenda entera reemplaza a la parte de arriba y a la de abajo.",
    },
    emptyWardrobe: {
      title: "Primero cargá tu ropa",
      body: "Para armarte conjuntos necesitamos al menos una parte de arriba, una de abajo y un calzado. Lo más rápido: sacate una foto frente al espejo y la IA detecta cada prenda.",
    },
    pieceLabels: {
      top: "Arriba",
      bottom: "Abajo",
      onePiece: "Prenda entera",
      outerwear: "Abrigo",
      footwear: "Calzado",
    },
    chat: {
      label: "Contame a dónde vas hoy",
      placeholder: "Contame a dónde vas hoy…",
      send: "Entendido",
      detected: (occasion: string, keyword: string) =>
        `Entendimos "${keyword}": elegimos ${occasion}.`,
      notDetected: "No reconocimos la ocasión. Elegila abajo.",
      aiHint: "Contá el plan con tus palabras: a dónde vas, con quién, si vas a estar afuera. La IA lo tiene en cuenta al elegir.",
      aiDetected: (occasion: string, keyword: string) =>
        `Entendimos "${keyword}": elegimos ${occasion}. El resto lo tenemos en cuenta al armar el conjunto.`,
      aiNoKeyword: "Lo tenemos en cuenta al armar el conjunto. Revisá que la ocasión de abajo sea la correcta.",
      aiUnavailable: "La IA no está disponible en este momento. Elegí la ocasión abajo y armamos el conjunto con las reglas.",
    },
  },

  coldStart: {
    title: "Te faltan prendas para armar un conjunto",
    body: (occasion: string) => `Para ${occasion} necesitamos al menos:`,
    missingItem: (category: string) => `${category} apta para esta ocasión`,
    missingFootwear: "Calzado apto para esta ocasión",
    hint: "También podés tener una prenda entera (como un vestido) en lugar de arriba y abajo.",
    addGarment: "Agregar prendas",
  },

  wardrobe: {
    eyebrow: "Guardarropa",
    title: "Tu ropa",
    sourceMine: "Mi ropa",
    all: "Todo",
    add: "Agregar prenda",
    empty: "Todavía no cargaste prendas.",
    emptyHint: "Agregá al menos una parte de arriba, una de abajo y un calzado para recibir conjuntos.",
    emptyFiltered: "No hay prendas en esta categoría.",
    count: (n: number) => (n === 1 ? "1 prenda" : `${n} prendas`),
    deleteConfirm: (name: string) => `¿Borrar "${name}"? No se puede deshacer.`,
    deleted: "Prenda borrada.",
    rainFriendly: "Apta para lluvia",
    notRainFriendly: "No apta para lluvia",
  },

  garmentForm: {
    addTitle: "Agregar prenda",
    editTitle: "Editar prenda",
    photo: "Foto",
    takePhoto: "Sacar o elegir foto",
    changePhoto: "Cambiar foto",
    removePhoto: "Quitar foto",
    processing: "Optimizando la foto…",
    photoCompressed: (kb: number) => `Foto optimizada (${kb} KB).`,
    photoNotImage: "Ese archivo no es una imagen. Probá con una foto JPG o PNG.",
    photoUnreadable: "No pudimos leer esa foto. Probá con otra (JPG o PNG).",
    aiButton: "Catalogar con IA",
    aiNote: "La IA no está disponible en este momento. Completá los datos a mano.",
    aiChecking: "Revisando si la IA está disponible…",
    aiConsent:
      "Al tocar el botón, la foto se envía a Anthropic (el proveedor de IA) para analizarla. Si aparecés en la foto, también se envía tu imagen; la IA solo describe la ropa y no identifica personas. Nosotros no la guardamos en el servidor.",
    aiMultiple: (n: number) =>
      `Encontramos ${n} prendas en la foto y completamos la principal. Para cargarlas todas juntas, usá "Detectar prendas en una foto" en el Guardarropa.`,
    aiNeedsPhoto: "Primero sacá o elegí una foto.",
    aiWorking: "Analizando la foto…",
    aiDone: "Completamos los datos con IA. Revisalos antes de guardar.",
    aiErrors: {
      disabled: "La IA no está disponible en este momento. Completá los datos a mano.",
      badImage: "No pudimos leer esa foto. Probá con otra o completá los datos a mano.",
      tooLarge: "La foto es demasiado grande para analizarla. Probá con otra.",
      dailyLimit: "Llegamos al límite de fotos analizadas por hoy. Completá los datos a mano o probá mañana.",
      notGarment: "No reconocimos ropa en la foto. Probá con otra foto, con buena luz y la ropa bien a la vista.",
      unavailable: "No pudimos analizar la foto ahora. Completá los datos a mano o probá de nuevo.",
    },
    name: "Nombre",
    namePlaceholder: "Ej.: Camisa blanca de lino",
    nameRequired: "Poné un nombre para reconocerla.",
    category: "Categoría",
    color: "Color principal",
    pattern: "Diseño",
    warmth: "Abrigo",
    formality: "Formalidad",
    occasions: "Ocasiones aptas",
    occasionsRequired: "Elegí al menos una ocasión.",
    rainFriendly: "¿Apta para lluvia?",
    rainHint: "Por ejemplo: cuero, botas de lluvia o campera impermeable.",
    yes: "Sí",
    no: "No",
    save: "Guardar prenda",
    saved: "Prenda guardada.",
    updated: "Cambios guardados.",
  },

  photoImport: {
    open: "Detectar prendas en una foto",
    title: "Detectar prendas en una foto",
    intro:
      "Subí una foto con la ropa puesta (por ejemplo, frente al espejo) o con varias prendas a la vista. La IA detecta cada prenda y vos elegís cuáles agregar.",
    pick: "Sacar o elegir foto",
    change: "Cambiar foto",
    detect: "Detectar prendas",
    detecting: "Buscando prendas en la foto…",
    consent:
      "Al tocar \"Detectar prendas\", la foto se envía a Anthropic (el proveedor de IA) para analizarla. Si aparecés en la foto, también se envía tu imagen; la IA solo describe la ropa y no identifica personas. Nosotros no la guardamos en el servidor.",
    found: (n: number) => (n === 1 ? "Encontramos 1 prenda." : `Encontramos ${n} prendas.`),
    review: "Revisá el nombre y la categoría. El resto lo podés cambiar después desde Editar.",
    include: (name: string) => `Incluir ${name}`,
    name: "Nombre",
    category: "Categoría",
    add: (n: number) => (n === 1 ? "Agregar 1 prenda" : `Agregar ${n} prendas`),
    adding: "Guardando…",
    added: (n: number) => (n === 1 ? "Agregamos 1 prenda a tu ropa." : `Agregamos ${n} prendas a tu ropa.`),
    noPhotoThumb: "Sin recorte: usamos un dibujo de la prenda.",
  },

  garmentDetail: {
    open: (name: string) => `Ver detalle de ${name}`,
    photo: "Tu foto",
    noPhoto: "Esta prenda no tiene foto. Podés agregarle una desde Editar.",
    illustration: "Ilustración",
    illustrationNote: "Dibujo que hace la app según el tipo, el color y el diseño de la prenda.",
    pattern: "Diseño",
    category: "Categoría",
    color: "Color",
    warmth: "Abrigo",
    formality: "Formalidad",
    occasions: "Ocasiones",
    rain: "Lluvia",
    rainYes: "Apta para lluvia",
    rainNo: "No apta para lluvia",
    edit: "Editar prenda",
  },

  saved: {
    eyebrow: "Guardados",
    title: "Tus conjuntos",
    empty: "Todavía no guardaste conjuntos.",
    emptyHint: "Armá uno en el Estudio y tocá \"Guardar\".",
    goToStudio: "Ir al Estudio",
    manualWeather: "clima manual",
    deleted: "Conjunto borrado.",
    deleteLabel: "Borrar conjunto",
  },

  shopping: {
    eyebrow: "Compras",
    title: "Asistente de compras por talle, color y presupuesto",
    lines: [
      "Contanos tu talle, los colores que te quedan bien y cuánto querés gastar.",
      "Te vamos a sugerir prendas que combinen con lo que ya tenés, para comprar menos y mejor.",
    ],
    notify: "Avisame cuando esté",
    notifyToast: "¡Gracias! Esta función todavía no existe; tu interés no se guarda en ningún lado.",
  },

  profile: {
    open: "Perfil y cuenta",
    title: "Tu perfil",
    login: "Iniciar sesión",
    sync: "Sincronizar entre dispositivos",
    avatar: "Tu avatar",
    avatarNote: "Elegí tono de piel, pelo y contextura.",
    loginNote: "Hoy todo queda guardado solo en este navegador.",
    about: "Sobre este prototipo",
    clearData: "Borrar mis datos de este navegador",
    clearConfirm: "¿Borrar todas tus prendas, fotos y conjuntos guardados de este navegador?",
    cleared: "Borramos tus datos de este navegador.",
  },

  avatarEditor: {
    title: "Tu avatar",
    intro: "Elegí cómo se ve. Se guarda solo en este navegador.",
    customize: "Personalizar",
    done: "Listo",
    preview: "Vista previa de tu avatar",
    skin: "Tono de piel",
    hair: "Pelo",
    hairColor: "Color de pelo",
    body: "Contextura",
    skinLabels: { light: "Clara", lightMedium: "Clara media", medium: "Media", tan: "Morena", deep: "Oscura" },
    hairLabels: { short: "Corto", long: "Largo", bun: "Rodete", none: "Rapado" },
    hairColorLabels: { black: "Negro", brown: "Castaño", blond: "Rubio", red: "Colorado", gray: "Canoso" },
    bodyLabels: { straight: "Recta", curvy: "Con curvas", broad: "Hombros anchos" },
  },

  share: {
    toast: "Compartir conjuntos llega en una próxima versión.",
  },

  about: {
    eyebrow: "Sobre este prototipo",
    title: "Qué funciona y qué viene",
    intro:
      "Smart Closet AI V1 es un prototipo de un proyecto de MBA (Product, Technology & Operations 4.0, UCEMA). Cada función está etiquetada con su estado.",
    legendTitle: "Cómo leer las etiquetas",
    noLabel: "Sin etiqueta",
    legend: {
      working: "Funciona de verdad con tus datos. En la app no lleva etiqueta: es lo normal.",
      comingSoon: "Es una idea visible para mostrar hacia dónde va el producto. No hace nada todavía.",
    },
    privacyTitle: "Tus datos",
    privacy:
      "No hay cuentas ni servidores con tus datos: tus prendas, fotos y conjuntos quedan solo en este navegador. Para el clima enviamos tu ubicación aproximada (redondeada a ~1 km) a Open-Meteo a través de nuestro servidor. Si usás \"Catalogar con IA\" o \"Detectar prendas en una foto\", esa foto (con tu imagen, si aparecés) se envía a Anthropic para analizarla; nuestro servidor no la guarda. Los recortes de cada prenda se hacen en tu dispositivo. Para recomendar con IA enviamos a Anthropic los datos de tus prendas (sin fotos), el clima, la ocasión y lo que escribas en el chat.",
    back: "Volver",
    capabilities: [
      { status: "working", name: "Clima del día", detail: "Pronóstico de Open-Meteo según tu ubicación o la ciudad que elijas, con cache de 15 minutos. Se ve arriba a la derecha del Estudio; tocalo para ver el detalle." },
      { status: "working", name: "Buscador de ciudades", detail: "Geocoding de Open-Meteo. Si no damos con tu ubicación, usamos Buenos Aires." },
      { status: "working", name: "Clima manual", detail: "Si el pronóstico falla, cargás temperatura y lluvia a mano y la recomendación sigue andando." },
      { status: "working", name: "Armame un conjunto", detail: "Motor de reglas: formalidad, abrigo según la mañana y la tarde, lluvia, colores y no repetir lo que guardaste esta semana." },
      { status: "working", name: "Recomendación con IA", detail: "Las reglas arman los mejores 15 conjuntos y Claude Haiku 5.5 elige los 3 mejores según lo que contaste, con una explicación en tus palabras. Si la IA falla o se llega al tope diario, deciden las reglas y la app lo avisa." },
      { status: "working", name: "Explicación del conjunto", detail: "Cada sugerencia dice por qué se eligió y qué regla no se cumplió, si hay alguna." },
      { status: "working", name: "Avatar en el Estudio", detail: "Un avatar ilustrado se pone el conjunto sugerido, con los colores de tus prendas. Si lleva abrigo, podés verlo con o sin él. Lo dibuja la app; no usa fotos tuyas ni IA." },
      { status: "working", name: "Vestir el avatar a mano", detail: "Elegís vos cada prenda de tu ropa y el avatar se la pone. Lo podés guardar como cualquier conjunto." },
      { status: "working", name: "El avatar recuerda lo que tiene puesto", detail: "Al volver a la app, el avatar sigue con el último conjunto. Si es de otro día, lo avisa. Se guarda solo en este navegador." },
      { status: "working", name: "Personalizar tu avatar", detail: "Tono de piel, pelo, color de pelo y contextura (recta, con curvas u hombros anchos). Desde el perfil o el botón del avatar. Se guarda solo en este navegador." },
      { status: "working", name: "Probá otra", detail: "Muestra la siguiente mejor opción sin repetir." },
      { status: "working", name: "Guardarropa", detail: "Carga de tu ropa con foto (a mano o detectada con IA), filtros, detalle de cada prenda con su foto y su ilustración, edición y borrado." },
      { status: "working", name: "Conjuntos guardados", detail: "Con fecha, ocasión, clima del día y tu avatar vestido con ese conjunto. Se pueden borrar." },
      { status: "working", name: "Diseño de la prenda", detail: "Liso, rayas, cuadros, lunares o estampado. La IA lo detecta en la foto y el dibujo y el avatar lo muestran." },
      { status: "working", name: "Chat \"Contame a dónde vas\"", detail: "Con IA activada, Claude Haiku 5.5 lee lo que escribís y lo usa para elegir entre los conjuntos que arman las reglas. Además detecta palabras clave para preseleccionar la ocasión." },
      { status: "working", name: "Catalogar con IA", detail: "Claude Haiku 5.5 completa nombre, categoría, color, diseño, abrigo, formalidad, ocasiones y lluvia a partir de la foto. Vos revisás antes de guardar. Tiene un límite diario de fotos para controlar el costo." },
      { status: "working", name: "Detectar prendas en una foto", detail: "Subís una foto con la ropa puesta (por ejemplo, frente al espejo) y la IA detecta cada prenda, con un recorte aproximado de cada una. Elegís cuáles agregar." },

      { status: "comingSoon", name: "Asistente de compras", detail: "Sugerencias por talle, color y presupuesto." },
      { status: "comingSoon", name: "Cuenta y sincronización", detail: "Iniciar sesión y tener tu ropa en todos tus dispositivos." },
      { status: "comingSoon", name: "Compartir conjunto", detail: "Mandar un conjunto por WhatsApp o redes." },
    ] as const,
  },

  footer: {
    about: "Sobre este prototipo",
    project: "Prototipo · MBA UCEMA",
  },
};
