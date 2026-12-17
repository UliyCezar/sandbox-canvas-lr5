// player.js
// Класс Player: позиция, инвентарь, выбранный блок, добыча и состояния.

import {
    TILE_SIZE, EMPTY, WOOD, STONE, BLOCK_NAMES, MINING_TIME, STATE,
} from "./constants.js";
import { Rect } from "./rect.js";
import { Inventory } from "./inventory.js";
import { canReach, miningProgress } from "./calculations.js";

export class Player {
    constructor(col, row, inventory = {}) {
        this.col = col;
        this.row = row;
        this.inventory = new Inventory(inventory);
        this.selectedBlock = WOOD;
        this.state = STATE.IDLE;   // текущее состояние игрока
        this.mining = null;        // {col, row, block, startTime} пока идёт добыча
        this.mined = 0;            // сколько блоков добыто
        this.placed = 0;           // сколько блоков построено
    }

    // Прямоугольник игрока в пикселях
    get rect() {
        return new Rect(this.col * TILE_SIZE, this.row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }

    // Можно ли встать на клетку: она внутри мира и пустая.
    // Пробный шаг делается копией прямоугольника, поэтому игрок не сдвигается зря.
    canStand(world, col, row) {
        if (!world.inBounds(col, row)) {
            return false;
        }
        if (world.isEmpty(col, row)) {
            return true;
        }
        // В клетке блок: проверяем, пересечётся ли игрок с ним
        const nextRect = this.rect.move((col - this.col) * TILE_SIZE, (row - this.row) * TILE_SIZE);
        return !nextRect.colliderect(world.cellRect(col, row));
    }

    // Шаг на соседнюю клетку. Возвращает true, если игрок сдвинулся.
    move(world, dc, dr) {
        this.stopMining();   // любое движение прерывает добычу
        if (this.canStand(world, this.col + dc, this.row + dr)) {
            this.col += dc;
            this.row += dr;
            return true;
        }
        // Скольжение: если шаг по диагонали закрыт, пробуем сдвинуться по одной оси
        if (dc !== 0 && dr !== 0) {
            if (this.canStand(world, this.col + dc, this.row)) {
                this.col += dc;
                return true;
            }
            if (this.canStand(world, this.col, this.row + dr)) {
                this.row += dr;
                return true;
            }
        }
        return false;
    }

    // Можно ли добыть блок: он рядом и это дерево или камень
    canMine(world, col, row) {
        if (!world.inBounds(col, row)) {
            return false;
        }
        const block = world.getCell(col, row);
        return canReach(this.col, this.row, col, row) && (block === WOOD || block === STONE);
    }

    // Начать добычу блока. now - текущее время в миллисекундах.
    startMining(world, col, row, now) {
        if (!this.canMine(world, col, row)) {
            return false;
        }
        this.mining = { col, row, block: world.getCell(col, row), startTime: now };
        this.state = STATE.MINING;
        return true;
    }

    // Прогресс текущей добычи от 0 до 1
    getMiningProgress(now) {
        if (this.mining === null) {
            return 0;
        }
        return miningProgress(now - this.mining.startTime, MINING_TIME[this.mining.block]);
    }

    // Вызывается каждый шаг. Если добыча дошла до конца, блок ломается.
    // Возвращает true, если блок добыт.
    update(world, now) {
        switch (this.state) {
            case STATE.IDLE:
                return false;
            case STATE.MINING:
                if (this.getMiningProgress(now) >= 1) {
                    this.mine(world, this.mining.col, this.mining.row);
                    this.stopMining();   // после добычи возвращаемся в Idle
                    return true;
                }
                return false;
        }
        return false;
    }

    // Прервать добычу и вернуться в состояние Idle
    stopMining() {
        this.mining = null;
        this.state = STATE.IDLE;
    }

    // Блок исчезает, ресурс попадает в инвентарь
    mine(world, col, row) {
        const name = BLOCK_NAMES[world.getCell(col, row)];
        world.setCell(col, row, EMPTY);
        this.inventory.add(name);
        this.mined += 1;
    }

    // Ставим выбранный блок на соседнюю пустую клетку, если он есть в инвентаре
    place(world, col, row) {
        const name = BLOCK_NAMES[this.selectedBlock];
        if (!world.inBounds(col, row)) {
            return false;
        }
        if (canReach(this.col, this.row, col, row) && world.isEmpty(col, row) && this.inventory.has(name)) {
            world.setCell(col, row, this.selectedBlock);
            this.inventory.remove(name);
            this.placed += 1;
            return true;
        }
        return false;
    }
}
