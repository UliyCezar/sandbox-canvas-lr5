// calculations.js
// Расчёты варианта: расстояние до блока, досягаемость, прогресс добычи.

import { REACH } from "./constants.js";

// Расстояние между двумя клетками (или точками) по теореме Пифагора
export function distance(col1, row1, col2, row2) {
    return Math.hypot(col2 - col1, row2 - row1);
}

// До блока можно дотянуться, если он рядом: расстояние не больше REACH и это не клетка игрока
export function canReach(playerCol, playerRow, col, row) {
    const d = distance(playerCol, playerRow, col, row);
    return d > 0 && d <= REACH;
}

// Прогресс добычи от 0 до 1: прошедшее время делим на время добычи блока.
// Добыча закончена, когда прогресс достиг порога 1.
export function miningProgress(elapsed, miningTime) {
    return Math.min(1, elapsed / miningTime);
}
