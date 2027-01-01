/**
 * TORREDEMBARRA ADVENTURE - PUZLE DESLIZANTE DE LA IGLESIA DE SANT PERE
 * Verifica:
 *  - Textos históricos correctos (renacentista/barroco, no gótico) en ES y CA.
 *  - Renderizado de las 8 piezas con la fotografía real ./portada-sant-pere.jpg,
 *    sin números visibles, con aria-label descriptivo y hueco diferenciado.
 *  - Botón accesible de vista previa ("Ver portada completa" / "Ocultar vista previa").
 */

import { test, describe, afterEach } from 'node:test';
import { strictEqual, ok } from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';

import './setup.js';

global.loadClassicScript('../i18n.js', ['t', 'setCurrentLanguage', 'getCurrentLanguage']);
global.loadClassicScript('../mini-games.js', ['MiniGames']);

const MiniGames = globalThis.__test_MiniGames;
const setCurrentLanguage = globalThis.__test_setCurrentLanguage;
const t = globalThis.__test_t;

const realGameData = vm.runInNewContext(
    fs.readFileSync(new URL('../game-data.js', import.meta.url), 'utf8') + '\n;GAME_DATA;',
    { console }
);

const createElement = (tagName = 'div') => {
    const classes = new Set();
    const listeners = new Map();
    const attrs = new Map();
    const el = {
        tagName: tagName.toUpperCase(),
        dataset: {},
        style: {},
        textContent: '',
        innerHTML: '',
        hidden: false,
        tabIndex: 0,
        classList: {
            add: (...names) => names.forEach(n => classes.add(n)),
            remove: (...names) => names.forEach(n => classes.delete(n)),
            toggle: (name, force) => {
                const add = force === undefined ? !classes.has(name) : !!force;
                if (add) classes.add(name);
                else classes.delete(name);
                return add;
            },
            contains: (name) => classes.has(name),
        },
        addEventListener: (type, handler) => {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type).push(handler);
        },
        removeEventListener: (type, handler) => {
            const arr = listeners.get(type) || [];
            const idx = arr.indexOf(handler);
            if (idx > -1) arr.splice(idx, 1);
        },
        setAttribute: (name, value) => { attrs.set(name, String(value)); },
        getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
        removeAttribute: (name) => { attrs.delete(name); },
        click() {
            (listeners.get('click') || []).slice().forEach(handler => handler({ target: this }));
        },
    };
    return el;
};

let restoreDom = null;
let originalRandom = null;

const installSliderDom = () => {
    const tiles = Array.from({ length: 9 }, (_, i) => {
        const tile = createElement('button');
        tile.dataset.index = String(i);
        tile.dataset.value = i === 8 ? 'null' : String(i);
        if (i === 8) tile.classList.add('empty');
        return tile;
    });
    const puzzle = createElement('div');
    puzzle.querySelectorAll = (selector) => (selector === '.slider-tile' ? tiles : []);
    const movesEl = createElement('span');
    const timeEl = createElement('span');
    const previewBtn = createElement('button');
    previewBtn.setAttribute('aria-pressed', 'false');
    const previewPanel = createElement('div');
    previewPanel.hidden = true;

    const ids = {
        'slider-puzzle': puzzle,
        'slider-moves': movesEl,
        'slider-time': timeEl,
        'slider-preview-btn': previewBtn,
        'slider-preview': previewPanel,
    };

    const original = {
        getElementById: document.getElementById,
        querySelectorAll: document.querySelectorAll,
    };
    document.getElementById = (id) => ids[id] || createElement();
    document.querySelectorAll = () => [];

    restoreDom = () => {
        document.getElementById = original.getElementById;
        document.querySelectorAll = original.querySelectorAll;
    };

    return { tiles, puzzle, movesEl, timeEl, previewBtn, previewPanel };
};

afterEach(() => {
    MiniGames.destroy();
    MiniGames.isDestroyed = false;
    if (restoreDom) {
        restoreDom();
        restoreDom = null;
    }
    if (originalRandom) {
        Math.random = originalRandom;
        originalRandom = null;
    }
    setCurrentLanguage('es');
});

describe('Puzle deslizante - Iglesia de Sant Pere renacentista', () => {
    test('game-data.js usa los textos históricos renacentistas en ES y CA', () => {
        const iglesia = realGameData.locations.find(l => l.id === 'iglesia');
        ok(iglesia, 'la localización iglesia debe existir');

        const activity = iglesia.activities.find(a => a.id === 'iglesia-architecture');
        ok(activity, 'la actividad iglesia-architecture debe existir');

        strictEqual(activity.title, 'Restauración Renacentista');
        strictEqual(activity.title_ca, 'Restauració Renaixentista');
        strictEqual(
            activity.description,
            'Recompone la imagen de la portada renacentista deslizando las piezas.'
        );
        ok(activity.description_ca.includes('portada renaixentista'));
        ok(!/g[óò]tic/i.test(`${activity.title} ${activity.title_ca} ${activity.description} ${activity.description_ca}`),
            'la actividad no debe contener referencias góticas');

        ok(iglesia.description.includes('renacentista') && iglesia.description.includes('barroco'));
        ok(iglesia.description_ca.includes('renaixentista') && iglesia.description_ca.includes('barroc'));
        ok(iglesia.history.includes('portada renacentista'));
        ok(iglesia.history_ca.includes('portada renaixentista'));
        ok(!/g[óò]tic/i.test(`${iglesia.description} ${iglesia.description_ca} ${iglesia.history} ${iglesia.history_ca}`),
            'la descripción e historia de la iglesia no deben contener referencias góticas');
    });

    test('i18n.js contiene los textos renacentistas y de vista previa en ES y CA', () => {
        setCurrentLanguage('es');
        strictEqual(
            t('minigame.slider.instruction'),
            'Desliza las piezas para recomponer la portada renacentista. El espacio vacío se mueve al hacer clic en una pieza adyacente.'
        );
        strictEqual(t('minigame.slider.previewShow'), '👁️ Ver portada completa');
        strictEqual(t('minigame.slider.previewHide'), 'Ocultar vista previa');

        setCurrentLanguage('ca');
        ok(t('minigame.slider.instruction').includes('portada renaixentista'));
        strictEqual(t('minigame.slider.previewShow'), '👁️ Veure portada completa');
        strictEqual(t('minigame.slider.previewHide'), 'Amagar vista prèvia');

        const i18n = globalThis.window.I18N;
        for (const dict of [i18n.es, i18n.ca]) {
            const values = Object.values(dict).join(' ');
            ok(/renacentista|renaixentista/i.test(values),
                'el diccionario debe incluir la terminología renacentista');
            ok(!/portada g[óò]tica|restauraci[óò]n g[óò]tica/i.test(values),
                'el diccionario no debe contener la terminología gótica antigua');
        }
    });

    test('renderSlider usa la fotografía real, recortes 3x3 y sin números visibles', () => {
        setCurrentLanguage('es');
        const html = MiniGames.render('slider', { gridSize: 3, image: 'iglesia-portada' });

        ok(html.includes("background-image: url('./portada-sant-pere.jpg')"));
        ok(html.includes('background-size: 300% 300%'));
        ok(html.includes('id="slider-preview"'));
        ok(html.includes('<img src="./portada-sant-pere.jpg"'));
        ok(html.includes('id="slider-preview-btn"'));
        ok(html.includes('aria-pressed="false"'));
        ok(html.includes('Ver portada completa'));

        const buttons = [...html.matchAll(/<button\b([^>]*class="slider-tile[^"]*"[^>]*)>([\s\S]*?)<\/button>/g)];
        strictEqual(buttons.length, 9, 'debe haber 9 casillas (8 piezas + hueco)');

        const pieceButtons = buttons.filter(([, attrs]) => !attrs.includes('empty'));
        strictEqual(pieceButtons.length, 8, 'debe haber 8 piezas con imagen');

        const expectedPositions = [
            '0% 0%', '50% 0%', '100% 0%',
            '0% 50%', '50% 50%', '100% 50%',
            '0% 100%', '50% 100%'
        ];

        pieceButtons.forEach(([, attrs, content], index) => {
            strictEqual(content.trim(), '', `la pieza ${index} no debe mostrar números visibles`);
            ok(attrs.includes(`data-value="${index}"`), `la pieza ${index} debe conservar su posición original`);
            ok(attrs.includes(`background-position: ${expectedPositions[index]}`),
                `la pieza ${index} debe mostrar su recorte (${expectedPositions[index]})`);
            ok(attrs.includes('background-image: url(\'./portada-sant-pere.jpg\')'));
            ok(attrs.includes(`aria-label="Pieza ${index + 1} de 8:`),
                `la pieza ${index} debe tener aria-label descriptivo`);
            ok(attrs.includes('Objetivo: posición'), 'el aria-label debe indicar la posición objetivo');
        });

        ok(pieceButtons[0][1].includes('esquina superior izquierda'));
        ok(pieceButtons[4][1].includes('centro de la portada'));

        const emptyButton = buttons.find(([, attrs]) => attrs.includes('empty'));
        ok(emptyButton, 'debe existir un hueco vacío bien diferenciado');
        strictEqual(emptyButton[2].trim(), '', 'el hueco vacío no muestra contenido');
        ok(emptyButton[1].includes('data-value="null"'));
        ok(emptyButton[1].includes('aria-hidden="true"'));
        ok(!emptyButton[1].includes('background-image'), 'el hueco no debe mostrar recorte de imagen');
    });

    test('renderSlider muestra textos en catalán al cambiar de idioma', () => {
        setCurrentLanguage('ca');
        const html = MiniGames.render('slider', { gridSize: 3 });
        ok(html.includes('Llisca les peces per recompondre la portada renaixentista'));
        ok(html.includes('Veure portada completa'));
        ok(html.includes('Peça 1 de 8: cantonada superior esquerra'));
        ok(html.includes('Portada renaixentista de l&#039;Església de Sant Pere de Torredembarra'));
    });

    test('el botón de vista previa alterna la superposición y su estado accesible', () => {
        setCurrentLanguage('es');
        const { tiles, previewBtn, previewPanel } = installSliderDom();
        originalRandom = Math.random;
        Math.random = () => 0;

        MiniGames.initSlider({ gridSize: 3 }, () => {});

        // Las 8 piezas siguen usando la imagen real tras mezclar y sin textos numéricos
        const visiblePieces = tiles.filter(t => t.dataset.value !== 'null');
        strictEqual(visiblePieces.length, 8);
        visiblePieces.forEach(tile => {
            ok(tile.style.backgroundImage.includes('./portada-sant-pere.jpg'));
            strictEqual(tile.style.backgroundSize, '300% 300%');
            ok(/^\d+(\.\d+)?% \d+(\.\d+)?%$/.test(tile.style.backgroundPosition));
            strictEqual(tile.textContent, '');
            ok((tile.getAttribute('aria-label') || '').startsWith('Pieza '));
        });
        const emptyTile = tiles.find(t => t.dataset.value === 'null');
        ok(emptyTile.classList.contains('empty'));
        strictEqual(emptyTile.style.backgroundImage, '');

        strictEqual(previewPanel.hidden, true);
        strictEqual(previewBtn.getAttribute('aria-pressed'), 'false');

        previewBtn.click();
        strictEqual(previewPanel.hidden, false, 'la vista previa debe mostrarse');
        strictEqual(previewBtn.getAttribute('aria-pressed'), 'true');
        ok(previewBtn.textContent.includes('Ocultar vista previa'));

        previewBtn.click();
        strictEqual(previewPanel.hidden, true, 'la vista previa debe ocultarse de nuevo');
        strictEqual(previewBtn.getAttribute('aria-pressed'), 'false');
        ok(previewBtn.textContent.includes('Ver portada completa'));
    });

    test('la vista previa usa el texto catalán y mantiene aria-pressed', () => {
        setCurrentLanguage('ca');
        const { previewBtn, previewPanel } = installSliderDom();
        originalRandom = Math.random;
        Math.random = () => 0;

        MiniGames.initSlider({ gridSize: 3 }, () => {});

        previewBtn.click();
        strictEqual(previewPanel.hidden, false);
        strictEqual(previewBtn.getAttribute('aria-pressed'), 'true');
        ok(previewBtn.textContent.includes('Amagar vista prèvia'));
        previewBtn.click();
        ok(previewBtn.textContent.includes('Veure portada completa'));
    });
});
