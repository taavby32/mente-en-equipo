# Mente en Equipo

Juego web cooperativo para ejercitar cinco áreas cognitivas en equipo. Funciona en el celular y en la computadora, se puede jugar en un solo dispositivo (offline), en salas online con varios jugadores y en un **Torneo relámpago** 1 contra 1.

Hecho sin fines de lucro y con mucho cariño por **taavby32** (taav, abreviación de mi nombre completo), estudiante de psicología de 3.er ciclo.

> **Aviso:** es un juego recreativo y educativo. No es una prueba psicológica y no reemplaza una evaluación profesional.

Este README explica **todo**: qué hace cada archivo, cómo correrlo en tu computadora, cómo publicarlo gratis en Render y cómo cambiarlo para crear algo propio. Si sigues los pasos en orden, no debería faltarte nada.

---

## Índice

1. [Qué es y qué incluye](#1-qué-es-y-qué-incluye)
2. [Tecnologías](#2-tecnologías)
3. [Estructura del proyecto](#3-estructura-del-proyecto)
4. [Correrlo en tu computadora](#4-correrlo-en-tu-computadora)
5. [Publicarlo en Render (gratis)](#5-publicarlo-en-render-gratis)
6. [Cómo funciona el juego](#6-cómo-funciona-el-juego)
7. [Torneo relámpago](#7-torneo-relámpago)
8. [Sonido y música](#8-sonido-y-música)
9. [Fondos, logo e ícono de la pestaña](#9-fondos-logo-e-ícono-de-la-pestaña)
10. [Personalizarlo: guía práctica](#10-personalizarlo-guía-práctica)
11. [Referencia del servidor (eventos Socket.IO)](#11-referencia-del-servidor-eventos-socketio)
12. [Datos que se guardan](#12-datos-que-se-guardan)
13. [Límites conocidos](#13-límites-conocidos)
14. [Problemas frecuentes](#14-problemas-frecuentes)
15. [Créditos y licencia](#15-créditos-y-licencia)
16. [Créditos de música y efectos de sonido](#16-créditos-de-música-y-efectos-de-sonido)

---

## 1. Qué es y qué incluye

**Las cinco áreas (un reto por cada una):**

| Área | Qué se hace |
|---|---|
| Memoria | Memoriza y repite el orden. |
| Atención | Encuentra el elemento diferente. |
| Lenguaje | Ordena las letras y forma la palabra. |
| Orientación | Sigue las flechas en el mapa. |
| Funciones ejecutivas | Controla el impulso: ignora lo que dice la palabra. |

**Modos de juego:**

- **Offline:** todo el equipo juega en el mismo dispositivo y suma puntos en un solo marcador.
- **Online (Equipo):** salas con código de 4 letras, hasta 6 jugadores, cada uno en su dispositivo. Se juega por turnos y los puntos son del equipo.
- **Online (Torneo relámpago):** 4 o 5 jugadores, semifinales, final y repechaje, 1 contra 1.

**Extras:**

- Cuentas simples guardadas en el propio dispositivo, o ingreso como invitado.
- Pasaporte de bienvenida con sello animado.
- Personaje (cerebrito) que dice frases al azar con datos curiosos.
- Sección "Palabras del creador".
- Música en la pantalla de inicio de sesión, efectos de sonido personalizables y botones para silenciar.
- Medallas por puntos del equipo y cofres de bonificación.
- Respeta la opción de "reducir movimiento" del sistema y usa etiquetas de accesibilidad en los botones de sonido.

---

## 2. Tecnologías

- **Servidor:** Node.js 18 o superior, Express 4 y Socket.IO 4.
- **Cliente:** un solo archivo `index.html` con HTML, CSS y JavaScript puro. No usa frameworks ni paso de compilación (nada de React, webpack, etc.).
- **Audio:** Web Audio API (sonidos sintetizados por defecto) y archivos `.mp3` opcionales.
- **Base de datos:** ninguna. Todo vive en memoria del servidor (salas) o en el navegador (cuentas y ajustes).

Dependencias del `package.json`:

```json
{
  "name": "mente-en-equipo",
  "version": "1.0.0",
  "private": true,
  "scripts": { "start": "node server.js" },
  "engines": { "node": ">=18" },
  "dependencies": { "express": "^4.19.2", "socket.io": "^4.7.5" }
}
```

---

## 3. Estructura del proyecto

```
mente-en-equipo/
├── server.js              ← servidor: entrega la web y maneja las salas online y el torneo
├── package.json           ← dependencias y comando de inicio
├── README.md              ← este archivo
└── public/                ← TODO lo que el navegador descarga
    ├── index.html         ← toda la página (HTML + CSS + JS)
    ├── logo.png           ← ícono de la pestaña (512×512, fondo transparente)
    │
    ├── musica-login.mp3   ← música de la pantalla de inicio de sesión
    ├── click.mp3          ← sonido de botones normales
    ├── fade.mp3           ← sonido de los botones grandes del menú y del pasaporte
    ├── stamp.mp3          ← sonido del sello del pasaporte
    │
    ├── fondo.jpg          ← fondo del menú (imagen)
    ├── fondo.mp4          ← fondo del menú (video)
    ├── fondo-login.jpg    ← fondo del login (imagen)
    ├── fondo-login.mp4    ← fondo del login (video)
    ├── fondo-offline.jpg  ← fondo de la pantalla de preparar partida offline
    ├── fondo-online.jpg   ← fondo de las pantallas online
    └── fondo-pasaporte.jpg← fondo del pasaporte
```

**Regla clave:** `server.js` publica la carpeta `public/`. Todo archivo que la web use (imágenes, videos, audios) debe estar **dentro de `public/`**, y se llama por su nombre sin subcarpeta (por ejemplo `click.mp3`, no `sonidos/click.mp3`).

> Los fondos (`fondo*.jpg` y `fondo*.mp4`) **no vienen incluidos con el código**: son del autor. Si no los pones, la página funciona igual, solo que sin fondo. Usa los tuyos o imágenes con licencia libre.

**Sonidos opcionales** (si no existen, suena el efecto sintetizado por defecto): `ok.mp3`, `low.mp3`, `chest.mp3`, `medal.mp3`, `win.mp3`, `adv.mp3`, `elim.mp3` y `musica.mp3`. Más detalles en la [sección 8](#8-sonido-y-música).

---

## 4. Correrlo en tu computadora

### Requisitos

- [Node.js](https://nodejs.org) versión 18 o superior. Comprueba con:
  ```bash
  node -v
  ```
- Un navegador moderno (Chrome, Edge, Firefox o Safari).

### Pasos

1. Descarga o clona el proyecto:
   ```bash
   git clone https://github.com/taavby32/mente-en-equipo.git
   cd mente-en-equipo
   ```
2. Instala las dependencias (crea la carpeta `node_modules`, **no la subas a GitHub**):
   ```bash
   npm install
   ```
3. Inicia el servidor:
   ```bash
   npm start
   ```
4. Abre **http://localhost:3000** en el navegador.

Debe aparecer en la consola: `Mente en Equipo en http://localhost:3000`.

### Probar el modo online y el torneo

- Abre **varias pestañas** del mismo navegador. Cada pestaña tiene su propia identidad de jugador, así que sirve para simular jugadores distintos.
- Crea la sala en una pestaña y únete con el código de 4 letras desde las demás.
- Para probar el torneo necesitas **4 o 5 pestañas** dentro de la misma sala.
- Para jugar desde otros dispositivos en la misma red WiFi, abre `http://IP-DE-TU-PC:3000` (por ejemplo `http://192.168.1.20:3000`).

### Cambiar el puerto

El servidor usa la variable de entorno `PORT` (por defecto, 3000):

```bash
PORT=4000 npm start          # Mac / Linux
set PORT=4000 && npm start   # Windows (cmd)
```

### Archivo `.gitignore` recomendado

Crea un archivo llamado `.gitignore` en la raíz con esto:

```
node_modules/
.DS_Store
```

---

## 5. Publicarlo en Render (gratis)

### Paso 1: sube el proyecto a GitHub

Sube **el contenido** de la carpeta del proyecto, no una carpeta que lo envuelva. En la raíz del repositorio deben verse directamente `server.js`, `package.json` y la carpeta `public`.

Con git:

```bash
git add .
git commit -m "Primera versión"
git push
```

Con la web de GitHub: **Add file → Upload files**, y arrastra `server.js`, `package.json` y la carpeta `public`.

### Paso 2: crea el servicio en Render

1. Entra a [render.com](https://render.com) y crea una cuenta (puedes usar GitHub).
2. Pulsa **New → Web Service**.
3. Conecta tu repositorio.
4. Rellena así:

| Campo | Valor |
|---|---|
| Language / Runtime | `Node` |
| Branch | `main` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | `Free` |

5. Pulsa **Create Web Service** y espera unos minutos. Cuando diga **Live**, tu página estará en una dirección tipo `https://tu-proyecto.onrender.com`.

No hace falta configurar el puerto: Render pone la variable `PORT` automáticamente y el servidor ya la lee.

### Paso 3: actualizar la web después

Cada vez que hagas `git push` (o subas archivos nuevos en GitHub), Render vuelve a desplegar solo. Si no lo hace, entra al servicio y usa **Manual Deploy → Deploy latest commit**.

Después de actualizar, abre la página con **Ctrl + F5** (o **Cmd + Shift + R** en Mac) para que el navegador no use la versión vieja guardada en caché. Esto también aplica para ver un logo o ícono nuevo en la pestaña.

### Cosas del plan gratuito que debes saber

- Si nadie entra durante un rato, el servicio se **duerme**. La primera visita después tarda en cargar, a veces cerca de un minuto.
- Si el servicio se reinicia, **se pierden las salas y torneos activos**, porque viven en memoria.

---

## 6. Cómo funciona el juego

### Tablero y puntos

- El tablero tiene **15 casillas** (`N = 15`).
- Las casillas **5 y 10** son **cofres** que dan **10 puntos** fijos.
- En las demás casillas hay un reto. El área del reto sale de la posición: casilla `% 5` (Memoria, Atención, Lenguaje, Orientación, Funciones ejecutivas).
- Cada reto devuelve una proporción de acierto entre 0 y 1. Los puntos son `BASE[nivel] × proporción`, redondeados.

| Nivel | Puntos máximos por reto (`BASE`) |
|---|---|
| Fácil | 10 |
| Medio | 20 |
| Difícil | 30 |

- **Medallas:** se desbloquean cuando el equipo supera el 40 %, el 65 % y el 85 % del puntaje máximo posible (`FRAC = [0.4, 0.65, 0.85]`). El máximo es `(15 − 2) × BASE + 2 × 10`.

### Dónde se calcula cada cosa

- **Offline:** todo se calcula en el navegador (`index.html`).
- **Online:** el **servidor calcula los puntos**. El cliente solo reporta qué proporción acertó el reto (`r`) y el servidor valida que sea el turno de ese jugador y que solo se reporte una vez por turno.

### Cuentas

- Las cuentas se guardan **solo en el navegador del dispositivo** (`localStorage`). No hay servidor de cuentas ni contraseñas reales. Sirve para identificarse y personalizar el pasaporte, **no es un sistema seguro**.
- También se puede entrar como **invitado**.
- Si necesitas cuentas reales, tendrás que agregar una base de datos y autenticación.

### Pantallas principales (funciones del cliente)

| Función | Qué muestra |
|---|---|
| `login()` | Pantalla de inicio de sesión / registro / invitado |
| `welcome()` | Pasaporte con sello animado |
| `home()` y `home2()` | Menú de inicio (Online, Offline, Palabras del creador, Salir) |
| `setup()` | Preparar partida offline |
| `online()` y `onlineMenu()` | Crear o unirse a una sala |
| `lobbyView()` | Sala de espera |
| `board()` | Tablero de juego |
| `thanksView()` | Palabras del creador |
| `tnRender()` y relacionadas | Pantallas del torneo |

---

## 7. Torneo relámpago

Se elige al **crear la sala** (selector Equipo / Torneo relámpago). Necesita **4 o 5 jugadores**; con otra cantidad el servidor no deja empezar.

### Cómo se arman las llaves

El sorteo es aleatorio. Con 4 jugadores:

- **Semifinal 1** y **Semifinal 2**.
- Los ganadores juegan la **Final**.
- Los perdedores juegan el **Duelo por el 3.er puesto**.

Con 5 jugadores, uno queda de **reserva** (no juega las semifinales) y:

- El ganador del **Repechaje** (entre los dos perdedores de semifinal) juega contra la reserva el **Duelo por el 3.er puesto**.
- Puestos: 1.º y 2.º por la final, 3.º y 4.º por el duelo, 5.º el perdedor del repechaje.

### Cómo se juega un partido

- Son **5 retos**, uno de cada área, en orden aleatorio. Los dos rivales juegan el mismo tipo de reto, cada uno en su dispositivo (el contenido de cada reto es distinto para cada jugador).
- Gana quien sume más puntos. Si hay empate, se agrega **un reto de desempate** (de un área al azar) y se repite hasta que alguien gane.
- Antes de cada partido, los dos jugadores deben tocar **¡Listo!**. Mientras el rival no lo haga, se muestra "Esperando al rival…".
- Cada partido termina con una pantalla animada: avance (rebote) o eliminación (sacudida y caída).
- Al final se muestra el podio.

### Abandonos y desconexiones

Si un jugador sale o se desconecta más de **20 segundos**, pierde su partido y el rival avanza.

### Estructura de datos (servidor)

El torneo se guarda en `room.tn` con esta forma:

```js
{
  names:   { idJugador: 'Nombre' },
  five:    true | false,            // hay reserva
  reserve: 'idJugador' | null,
  matches: { S1, S2, F, R, T? },    // T solo existe con 5 jugadores
  order:   ['S1','S2','F','R','T'],
  places:  [ids en orden de puesto],
  done:    true | false,
  draw:    timestamp del sorteo
}
```

Cada partido (`match`) tiene: `id`, `label`, `p` (los dos jugadores), `state` (`wait` | `ready` | `play` | `done`), `ready`, `seq` (orden de áreas), `res` (resultados por jugador), `score`, `win`, `lose` y `forfeit`.

---

## 8. Sonido y música

Hay dos botones flotantes abajo a la derecha: **🎵 música** y **🔊 efectos**. La elección se recuerda en el navegador.

### Archivos

Todos van en `public/`, en formato `.mp3`:

| Archivo | Cuándo suena |
|---|---|
| `musica-login.mp3` | En bucle mientras se ve la pantalla de inicio de sesión. Entra y sale con un fundido suave. |
| `click.mp3` | Al tocar botones normales. |
| `fade.mp3` | Al tocar los botones grandes del menú (Online, Offline, Palabras del creador, Salir, Volver) y al cerrar el pasaporte. |
| `stamp.mp3` | En el momento del sello del pasaporte. |
| `ok.mp3` | Respuesta correcta (opcional). |
| `low.mp3` | Respuesta fallida (opcional). |
| `chest.mp3` | Cofre (opcional). |
| `medal.mp3` | Medalla desbloqueada (opcional). |
| `win.mp3` | Final de la partida (opcional). |
| `adv.mp3` | Torneo: avanzas o eres campeón (opcional). |
| `elim.mp3` | Torneo: eliminado (opcional). |
| `musica.mp3` | Música para el resto de pantallas (opcional; si no existe, no suena nada ahí). |

**Si falta algún archivo opcional**, la página usa el sonido sintetizado que trae de fábrica, sin errores. Si falta `musica.mp3`, el botón 🎵 se oculta fuera del login.

### Reglas de comportamiento

- Los navegadores **no permiten sonido hasta que la persona toca la pantalla**. Por eso la música del login empieza con el primer toque.
- **Durante el juego** (cuando se ve el marcador de puntos arriba) los botones **no hacen clic**, para que no moleste. Siguen sonando los efectos de acierto y error.
- La música se pausa cuando la pestaña no está visible.
- El volumen de la música está en 35 % (constante `VOL` en el código).

### Cambiar o agregar sonidos

- Para **cambiar un sonido**, reemplaza el archivo conservando el nombre.
- Para **cambiar qué sonido va en cada botón**, busca en `index.html` la línea que contiene `classList.contains('pm')?'fade':'click'`. Ahí se decide si un botón suena `fade` o `click`.
- Para **agregar un nombre nuevo** de efecto, añádelo a la lista `CF` (en el bloque de sonido, cerca del final del `<script>`) y llama a `snd('nombre')` donde lo quieras.
- Para **cambiar la canción del login**, reemplaza `musica-login.mp3` (o cambia su nombre en el objeto `TR`).

### Recomendaciones de audio

- Efectos cortos (menos de 2 segundos) y livianos.
- Música comprimida: una canción de 3 minutos a 128–192 kbps pesa 3–4 MB. Más pesada tarda en cargar en el celular.
- Usa audios **propios o con licencia libre** (por ejemplo, sitios de sonidos y música libres de regalías). No subas música con derechos de autor sin permiso.

---

## 9. Fondos, logo e ícono de la pestaña

### Fondos

- Hay fondos con imagen (`.jpg`) y con video (`.mp4`). El video se carga encima de la imagen cuando el navegador lo permite.
- Si la persona tiene activada la opción de **reducir movimiento** en su sistema, los videos no se reproducen y se queda la imagen.
- Consejos: videos cortos y sin sonido, comprimidos (idealmente menos de 5 MB), e imágenes `.jpg` optimizadas.
- Los nombres exactos que busca el código son los de la [sección 3](#3-estructura-del-proyecto). Puedes cambiarlos buscando el nombre viejo en `index.html` y reemplazándolo por el nuevo.

### Logo e ícono de la pestaña

En el `<head>` de `index.html` hay:

```html
<link rel="icon" type="image/png" href="logo.png">
<link rel="apple-touch-icon" href="logo.png">
```

Para usar tu propio logo:

1. Crea una imagen **cuadrada** en PNG (512 × 512 es lo ideal), con fondo transparente si quieres.
2. Guárdala como `public/logo.png`.
3. Sube los cambios y abre con **Ctrl + F5**.

Si tu logo es muy ancho, recórtalo a su contenido y déjale poco margen, porque en la pestaña se ve de 16 píxeles y los detalles se pierden.

### Colores

Los colores están como variables CSS en el bloque `:root{...}` al inicio de `<style>`:

| Variable | Uso |
|---|---|
| `--bg`, `--fg`, `--card` | Fondo, texto y tarjetas |
| `--mut`, `--ln` | Texto secundario y líneas |
| `--ac` | Color de los botones principales |
| `--fo` | Color del foco (al navegar con teclado) |
| `--c0` a `--c4` | Color de cada una de las cinco áreas |

Cambiando esos valores cambias toda la apariencia sin tocar nada más. También hay una versión para modo oscuro dentro de `@media (prefers-color-scheme: dark)`.

---

## 10. Personalizarlo: guía práctica

Todo lo siguiente se hace en `public/index.html`, usando buscar (Ctrl + F) para encontrar el texto.

### Cambiar el nombre del proyecto

Busca `Mente en Equipo` y reemplázalo (aparece en el título, el pasaporte y otros textos). Cambia también `"name"` en `package.json`.

### Cambiar el pie de página

Busca `Hecho con amor por` y pon tu nombre o usuario.

### Cambiar las frases del personaje

Busca `const MSG=[`. Es una lista de textos entre comillas simples separados por comas. Agrega, quita o cambia frases. La primera es el saludo inicial; las demás salen al azar. Cada ~9 segundos el personaje salta y cambia de frase (el `9000` está en milisegundos, cerca del final del archivo).

### Cambiar "Palabras del creador"

Busca `function thanksView()`. Cada párrafo es una línea `mk(c,'p','','texto')`. Edita los textos, borra líneas o agrega otras con el mismo formato. El enlace de GitHub está en la línea que contiene `github.com/taavby32`: cámbialo por el tuyo.

### Cambiar el menú de inicio

Busca `['Online',()=>online()]`. Cada botón es `['Texto',()=>funcion()]`. Puedes quitar, renombrar o agregar botones.

### Cambiar los retos

Cada reto es una función con esta forma:

```js
function miReto(nivel, contenedor, terminar) {
  // 1. dibuja el reto dentro de `contenedor` (un elemento del DOM)
  // 2. cuando la persona termine, llama a terminar(proporcion)
  //    proporcion es un número de 0 a 1 (0 = nada, 1 = perfecto)
}
```

La lista `const CH=[mem,att,len,ori,eje]` enlaza cada área con su función, y `const AR=[...]` tiene el nombre, el emoji y la descripción de cada área. Para **reemplazar el contenido** de un área, cambia su función en `CH` y su entrada en `AR`.

### Agregar o quitar áreas

El número **5** (cinco áreas) está repetido en varios lugares. Si cambias la cantidad, busca y ajusta:

- En `index.html`: la lista `AR`, la lista `CH`, el cálculo `% 5` de la casilla, y las estadísticas por área.
- En `server.js`: `r.pos % 5`, el arreglo de estadísticas `[0,1,2,3,4]`, el orden `shuffle([0,1,2,3,4])` y `Math.random() * 5` del desempate.

Haz estos cambios con calma y prueba el juego completo después.

### Cambiar el tamaño del tablero, cofres, puntos o medallas

En `server.js` (arriba del todo):

```js
const N = 15, CHEST = [5, 10], BASE = [10, 20, 30], FRAC = [.4, .65, .85], MAX_PLAYERS = 6;
```

- `N`: cantidad de casillas.
- `CHEST`: posiciones de los cofres.
- `BASE`: puntos máximos por reto en cada nivel.
- `FRAC`: porcentajes para las medallas.
- `MAX_PLAYERS`: máximo de jugadores por sala de equipo.

**Importante:** en `index.html` existen las mismas constantes (`N`, `CHEST`, `BASE`) para el modo offline. **Mantén ambos archivos con los mismos valores.**

### Cambiar la cantidad de jugadores del torneo

Está fijado en 4 o 5. Las validaciones están en `server.js` (`n < 4 || n > 5` y el límite de 5 al unirse). Cambiar a otras cantidades implica rediseñar las llaves en `startTorneo` y `linkTn`.

### Cambiar el tiempo de espera por desconexión

En `server.js`, busca `20000` (20 segundos de gracia en partida y torneo) y `30000` (30 segundos en la sala de espera). Las salas inactivas por más de una hora (`3600000`) se borran.

### Crear tu propia versión paso a paso

1. Haz una copia del repositorio (fork o descarga).
2. Corre el proyecto en local ([sección 4](#4-correrlo-en-tu-computadora)).
3. Cambia primero lo fácil: textos, colores, logo y fondos.
4. Cambia los sonidos y la música.
5. Edita las áreas y los retos.
6. Prueba el modo online con varias pestañas.
7. Publica en Render ([sección 5](#5-publicarlo-en-render-gratis)).

---

## 11. Referencia del servidor (eventos Socket.IO)

El cliente se conecta con un identificador propio de la pestaña (`auth: { pid }`, guardado en `sessionStorage` bajo `mee_pid`). Eso permite reconectarse a la sala si se corta el internet un momento.

### Eventos que envía el cliente

| Evento | Datos | Qué hace |
|---|---|---|
| `room:create` | `{ name, lv, mode }` | Crea una sala. `mode` es `'team'` o `'torneo'`; `lv` es 0, 1 o 2. Responde con el código. |
| `room:join` | `{ code, name }` | Entra a una sala que aún está en la sala de espera. |
| `room:rejoin` | `{ code }` | Reconecta a un jugador que ya estaba en la sala. |
| `game:start` | | Solo el anfitrión. Empieza la partida o el torneo (valida 4 o 5 jugadores en torneo). |
| `turn:result` | `{ r }` | Modo equipo: quien tiene el turno reporta su proporción de acierto (0 a 1). |
| `turn:next` | | Modo equipo: pasa al siguiente turno. |
| `tn:ready` | | Torneo: marca al jugador como listo para su partido. |
| `tn:result` | `{ r }` | Torneo: reporta la proporción de acierto de un reto. |
| `room:leave` | | Sale de la sala. |

### Evento que envía el servidor

| Evento | Datos |
|---|---|
| `state` | Estado completo de la sala: código, anfitrión, fase (`lobby`, `play`, `end`, `torneo`), nivel, jugadores, puntos, medallas, modo y torneo (`tn`). |

El cliente guarda el último `state` y vuelve a dibujar la pantalla cada vez que llega uno nuevo. Mientras alguien está resolviendo un reto, el dibujado se pausa para no borrarle la pantalla.

### Limpieza automática (cada 5 segundos)

- En partida, salta el turno de quien lleva más de 20 s desconectado.
- En el torneo, da por perdido el partido a quien lleva más de 20 s desconectado.
- En la sala de espera, saca a quien lleva más de 30 s desconectado.
- Borra salas sin actividad por más de una hora.

---

## 12. Datos que se guardan

**En el navegador (`localStorage`):**

| Clave | Contenido |
|---|---|
| `mee_users` | Cuentas creadas en ese dispositivo |
| `mee_dates` | Fecha de registro de cada cuenta (para el pasaporte) |
| `mee_snd` | Si los efectos están activados |
| `mee_mus` | Si la música está activada |

**En `sessionStorage`:** `mee_pid`, el identificador de la pestaña para el modo online.

**En el servidor:** solo salas y torneos, en memoria. No hay archivos ni base de datos.

---

## 13. Límites conocidos

- Las salas y torneos **se pierden si el servidor se reinicia**.
- Las cuentas **no son seguras** ni se comparten entre dispositivos.
- No hay ranking global ni historial de partidas.
- El plan gratuito de Render duerme el servicio tras un tiempo sin visitas.
- En el torneo, ambos rivales juegan el mismo tipo de reto pero con contenido distinto.
- La música y los efectos de archivo dependen de que el navegador permita reproducir audio.
- Safari puede mostrar el ícono genérico en algunos casos; usar `logo.png` ayuda.

---

## 14. Problemas frecuentes

**La página no carga o dice "Cannot GET /".**
Falta `public/index.html` o la carpeta no se llama exactamente `public`. Revisa la estructura de la [sección 3](#3-estructura-del-proyecto).

**Render dice que falló el despliegue.**
Entra a la pestaña **Logs**. Lo más común: `package.json` o `server.js` quedaron dentro de otra carpeta, así que Render no los encuentra en la raíz. Deben estar en la raíz del repositorio.

**No suena nada.**
- Toca primero la pantalla (los navegadores bloquean el audio hasta entonces).
- Revisa que los botones 🎵 y 🔊 estén activados.
- Revisa que los archivos estén dentro de `public/` y que los nombres coincidan **exactamente**, incluidas minúsculas.
- En el celular, el modo silencio puede bloquear el sonido.
- Abre `tu-sitio/click.mp3` en el navegador: si da error, el archivo no está donde debe.

**No se ven los fondos.**
Faltan los archivos `fondo*.jpg` o `fondo*.mp4`, o no están en `public/`. Sin ellos la página funciona, solo sin fondo.

**Subí los cambios pero se ve igual.**
Espera a que Render termine de desplegar y abre con **Ctrl + F5**. Si usas el celular, cierra y abre la pestaña.

**El ícono de la pestaña sigue siendo el del mundito.**
Falta `public/logo.png`, o el navegador guardó el ícono viejo. Prueba Ctrl + F5 o una ventana privada.

**"Esa partida ya empezó".**
Una sala solo acepta jugadores nuevos mientras está en la sala de espera. Crea otra sala.

**"El torneo necesita 4 o 5 jugadores".**
Faltan o sobran jugadores. Solo el anfitrión puede empezar.

**Se cortó el internet en mitad de un partido.**
Si vuelve antes de 20 segundos, la persona se reconecta a su sala. Si pasa más tiempo, pierde su turno o su partido.

**Quiero probar el torneo yo solo.**
Abre 4 pestañas del mismo navegador (cada una es un jugador distinto), crea la sala en una y únete con el código desde las otras tres.

---

## 15. Créditos y licencia

### Autoría

- Hecho por **taavby32**.
- Repositorio: <https://github.com/taavby32/mente-en-equipo>
- Si quieres usar este proyecto como referencia, copiar ideas o basar el tuyo en él, ¡adelante! Un enlace o una mención al proyecto original se agradece mucho.

### Agradecimientos y fuentes

- **Claude** (asistente de IA de Anthropic): ayudó a programar y diseñar el juego. Las ideas, las decisiones y la revisión final son de taavby32.
- **François Steinel**: su artículo *"Build lobby based online multiplayer browser games with React and NodeJS"* (26 de junio de 2022) inspiró la idea de salas (lobbies) con un servidor que guarda el estado del juego y se lo envía a todos los jugadores. Este proyecto no copia su código; solo toma esa idea general. Su repositorio de ejemplo: <https://github.com/Mazzzoni/memory-cards>
- **Node.js**, **Express** y **Socket.IO**: el servidor y la comunicación en tiempo real.
- **Render** y **GitHub**: publicación y almacenamiento del código.
- **Hanken Grotesk** (Google Fonts, licencia SIL OFL): tipografía de la página.

**Antes de reutilizar o publicar tu versión:**

- Este proyecto es sin fines de lucro y está hecho para que otras personas puedan usarlo, aprender de él y crear su propia versión.
- El **código** se publica bajo licencia **MIT** (ver el archivo `LICENSE`): puedes copiarlo, modificarlo y compartirlo, conservando el aviso de autoría.
- Los fondos, la música, los efectos y el logo **no están cubiertos por esa licencia** y pueden tener derechos distintos. Usa los tuyos o material con licencia libre.

## 16. Créditos de música y efectos de sonido

Estos archivos **no están cubiertos por la licencia MIT**. Cada uno conserva la licencia de su autor o de la plataforma de donde se descargó.

### 16.1 Música

| Archivo | Pista y autor | Fuente | Licencia |
|---|---|---|---|
| `musica-login.mp3` | "Celebrating the Christmass (countdown)" de amaksi, vía Pixabay | [Página de la pista](https://pixabay.com/es/music/navidad-celebrating-the-christmass-countdown-126957/), descargada el 1 de diciembre de 2026 | [Licencia de contenido de Pixabay](https://pixabay.com/service/terms/) |

### 16.2 Efectos de sonido

| Archivo | Para qué se usa | Pista y autor | Fuente | Licencia |
|---|---|---|---|---|
| `stamp.mp3` | Sello del carné de bienvenida | "Stamp" de kermite607 (subido a Pixabay por freesound_community) | [Página del sonido](https://pixabay.com/es/sound-effects/pel%C3%ADculas-y-efectos-especiales-stamp-81635/) | [Licencia de contenido de Pixabay](https://pixabay.com/service/terms/) |
| `click.mp3` | Botones normales | "ImmersiveControl Button Click Sound" de DenielCZ | [Página del sonido](https://pixabay.com/es/sound-effects/immersivecontrol-button-click-sound-463065/) | [Licencia de contenido de Pixabay](https://pixabay.com/service/terms/) |
| `fade.mp3` | Botones grandes del menú y carné | "Riser Swoosh Transition" de DRAGON-STUDIO | [Página del sonido](https://pixabay.com/es/sound-effects/pel%C3%ADculas-y-efectos-especiales-riser-swoosh-transition-390289/) | [Licencia de contenido de Pixabay](https://pixabay.com/service/terms/) |

Los tres vienen de Pixabay y se usan bajo su licencia de contenido. La página no exige atribución, pero se deja aquí como agradecimiento (el autor de *Riser Swoosh Transition* indica que acreditarlo es opcional, pero se agradece). Antes de reutilizarlos, revisa la licencia completa.

Los demás efectos del juego (aciertos, errores, cofres, medallas) se generan con el propio navegador (Web Audio API) y no usan archivos.

### 16.3 Fondos (imágenes y videos)

Estos archivos **no están cubiertos por la licencia MIT**. Cada uno conserva la licencia de su autor o de la plataforma de donde se descargó.

| Archivo | Pantalla | Obra y autor | Fuente | Licencia |
|---|---|---|---|---|
| `fondo-login.mp4`, `fondo-login.jpg` | Inicio de sesión | Video "Ai generado, Pueblo, Ciudad de navidad" de LofiPlace (contenido generado con IA) | [Página del video](https://pixabay.com/es/videos/ai-generado-pueblo-ciudad-de-navidad-191724/) | [Licencia de contenido de Pixabay](https://pixabay.com/service/terms/) |
| `fondo-pasaporte.mp4`, `fondo-pasaporte.jpg` | Carné de bienvenida | Video "Estrellas, Noche, Space" de fialo_4k_256 | [Página del video](https://pixabay.com/es/videos/estrellas-noche-space-abstraction-117606/) | [Licencia de contenido de Pixabay](https://pixabay.com/service/terms/) |
| `fondo.jpg` | Menú de inicio | Foto "Mano de póker con full house" de 77_Fotos | [Página de la foto](https://pixabay.com/es/photos/poker-mesa-cubierta-juego-de-cartas-2376676/) | [Licencia de contenido de Pixabay](https://pixabay.com/service/terms/) |
| `fondo-online.jpg` | Menú Online, sala de espera y torneo | Ilustración "Dreamlike fantasy landscape with sunset over lake and mountains" de MenielDM | [Página de la ilustración](https://pixabay.com/illustrations/sunset-river-sky-clouds-nature-7532726/) | [Licencia de contenido de Pixabay](https://pixabay.com/service/terms/) |
| `fondo-offline.jpg` | Preparar partida offline | "Sunset Serenity in a Japanese Anime Landscape", publicado por Tam Tam en Backiee (imagen generada con IA) | [Página de la imagen](https://backiee.com/wallpaper/sunset-serenity-in-a-japanese-anime-landscape/311685) | No indicada en la página de origen |

Con mucho cariño, gracias por estar aquí.
