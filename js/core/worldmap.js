// worldmap.js
// Класс WorldMap: матрица мира 50x50.

import { WORLD_SIZE, EMPTY, WOOD, STONE, WOOD_CHANCE, STONE_CHANCE, TILE_SIZE } from "./constants.js";
import { Rect } from "./rect.js";

export class WorldMap {
    // Мир хранится в массиве массивов: tiles[row][col]. 0 - пусто, 1 - дерево, 2 - камень.
    // Если матрица передана (из сохранения), берём её, иначе создаём новую.
    constructor(tiles = null) {
        if (tiles === null) {
            this.tiles = this.generate();
        } else {
            this.tiles = tiles;
        }
    }

    generate() {
        // Случайный мир
        const tiles = [];
        for (let row = 0; row < WORLD_SIZE; row++) {
            const line = [];
            for (let col = 0; col < WORLD_SIZE; col++) {
                const r = Math.random();
                if (r < WOOD_CHANCE) {
                    line.push(WOOD);
                } else if (r < WOOD_CHANCE + STONE_CHANCE) {
                    line.push(STONE);
                } else {
                    line.push(EMPTY);
                }
            }
            tiles.push(line);
        }
        return tiles;
    }

    inBounds(col, row) {
        return col >= 0 && col < WORLD_SIZE && row >= 0 && row < WORLD_SIZE;
    }

    getCell(col, row) {
        return this.tiles[row][col];
    }

    setCell(col, row, block) {
        this.tiles[row][col] = block;
    }

    isEmpty(col, row) {
        return this.inBounds(col, row) && this.tiles[row][col] === EMPTY;
    }

    // Прямоугольник клетки в пикселях, нужен для проверки столкновений
    cellRect(col, row) {
        return new Rect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }

    // Ищем пустую клетку рядом с центром мира, чтобы поставить туда игрока
    findStartPosition() {
        for (let radius = 0; radius < WORLD_SIZE; radius++) {
            for (let row = 25 - radius; row <= 25 + radius; row++) {
                for (let col = 25 - radius; col <= 25 + radius; col++) {
                    if (this.isEmpty(col, row)) {
                        return [col, row];
                    }
                }
            }
        }
        return [0, 0];
    }

    // Загрузка сохранения из JSON-строки (формат world_save.json из ЛР 2) с проверкой данных
    static fromJSON(text) {
        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            throw new Error("Ошибка чтения JSON: " + e.message);
        }
        WorldMap.validate(data);
        return data;
    }

    static validate(data) {
        if (!data || !Array.isArray(data.world)) {
            throw new Error("В сохранении нет мира");
        }
        if (data.world.length !== WORLD_SIZE) {
            throw new Error("Мир должен быть 50x50");
        }
        for (const line of data.world) {
            if (!Array.isArray(line) || line.length !== WORLD_SIZE) {
                throw new Error("Мир должен быть 50x50");
            }
            for (const block of line) {
                if (![EMPTY, WOOD, STONE].includes(block)) {
                    throw new Error("Неизвестный тип блока: " + block);
                }
            }
        }
        const player = data.player;
        if (!player || !Number.isInteger(player.col) || !Number.isInteger(player.row)) {
            throw new Error("В сохранении нет позиции игрока");
        }
        if (!player.inventory) {
            throw new Error("В сохранении нет инвентаря");
        }
    }
}
