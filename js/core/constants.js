// constants.js
// Все настройки ядра игры в одном месте. Значения такие же, как в Python-версии (ЛР 1 и 2).

export const TILE_SIZE = 32;       // размер клетки в пикселях
export const WORLD_SIZE = 50;      // мир 50x50 клеток

// Типы блоков в матрице мира
export const EMPTY = 0;
export const WOOD = 1;
export const STONE = 2;

export const BLOCK_NAMES = { [WOOD]: "wood", [STONE]: "stone" };
export const MINING_TIME = { [WOOD]: 1000, [STONE]: 2000 };   // время добычи, миллисекунды

// Радиус досягаемости: соседняя клетка, включая диагональ (диагональ на расстоянии около 1.41)
export const REACH = 1.5;

// Состояния игрока
export const STATE = Object.freeze({
    IDLE: "Idle",       // стоит, ничего не делает
    MINING: "Mining",   // добывает блок
});

// Генерация мира: 15% дерево, 12% камень, остальное пусто
export const WOOD_CHANCE = 0.15;
export const STONE_CHANCE = 0.12;
