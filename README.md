# 🎮 Gamer Estalin Bot

Bot de WhatsApp en **Node.js (ESM)** hecho con la librería `@yui-bails/yui-bails` (un fork de Baileys). Pensado para el equipo **Las Palomitas** (humor y Free Fire).

Cada comando es **un archivo `.js` dentro de `comandos/`**. El bot los carga solos y el menú se arma solo.

---

## 🤖 PARA IAs Y ASISTENTES: LEE ESTO PRIMERO

Si te piden **crear o modificar un comando**, sigue estas reglas al pie de la letra:

1. Crea **un solo archivo nuevo** en `comandos/nombre.js`. No toques `index.js`, `handler.js`, `lib/loader.js` ni `menu.js`.
2. El archivo debe usar **`export default { ... }`** (módulos ES). **No uses** `module.exports` ni `require`.
3. Debe tener como mínimo **`name`** (texto, en minúsculas, sin espacios ni prefijo) y **`run`** (función `async`). Sin esos dos, el cargador lo salta y avisa con ⚠️ en consola.
4. Agrega siempre **`desc`** (qué hace, corto) y **`category`**. Así sale bien presentado en el menú.
5. **No registres el comando en ningún otro sitio.** Con existir en `comandos/`, ya se carga y aparece en el menú al reiniciar.
6. Los imports son **relativos y con extensión `.js`**: `import config from '../config.js'`.
7. **No pongas el prefijo a mano** (`.`). Usa `config.prefix`.
8. **No instales librerías nuevas** salvo que sea imprescindible. Si lo es, agrégala a `package.json` y avísalo.
9. **Nunca** escribas tokens, claves, números de teléfono ni datos privados en el código.
10. Responde en **español**, con tono divertido y gamer, salvo que pidan otra cosa.

---

## 📁 Estructura

```
.
├── index.js          # Arranque y conexión con WhatsApp (no tocar)
├── handler.js        # Lee mensajes, busca el comando y lo ejecuta (no tocar)
├── config.js         # Ajustes: nombre, prefijo, owner, imagen del menú, enlaces
├── package.json
├── .gitignore        # Protege session/, node_modules/ y .env
├── lib/
│   ├── loader.js     # Carga automática de comandos/*.js (no tocar)
│   └── datos.js      # Listas de contenido: chistes, retos, trivias, frases, ideas
└── comandos/         # ⭐ AQUÍ VIVEN LOS COMANDOS
    ├── menu.js       # Menú automático con caja, imagen y botones
    ├── ping.js
    ├── chiste.js
    └── ... un archivo por comando
```

**Nunca subas a GitHub** la carpeta `session/` (es la sesión de WhatsApp del bot) ni `.env`.

---

## 🧩 Contrato de un comando

```js
export default {
  name: 'ejemplo',          // OBLIGATORIO. Se escribe como  .ejemplo
  alias: ['ej', 'demo'],    // opcional. Otros nombres que activan el mismo comando
  desc: 'Qué hace',         // recomendado. Sale en el menú
  category: 'Diversión',    // recomendado. Agrupa en el menú
  owner: false,             // opcional. true = solo lo puede usar el owner
  hidden: false,            // opcional. true = no sale en el menú (comandos internos)
  async run(ctx) {          // OBLIGATORIO
    // lógica del comando
  }
}
```

### Categorías

Usa una de estas, o crea una nueva (el menú la agrupa sola):

| Categoría | Uso |
|---|---|
| `General` | Cosas básicas del bot (ping, info, menú) |
| `Diversión` | Chistes, retos, frases |
| `Juegos` | Trivia, dados, piedra-papel-tijera |
| `Utilidad` | Calculadora, hora, elegir |
| `Owner` | Se asigna sola si pones `owner: true` |

---

## 📦 Qué recibe `run(ctx)`

`run` recibe **un solo objeto**. Usa solo lo que necesites con desestructuración:

| Campo | Tipo | Qué es |
|---|---|---|
| `sock` | objeto | Conexión de WhatsApp. Sirve para enviar mensajes con `sock.sendMessage(...)` |
| `m` | objeto | El mensaje original completo. Se usa para citar/responder |
| `chat` | texto | Id del chat donde llegó el mensaje (grupo o privado) |
| `sender` | texto | Id de quien lo escribió |
| `isOwner` | booleano | `true` si quien escribe es el owner |
| `args` | lista | Palabras después del comando. `.dado 20` → `['20']` |
| `text` | texto | Todo lo escrito después del comando, unido. `.bola hola mundo` → `'hola mundo'` |
| `commands` | lista | Todos los comandos cargados (lo usa el menú) |
| `reply(texto)` | función | Responde con un texto citando el mensaje. **Es lo más fácil y lo más usado** |

Cómo saber si estás en un grupo: `chat.endsWith('@g.us')`.

---

## ✍️ Plantillas listas para copiar

### 1. Comando simple (solo responde texto)

```js
export default {
  name: 'saludo',
  desc: 'Saluda al usuario',
  category: 'General',
  async run({ reply }) {
    await reply('👋 ¡Hola, jugador! Soy el bot de Las Palomitas 🍿')
  }
}
```

### 2. Comando con argumentos

```js
export default {
  name: 'doble',
  desc: 'Multiplica un número por 2: .doble 5',
  category: 'Utilidad',
  async run({ args, reply }) {
    const n = parseFloat(args[0])
    if (Number.isNaN(n)) return reply('🔢 Escribe un número. Ejemplo: .doble 5')
    await reply(`✖️ ${n} x 2 = *${n * 2}*`)
  }
}
```

Siempre valida los argumentos y, si faltan, responde **con un ejemplo de uso**.

### 3. Comando que usa contenido de `lib/datos.js`

Agrega la lista nueva en `lib/datos.js` (con `export const`) y úsala:

```js
import { azar, chistes } from '../lib/datos.js'

export default {
  name: 'chiste',
  desc: 'Un chiste de gamers',
  category: 'Diversión',
  async run({ reply }) {
    await reply(`😂 *CHISTE*\n\n${azar(chistes)}`)
  }
}
```

`azar(lista)` devuelve un elemento al azar de cualquier lista.

### 4. Comando solo para el owner

```js
export default {
  name: 'anuncio',
  desc: 'Repite un anuncio (solo owner)',
  category: 'Owner',
  owner: true,
  async run({ text, reply }) {
    await reply(text || 'Escribe el anuncio después del comando.')
  }
}
```

Con `owner: true`, el `handler` ya bloquea a los demás. No hace falta revisar `isOwner` dentro.

### 5. Comando con imagen

```js
export default {
  name: 'foto',
  desc: 'Envía una imagen',
  category: 'Diversión',
  async run({ sock, chat, m }) {
    await sock.sendMessage(
      chat,
      { image: { url: 'https://ejemplo.com/imagen.jpg' }, caption: '🍿 Palomitas' },
      { quoted: m }
    )
  }
}
```

### 6. Comando con botones

```js
import config from '../config.js'

export default {
  name: 'elige',
  desc: 'Muestra botones para elegir',
  category: 'Juegos',
  async run({ sock, chat, m, reply }) {
    const p = config.prefix
    try {
      await sock.sendMessage(
        chat,
        {
          text: '¿Qué quieres hacer?',
          footer: 'Toca un botón',
          buttons: [
            { text: '😂 Chiste', id: `${p}chiste` },
            { text: '🎯 Reto', id: `${p}reto` },
            { text: '📺 Canal', url: config.links.youtube }
          ]
        },
        { quoted: m }
      )
    } catch {
      // Si los botones fallan en algún celular, responde en texto
      await reply(`¿Qué quieres hacer?\n${p}chiste\n${p}reto`)
    }
  }
}
```

**Reglas de los botones:**

- El **`id` de un botón de respuesta debe ser un comando completo con prefijo**: `` `${config.prefix}chiste` ``. Al tocarlo, el bot lo ejecuta como si el usuario lo hubiera escrito.
- Un botón con **`url`** abre un enlace y no ejecuta nada.
- Un **desplegable** se hace con `{ text: 'Ver', sections: [{ title: 'Grupo', rows: [{ title, description, id }] }] }`. Máximo unas **10 filas** en total.
- **Siempre pon un `catch` que responda en texto**, porque los botones pueden fallar en algunos teléfonos.
- Si el botón lleva a un **comando interno que no debe salir en el menú**, ponle `hidden: true` (ejemplo: `comandos/resp.js`, que recibe las respuestas de `.trivia`).

---

## 🔁 Cómo se ejecuta un mensaje

1. Llega un mensaje. `handler.js` comprueba que empiece con el prefijo (`.` por defecto).
2. Separa el nombre y los argumentos: `.dado 20` → nombre `dado`, args `['20']`.
3. Busca el comando por `name` o `alias`. Si no existe, lo ignora en silencio.
4. Si es `owner: true` y quien escribe no es el owner, responde que es solo del owner.
5. Aplica una espera de **3 segundos por persona y por comando** (el owner no la tiene).
6. Ejecuta `run(ctx)`. Si lanza un error, se muestra en consola y el bot **no se cae**.

---

## ⚙️ Configuración (`config.js`)

| Campo | Para qué sirve |
|---|---|
| `botName` | Nombre que sale en el menú |
| `prefix` | Prefijo de los comandos (por defecto `.`; se cambia con la variable `PREFIX`) |
| `owner` | `{ name, number }`: dueño del bot, con número sin `+` y con código de país |
| `cooldownMs` | Espera entre usos del mismo comando por persona |
| `menuImage` | Enlace directo a la imagen del menú (vacío = menú sin imagen) |
| `links` | Enlaces de TikTok y YouTube para el comando `.canales` |
| `timezone` | Zona horaria para `.hora` (ejemplo: `America/Lima`) |

---

## ▶️ Instalar y ejecutar

Necesitas **Node.js 20 o superior**.

```bash
npm install
node index.js
```

Al primer arranque el bot pregunta cómo vincular el WhatsApp:

1. **QR**: se escanea en *WhatsApp > Dispositivos vinculados*.
2. **Código de 8 dígitos**: pide el número del bot y muestra un código para ponerlo en *Vincular con número de teléfono*.

Variables opcionales en un archivo `.env`:

```
PREFIX=.
LINK_METHOD=code      # qr o code
BOT_NUMBER=5191234567 # solo si LINK_METHOD=code
```

Para que se reinicie solo cuando cambien los archivos:

```bash
node --watch index.js
```

El cargador lee `comandos/` **al arrancar**. Si agregas un comando, hay que reiniciar el bot (o usar `--watch`).

---

## ✅ Lista de comprobación antes de dar un comando por terminado

- [ ] Está en `comandos/` y termina en `.js`.
- [ ] Usa `export default { ... }`.
- [ ] Tiene `name` en minúsculas y `async run`.
- [ ] Tiene `desc` y `category`.
- [ ] No choca con el nombre o alias de otro comando existente.
- [ ] Usa `config.prefix` en vez de escribir `.` a mano.
- [ ] Valida los argumentos y da un ejemplo si faltan.
- [ ] Si usa botones, tiene un `catch` con respuesta en texto.
- [ ] No tiene tokens, claves ni teléfonos escritos.
- [ ] Las rutas de importación son relativas y con `.js`.

---

## ❌ Errores comunes

| Error | Solución |
|---|---|
| El comando no aparece en el menú | Revisa que esté en `comandos/`, que use `export default` y que tenga `name` y `run`. Reinicia el bot y mira la consola: avisa con ⚠️ |
| `require is not defined` | Cambia `require` por `import` (el proyecto es ESM) |
| `Cannot find module` | Falta `.js` al final del import o la ruta relativa está mal |
| Un botón no hace nada | Su `id` no empieza con el prefijo o apunta a un comando que no existe |
| Pasa nada al enviar el comando | El prefijo no coincide, o el mensaje se mandó antes de la espera de 3 segundos |

---

## 🔒 Seguridad

- No subas `session/`, `.env` ni tokens. El `.gitignore` ya los excluye.
- Los comandos de utilidad (como `.calcular`) deben **validar la entrada** antes de usarla. Nunca ejecutes texto del usuario como código sin filtrarlo.
- Para comandos que modifiquen o borren algo, usa `owner: true`.

---

Hecho con cariño por **Las Palomitas** 🍿