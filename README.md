# 🏰 Torredembarra: La Aventura del Guardián

Juego web educativo de aventura y exploración ambientado en **Torredembarra (Tarragona)**, diseñado para niños y niñas de 12 años.

![Captura del juego](https://img.shields.io/badge/Estado-Jugable-brightgreen)
![Licencia](https://img.shields.io/badge/Licencia-MIT-blue)
![Tecnología](https://img.shields.io/badge/Tech-Vanilla%20JS%20%2B%20CSS3%20%2B%20HTML5-orange)
![Accesibilidad](https://img.shields.io/badge/Accesibilidad-WCAG%20AA-purple)

---

## 🎮 Características Principales

### 🗺️ **8 Localizaciones Reales de Torredembarra**
| Lugar | Icono | Qué Aprendes |
|-------|-------|--------------|
| **Castillo de Torredembarra (Castell dels Icart)** | 🏰 | Renacimiento catalán (1565, Lluís d'Icart, Pere Blai), BCIN, sede del Ayuntamiento desde 2000 |
| **Iglesia de Sant Pere** | ⛪ | Arquitectura renacentista y barroca (s. XV-XVIII), campanario de 37,08 m, órgano de 1705 |
| **Casco Antiguo** | 🏘️ | Torre de la Vila (s. XII-XIII), muralla del s. XVII, Vil·la del Moro, Edifici Antoni Roig (1892) |
| **Mercados de Torredembarra** | 🏪 | Mercado semanal de los martes y mercado de antigüedades de los sábados |
| **Puerto Deportivo** | ⛵ | Deportes náuticos, Els Munts, Baix a Mar y Les Antines |
| **Playa de La Paella** | 🏖️ | 790 m de arena, acantilados de El Roquer, instalaciones deportivas |
| **Els Muntanyans** | 🌿 | Dunas y marismas (Natura 2000), circuito sensorial, GEPEC-EdC |
| **Faro de Torredembarra** | 🗼 | Punta de la Galera, último faro del s. XX en España, torre de 38 m |

### 🧩 **5 Tipos de Mini-Juegos**
1. **Memory (Memoria)** - Empareja escudos, aves, productos del mercado...
2. **Trivia** - Preguntas de historia, cultura, naturaleza y gastronomía
3. **Hidden Object (Búsqueda)** - Encuentra detalles arquitectónicos, conchas, fauna...
4. **Slider Puzzle** - Recompone imágenes deslizando piezas
5. **Sequence (Secuencia)** - Memoriza y repite patrones de luces/sonidos

### 🏆 **Sistema de Progresión**
- **8 Fragmentos** de la Llave Maestra (uno por localización)
- **8 Objetos coleccionables** con descripciones en español y catalán
- **16 Logros** (algunos secretos: nocturno, madrugador, completista)
- **Experiencia y Niveles** con sistema de XP
- **Guardado automático** en localStorage (persiste entre sesiones)

### ♿ **Accesibilidad (WCAG AA)**
- ✅ Alto contraste
- ✅ Reducción de animaciones
- ✅ Fuente dislexia-friendly (OpenDyslexic/Comic Sans)
- ✅ Navegación completa por teclado
- ✅ ARIA labels y roles semánticos
- ✅ Texto a voz opcional (Web Speech API)
- ✅ Respeta `prefers-reduced-motion` y `prefers-contrast`

### 📱 **PWA (Progressive Web App)**
- Instalable en móvil/escritorio
- Funciona offline (Service Worker)
- Manifest.json con iconos SVG
- Shortcuts a Mapa e Inventario

---

## 🚀 Cómo Jugar

### Opción 1: Servidor Local (Recomendado)
```bash
# Con Python 3
cd torredembarra-adventure
python -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```
Abrir `http://localhost:8000`

### Opción 2: Abrir directamente
Doble clic en `index.html` (algunas funciones PWA requieren servidor)

### Opción 3: Desplegar
Sube la carpeta a cualquier hosting estático:
- GitHub Pages
- Netlify
- Vercel
- Firebase Hosting
- Surge.sh

---

## 🧪 Pruebas

```bash
# Pruebas unitarias / de integración (Node test runner)
npm test

# Smoke test E2E con Playwright (escritorio 1280x800 y móvil 390x844)
# Levanta automáticamente un servidor estático local en el puerto 4173.
npm run test:e2e
# También: npx playwright test

# Solo si no tienes el navegador de Playwright instalado:
npx playwright install chromium
```

El test E2E recorre selección de explorador, mapa, apertura de una localización,
finalización real de un mini-juego y cambio de idioma ES ↔ CA. Durante el flujo
captura errores de consola, excepciones de página, respuestas HTTP 404/500 y
peticiones fallidas.

Informes generados:

- `e2e/report/error-report.md` — informe legible de errores encontrados.
- `e2e/report/error-report.json` — mismo informe en JSON.
- `e2e/report/html/index.html` — informe HTML de Playwright.
- `e2e/report/artifacts/` — capturas y trazas de pruebas fallidas.

---

## 🛠️ Estructura del Proyecto

```
torredembarra-adventure/
├── index.html          # HTML principal semántico
├── styles.css          # Estilos completos (CSS Custom Properties, Grid, Flex)
├── game-data.js        # Datos: localizaciones, puzzles, logros, items, narrativa
├── game-engine.js      # Motor: estado, guardado, progresión, lógica
├── ui-controller.js    # UI: renderizado, eventos, modales, toasts
├── mini-games.js       # 5 mini-juegos implementados
├── main.js             # Entry point, loading, SW, debug
├── sw.js               # Service Worker (PWA offline)
├── manifest.json       # PWA Manifest
└── README.md           # Este archivo
```

---

## 🎯 Objetivos Educativos

| Área | Contenidos |
|------|------------|
| **Historia Local** | Castell dels Icart (1565), iglesia de Sant Pere (s. XV-XVIII), Torre de la Vila (s. XII-XIII), muralla del s. XVII, Vil·la romana del Moro |
| **Geografía** | Litoral (La Paella, Baix a Mar, El Canyadell, El Roquer), faro de la Punta de la Galera, puerto deportivo, casco urbano |
| **Biología/Ecología** | Dunas y marismas salobres, espacio protegido Platja de Torredembarra i Creixell (Natura 2000), Sender Blau, GEPEC-EdC |
| **Cultura/Tradiciones** | Festa Major de Santa Rosalia, festa votiva del Quadre (15 de julio, desde 1640), Seguici Popular, mercados semanales |
| **Patrimonio** | Renacimiento catalán (Pere Blai), campanas históricas, órgano barroco de 1705, Edifici Antoni Roig (1892), Cal Bofill |
| **Competencias** | Lectura comprensiva, memoria, lógica espacial, razonamiento, curiosidad científica |

---

## 🎨 Personalización

### Añadir Nueva Localización
Edita `game-data.js` → array `locations`:
```javascript
{
    id: "nuevo-lugar",
    name: "Nombre Real",
    shortName: "Corto",
    icon: "🏛️",
    position: { x: 400, y: 300 }, // Coordenadas en el mapa SVG (0-1200, 0-800)
    unlocked: false,
    description: "Descripción para el jugador...",
    history: "Contexto histórico real...",
    curiosities: ["Dato 1", "Dato 2", "Dato 3"],
    activities: [ /* array de actividades */ ],
    fragment: { id, name, icon, description }
}
```

### Añadir Preguntas de Trivia
En la actividad tipo `trivia`:
```javascript
{
    question: "Pregunta...",
    options: ["Opción A", "Opción B", "Opción C", "Opción D"],
    correct: 1, // índice 0-3
    explanation: "Explicación educativa tras responder"
}
```

### Cambiar Colores/Tema
Modifica `:root` en `styles.css`:
```css
:root {
    --color-sea-deep: #006d77;
    --color-sea: #00b4d8;
    --color-castle: #d4956a;
    --color-sun: #f9c74f;
    /* ... */
}
```

---

## 🔧 Desarrollo

### Debug en Consola
```javascript
// Ver estado completo
TORREDEMBARRA_DEBUG.getState()

// Desbloquear todo
TORREDEMBARRA_DEBUG.unlockAll()

// Dar todos los fragmentos
TORREDEMBARRA_DEBUG.giveAllFragments()

// Reiniciar partida
TORREDEMBARRA_DEBUG.resetGame()
```

### Atajos de Teclado (en partida)
| Tecla | Acción |
|-------|--------|
| `M` | Ir a Mapa |
| `I` | Ir a Inventario |
| `L` | Ir a Logros |
| `Escape` | Volver al Mapa / Cerrar modal |

---

## 📄 Licencia

MIT License - Úsalo, modifícalo, compártelo libremente.
**Créditos apreciados** si lo usas en proyectos educativos.

---

## 🤝 Créditos

- **Concepto y Desarrollo**: Asistente IA + Usuario
- **Inspiración**: Torredembarra real, su historia, gente y paisajes
- **Fuentes**: pila de fuentes del sistema (`Segoe UI`, `system-ui`, `Arial`…), sin peticiones externas
- **Iconos**: iconos SVG/PNG locales para la PWA + emojis nativos (sin dependencias externas)
- **Accesibilidad**: Basado en WCAG 2.1 AA

---

## 📞 Contacto / Feedback

¿Sugerencias, bugs, o quieres adaptarlo a **tu pueblo**?
¡Las issues y PRs son bienvenidas!

---

> *"Cada piedra de Torredembarra guarda una historia. Tú tienes la llave para descubrirlas."* 🗝️