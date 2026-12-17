// game.js
// Класс Game: связывает мир и игрока. Цикл без отрисовки: команда, обновление, проверка.
// Время идёт в своих "игровых часах" time, поэтому ядро работает и в Node.js, и в браузере.

import { EMPTY, WOOD, STONE } from "./constants.js";
import { WorldMap } from "./worldmap.js";
import { Player } from "./player.js";

export class Game {
    constructor(saved = null) {
        if (saved === null) {
            this.world = new WorldMap();
            const [col, row] = this.world.findStartPosition();
            this.player = new Player(col, row);
        } else {
            // Мир и игрок из сохранения (результат WorldMap.fromJSON)
            this.world = new WorldMap(saved.world);
            const p = saved.player;
            this.player = new Player(p.col, p.row, p.inventory);
            this.player.selectedBlock = p.selected_block ?? WOOD;
            this.player.mined = saved.stats?.mined ?? 0;
            this.player.placed = saved.stats?.placed ?? 0;
            // Защита от застревания: если игрок оказался внутри блока или вне мира,
            // переносим его на ближайшую пустую клетку
            if (!this.world.isEmpty(p.col, p.row)) {
                [this.player.col, this.player.row] = this.world.findStartPosition();
            }
        }
        this.time = 0;       // игровые часы, миллисекунды
        this.events = [];    // журнал событий
    }

    log(text) {
        this.events.push(`[${this.time} мс] ${text}`);
    }

    // Выполнить одну команду. Команда это строка: "w", "a", "s", "d",
    // "mine col row", "stop", "place col row", "1", "2".
    command(text) {
        const parts = text.trim().split(" ");
        const name = parts[0];
        const col = Number(parts[1]);
        const row = Number(parts[2]);
        const p = this.player;

        if (name === "w" || name === "a" || name === "s" || name === "d") {
            const dirs = { w: [0, -1], a: [-1, 0], s: [0, 1], d: [1, 0] };
            const moved = p.move(this.world, dirs[name][0], dirs[name][1]);
            this.log(moved ? `шаг ${name}, игрок на (${p.col}, ${p.row})` : `шаг ${name} невозможен`);
        } else if (name === "mine") {
            const ok = p.startMining(this.world, col, row, this.time);
            this.log(ok ? `начата добыча (${col}, ${row})` : `добывать (${col}, ${row}) нельзя`);
        } else if (name === "stop") {
            p.stopMining();
            this.log("добыча отменена");
        } else if (name === "place") {
            const ok = p.place(this.world, col, row);
            this.log(ok ? `поставлен блок (${col}, ${row})` : `поставить блок (${col}, ${row}) нельзя`);
        } else if (name === "1") {
            p.selectedBlock = WOOD;
            this.log("выбрано дерево");
        } else if (name === "2") {
            p.selectedBlock = STONE;
            this.log("выбран камень");
        } else {
            this.log("неизвестная команда: " + text);
        }
    }

    // Продвинуть время на ms миллисекунд и проверить добычу
    update(ms) {
        this.time += ms;
        if (this.player.update(this.world, this.time)) {
            this.log(`блок добыт, инвентарь: ${JSON.stringify(this.player.inventory.items)}`);
        }
    }

    // Сколько блоков каждого типа осталось в мире
    countBlocks() {
        let wood = 0;
        let stone = 0;
        for (const line of this.world.tiles) {
            for (const block of line) {
                if (block === WOOD) wood += 1;
                if (block === STONE) stone += 1;
            }
        }
        return { wood, stone, empty: this.world.tiles.flat().filter((b) => b === EMPTY).length };
    }
}
