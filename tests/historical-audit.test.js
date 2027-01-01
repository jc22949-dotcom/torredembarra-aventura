/**
 * TORREDEMBARRA ADVENTURE - AUDITORÍA HISTÓRICA
 *
 * Garantiza que los datos del juego siguen los hechos oficiales verificados
 * (Ajuntament de Torredembarra, Turisme Torredembarra, Patrimoni Cultural de la
 * Generalitat y Campaners de Catalunya) y que no quedan restos de datos
 * inventados ("campana María", iglesia "gótica", piratas, torres de vigía,
 * mercado modernista de 1929, señales de humo, etc.).
 */

import { test, describe } from 'node:test';
import { strictEqual, ok } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const realGameData = vm.runInNewContext(
    fs.readFileSync(path.join(root, 'game-data.js'), 'utf8') + '\n;GAME_DATA;',
    { console }
);

const readSource = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const locationsById = Object.fromEntries(realGameData.locations.map((l) => [l.id, l]));

describe('Auditoría histórica: ausencia de datos inventados', () => {
    const scannedFiles = ['game-data.js', 'i18n.js', 'index.html', 'mini-games.js', 'ui-controller.js', 'README.md'];

    for (const file of scannedFiles) {
        test(`"${file}" no menciona la campana "María" ni atribuciones góticas a Sant Pere`, () => {
            const src = readSource(file);
            ok(!/campana\s+Mar[íi]a|campanes?\s+Mar[íi]a/i.test(src), `"${file}" aún menciona la campana María`);
            ok(!/esgl[ée]sia\s+g[óò]tica|iglesia\s+g[óò]tica|estilo\s+g[óò]tico\s+de\s+Sant\s+Pere/i.test(src),
                `"${file}" aún atribuye estilo gótico a Sant Pere`);
        });
    }

    test('game-data.js no conserva datos históricos inventados conocidos', () => {
        const src = readSource('game-data.js');
        for (const banned of [
            /piratas berberiscos/i,
            /condes de Torredembarra/i,
            /campana Mar[íi]a/i,
            /reloj.{0,30}1880/i,
            /cripta medieval/i,
            /Restaurado en 1999/i,
            /Mercado Municipal/i,
            /1929/i,
            /30 torres de vig[íi]a/i,
            /se[ñn]ales de humo/i,
            /Bandera Azul desde 1987/i,
            /naur[oa]/i,
            /400 atraques/i,
            /delfines/i
        ]) {
            ok(!banned.test(src), `game-data.js aún contiene el dato inventado: ${banned}`);
        }
    });
});

describe('Auditoría histórica: hechos oficiales por localización', () => {
    test('Castell dels Icart: 1565, Lluís d\'Icart, Pere Blai, BCIN, 1874 y sede municipal 2000', () => {
        const c = locationsById.castell;
        ok(c.history.includes('1565') && c.history_ca.includes('1565'));
        for (const field of ['description', 'description_ca', 'history', 'history_ca']) {
            ok(/Icart/.test(c[field]), `castell.${field} menciona a Lluís d'Icart`);
        }
        ok(c.history.includes('Pere Blai'));
        ok(c.history_ca.includes('Pere Blai'));
        ok(c.history.includes('BCIN'));
        ok(c.history.includes('15 de abril de 1874'));
        ok(c.history.includes('2000'));
        ok(/segle XVI/.test(c.description_ca));
        ok(/siglo XVI/.test(c.description));
    });

    test('Iglesia de Sant Pere: etapas 1454-1774, Bernat Cassany, campanario 37,08 m, órgano 1705 y campanas oficiales', () => {
        const c = locationsById.iglesia;
        ok(c.history.includes('1454'));
        ok(c.history.includes('Bernat Cassany'));
        ok(c.history.includes('1676') && c.history.includes('1680'));
        ok(c.history.includes('1771') && c.history.includes('1774'));
        ok(c.history.includes('Torre de Clarà'));
        ok(c.history.includes('37,08'));
        ok(c.history.includes('1705'));
        ok(/Guilla/.test(c.history));
        ok(c.history.includes('Romana') && c.history.includes('Major'));
        ok(c.history.includes('Santa Rosalia'));
        ok(!/Mar[íi]a/.test(`${c.history} ${c.history_ca} ${c.description} ${c.description_ca}`));
        const bell = c.activities.find((a) => a.id === 'iglesia-bell');
        strictEqual(bell.title, 'Repique de Sant Pere');
        strictEqual(bell.title_ca, 'Repic de Sant Pere');
        strictEqual(bell.config.maxRounds, 7);
    });

    test('Torre de la Vila (casco): siglos XII-XIII, mudéjar y origen del nombre', () => {
        const c = locationsById.casco;
        ok(c.history.includes('XII-XIII'));
        ok(/mud[ée]jar/i.test(c.history));
        ok(c.history_ca.includes('Torre de Clarà'));
        ok(c.history.includes('Padrines') && c.history.includes('Bassa'));
        ok(c.history.includes('1892') && /Antoni Roig/.test(c.history));
        ok(c.history.includes('Vil') && c.history.includes('Moro'));
    });

    test('Mercats: martes 61 paradas (7-14 h) y antigüedades sábado (5 paradas, 16-21 h, reglamento 1995)', () => {
        const c = locationsById.mercado;
        ok(c.history.includes('martes') && c.history_ca.includes('dimarts'));
        ok(c.history.includes('Mañé i Flaquer') && c.history.includes('1995'));
        ok(/antigüedades/.test(c.history) && /antiguitats/.test(c.history_ca));
        ok(c.curiosities.some((x) => x.includes('61 paradas')));
        ok(c.curiosities_ca.some((x) => x.includes('61 parades')));
        ok(c.curiosities.some((x) => x.includes('5 paradas') && x.includes('16 a 21')));
    });

    test('Puerto: Els Munts, La Paella 800 m, deportes náuticos y Les Antines', () => {
        const c = locationsById.puerto;
        ok(c.history.includes('Els Munts'));
        ok(c.history.includes('voleibol') && c.history.includes('fútbol playa'));
        ok(c.curiosities.some((x) => x.includes('Les Antines')));
        ok(!/400 atraques|inaugurad[oa] en 1989/i.test(c.history));
    });

    test('Playa de La Paella: 790/800 m, 108 m de anchura, El Roquer 2.000 m y 25 m', () => {
        const c = locationsById.playa;
        ok(c.curiosities.some((x) => x.includes('800') && x.includes('108')));
        ok(c.history.includes('Els Munts'));
        ok(c.history.includes('El Roquer') && c.history.includes('25'));
        ok(c.curiosities.some((x) => x.includes('Canyadell')));
        ok(!/tortug|posidonia/i.test(`${c.history} ${c.curiosities.join(' ')}`));
    });

    test('Els Muntanyans: Natura 2000, 2.200 m, 66 m, circuito sensorial 452 m y GEPEC-EdC', () => {
        const c = locationsById.muntanyans;
        ok(c.history.includes('Natura 2000'));
        ok(c.history.includes('2.200') && c.history.includes('66'));
        ok(c.history.includes('452'));
        ok(/GEPEC-EdC/.test(c.history));
        ok(c.history.includes('Delta'));
        ok(!/arroz|arr[òo]|salinas hist/i.test(c.history));
    });

    test('Faro: Punta de la Galera, Llinàs, 1999/1-1-2000, 38 m, 58 m y 17-20 millas', () => {
        const c = locationsById.torre;
        ok(c.description.includes('Punta de la Galera') && c.description_ca.includes('Punta de la Galera'));
        ok(c.curiosities.some((x) => x.includes('Punta de la Galera')));
        ok(/Josep Maria Llin[àa]s/.test(c.history));
        ok(c.description.includes('1999') && c.history.includes('1 de enero de 2000'));
        ok(c.history.includes('38') && c.history.includes('58'));
        ok(c.history.includes('17 a 20'));
        ok(c.history.includes('Salou') && c.history.includes('Vilanova i la Geltrú'));
        ok(!/humo|atalaya|fogueras/i.test(c.history));
        strictEqual(c.name, 'Faro de Torredembarra');
        strictEqual(c.name_ca, 'Far de Torredembarra');
    });

    test('Todas las localizaciones tienen paridad ES/CA en los campos localizados', () => {
        for (const loc of realGameData.locations) {
            for (const field of ['name', 'description', 'history']) {
                ok(loc[`${field}_ca`], `${loc.id} carece de ${field}_ca`);
            }
            ok(Array.isArray(loc.curiosities_ca) && loc.curiosities_ca.length === loc.curiosities.length,
                `${loc.id}: curiosities y curiosities_ca desalineadas`);
            for (const activity of loc.activities) {
                ok(activity.title_ca, `${loc.id}/${activity.id} carece de title_ca`);
                ok(activity.description_ca, `${loc.id}/${activity.id} carece de description_ca`);
                if (activity.type === 'trivia') {
                    for (const q of activity.config.questions) {
                        ok(q.question_ca && Array.isArray(q.options_ca) && q.explanation_ca,
                            `${loc.id}/${activity.id}: pregunta sin traducción CA`);
                        strictEqual(q.options_ca.length, q.options.length,
                            `${loc.id}/${activity.id}: opciones ES/CA desalineadas`);
                    }
                }
            }
        }
    });

    test('Secuencias: exactamente 7 rondas y progreso "Ronda X / 7" en ES y CA', () => {
        for (const loc of realGameData.locations) {
            for (const activity of loc.activities) {
                if (activity.type === 'sequence') {
                    strictEqual(activity.config.maxRounds, 7, `${activity.id} debe tener 7 rondas`);
                }
            }
        }
        for (const diff of Object.values(realGameData.miniGameConfig.sequence.difficulties)) {
            strictEqual(diff.maxRounds, 7);
        }
        const i18n = readSource('i18n.js');
        ok(i18n.includes("'minigame.difficulty.rounds': 'Rondas máx: {rounds}'"));
        ok(i18n.includes("'minigame.difficulty.rounds': 'Rondes màx: {rounds}'"));
    });

    test('Service Worker: caché torredembarra-v8 con la portada real precacheada', () => {
        const sw = readSource('sw.js');
        ok(sw.includes('torredembarra-v8'));
        ok(sw.includes("'./portada-sant-pere.jpg'"));
    });

    test('Slider: imagen real de la portada y campos renacentistas intactos', () => {
        const mg = readSource('mini-games.js');
        ok(mg.includes("const SLIDER_IMAGE_URL = './portada-sant-pere.jpg';"));
        ok(mg.includes('background-size'));
        const iglesia = locationsById.iglesia;
        strictEqual(
            iglesia.activities.find((a) => a.id === 'iglesia-architecture').title,
            'Restauración Renacentista'
        );
    });
});
