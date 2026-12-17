// widget.js
// Виджет на Canvas: игровой цикл, ввод, отрисовка, HUD.
// Логика игры берётся из ядра ЛР 4 (папка js/core).

import { WORLD_SIZE, WOOD, STONE } from "./core/constants.js";
import { Game } from "./core/game.js";
import { createScenarios } from "./scenarios.js";

const TILE_SIZE = 32;          // размер клетки в пикселях
const VIEW_RADIUS = 7;         // радиус видимости вокруг игрока, в клетках
const FRAME_MS = 1000 / 60;    // фиксированный шаг симуляции, 16.67 мс
const MOVE_DELAY = 8;          // шагов между шагами игрока при зажатой клавише
const EFFECT_STEPS = 30;       // сколько шагов живёт эффект разрушения блока

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

// Состояние виджета
const widget = {
  game: new Game(),
  effects: [],       // эффекты разрушенных блоков
  finished: false,   // показан ли экран итогов
  moveTimer: 0,      // задержка между шагами при зажатой клавише

  restart() {
    this.game = new Game();
    this.effects = [];
    this.finished = false;
    this.moveTimer = 0;
  },
};

const scenarios = createScenarios(widget);

// Массив-флаги: какие клавиши сейчас зажаты
const keys = {};
const CONTROL_KEYS = ["w", "a", "s", "d", "1", "2", "r", "escape"];

addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (CONTROL_KEYS.includes(key)) {
    e.preventDefault();   // чтобы страница не прокручивалась
  }
  // Действия по одному нажатию (повтор от зажатой клавиши не считаем)
  if (!e.repeat) {
    if (key === "1") widget.game.command("1");
    if (key === "2") widget.game.command("2");
    if (key === "r") scenarios.newWorld();
    if (key === "escape") scenarios.showResults();
  }
  keys[key] = true;
});

addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

// Опрос флагов в начале каждого шага
function readInput() {
  return {
    up: keys.w === true,
    down: keys.s === true,
    left: keys.a === true,
    right: keys.d === true,
  };
}

// Мышь: какая клетка под курсором
let mouseCol = -1;
let mouseRow = -1;
let leftDown = false;

// Камера: сдвиг мира так, чтобы игрок был в центре экрана
function getCamera() {
  const player = widget.game.player;
  const camX = player.col * TILE_SIZE + TILE_SIZE / 2 - canvas.width / 2;
  const camY = player.row * TILE_SIZE + TILE_SIZE / 2 - canvas.height / 2;
  return { camX, camY };
}

function mouseCell(e) {
  const rect = canvas.getBoundingClientRect();
  const { camX, camY } = getCamera();
  mouseCol = Math.floor((e.clientX - rect.left + camX) / TILE_SIZE);
  mouseRow = Math.floor((e.clientY - rect.top + camY) / TILE_SIZE);
}

canvas.addEventListener("mousemove", mouseCell);

canvas.addEventListener("mousedown", (e) => {
  mouseCell(e);
  if (widget.finished) {
    return;
  }
  const game = widget.game;
  if (e.button === 0) {
    leftDown = true;
    game.player.startMining(game.world, mouseCol, mouseRow, game.time);
  } else if (e.button === 2) {
    game.player.place(game.world, mouseCol, mouseRow);
  }
});

addEventListener("mouseup", (e) => {
  if (e.button === 0) {
    leftDown = false;
    widget.game.player.stopMining();
  }
});

// Без стандартного меню по правой кнопке
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// Один шаг симуляции
function step() {
  if (widget.finished) {
    return;
  }
  const game = widget.game;
  const input = readInput();

  // Движение: шаг сразу при нажатии, дальше раз в MOVE_DELAY шагов, пока клавиша зажата
  let key = null;
  if (input.up) key = "w";
  else if (input.down) key = "s";
  else if (input.left) key = "a";
  else if (input.right) key = "d";

  if (key === null) {
    widget.moveTimer = 0;
  } else if (widget.moveTimer === 0) {
    game.command(key);
    widget.moveTimer = MOVE_DELAY;
  } else {
    widget.moveTimer -= 1;
  }

  // Если кнопку отпустили или увели курсор с блока, добыча отменяется
  const mining = game.player.mining;
  if (mining !== null && (!leftDown || mouseCol !== mining.col || mouseRow !== mining.row)) {
    game.player.stopMining();
  }

  // Время идёт, ядро проверяет, закончилась ли добыча
  const before = game.player.mining;
  game.update(FRAME_MS);
  if (before !== null && game.player.mining === null && game.world.getCell(before.col, before.row) === 0) {
    // Блок добыт: добавляем эффект разрушения
    widget.effects.push({ col: before.col, row: before.row, block: before.block, steps: 0 });
  }

  // Эффекты: увеличиваем возраст, старые удаляем
  for (const effect of widget.effects) {
    effect.steps += 1;
  }
  widget.effects = widget.effects.filter((effect) => effect.steps < EFFECT_STEPS);
}

// Прозрачность эффекта: от 1 до 0
function effectAlpha(effect) {
  return 1 - effect.steps / EFFECT_STEPS;
}

// Видна ли клетка игроку
function isVisible(col, row) {
  const player = widget.game.player;
  return Math.hypot(col - player.col, row - player.row) <= VIEW_RADIUS;
}

function drawWorld(camX, camY) {
  const world = widget.game.world;
  for (let row = 0; row < WORLD_SIZE; row++) {
    for (let col = 0; col < WORLD_SIZE; col++) {
      const x = col * TILE_SIZE - camX;
      const y = row * TILE_SIZE - camY;
      // Клетки за пределами экрана не рисуем
      if (x + TILE_SIZE < 0 || x > canvas.width || y + TILE_SIZE < 0 || y > canvas.height) {
        continue;
      }
      // Клетки дальше радиуса видимости остаются тёмными
      if (!isVisible(col, row)) {
        continue;
      }
      const cell = world.getCell(col, row);
      if (cell === WOOD) {
        ctx.fillStyle = "#8B5A2B";        // дерево
      } else if (cell === STONE) {
        ctx.fillStyle = "#8C8C8C";        // камень
      } else if ((col + row) % 2 === 0) {
        ctx.fillStyle = "#4C9A3F";        // трава
      } else {
        ctx.fillStyle = "#458F39";
      }
      ctx.fillRect(x, y, TILE_SIZE - 1, TILE_SIZE - 1);
    }
  }
}

function drawPlayer(camX, camY) {
  const player = widget.game.player;
  const x = player.col * TILE_SIZE - camX;
  const y = player.row * TILE_SIZE - camY;
  ctx.fillStyle = "#288CFF";
  ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);

  // Индикатор над игроком во время добычи: кружок, который плавно мигает
  if (player.mining !== null) {
    const alpha = 0.4 + 0.6 * Math.abs(Math.sin(widget.game.time / 100));
    ctx.fillStyle = "rgba(255, 220, 60, " + alpha.toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(x + TILE_SIZE / 2, y - 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Полоска прогресса над добываемым блоком
function drawMiningProgress(camX, camY) {
  const game = widget.game;
  const mining = game.player.mining;
  if (mining === null) {
    return;
  }
  const x = mining.col * TILE_SIZE - camX;
  const y = mining.row * TILE_SIZE - camY;
  ctx.strokeStyle = "#FFDC3C";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 3, TILE_SIZE - 3);
  ctx.fillStyle = "#282828";
  ctx.fillRect(x, y - 7, TILE_SIZE, 5);
  ctx.fillStyle = "#FFC828";
  ctx.fillRect(x, y - 7, TILE_SIZE * game.player.getMiningProgress(game.time), 5);
}

// Эффекты разрушенных блоков: круг растёт и становится прозрачнее
function drawEffects(camX, camY) {
  for (const effect of widget.effects) {
    const alpha = effectAlpha(effect);
    const x = effect.col * TILE_SIZE - camX + TILE_SIZE / 2;
    const y = effect.row * TILE_SIZE - camY + TILE_SIZE / 2;
    const radius = TILE_SIZE / 2 + effect.steps;
    if (effect.block === WOOD) {
      ctx.strokeStyle = "rgba(180, 120, 60, " + alpha.toFixed(3) + ")";
    } else {
      ctx.strokeStyle = "rgba(200, 200, 200, " + alpha.toFixed(3) + ")";
    }
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawResults() {
  if (!widget.finished) {
    return;
  }
  const player = widget.game.player;
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#F0F0F0";
  ctx.textAlign = "center";
  ctx.font = "bold 32px Arial";
  ctx.fillText("Итоги игры", canvas.width / 2, 240);
  ctx.font = "22px Arial";
  ctx.fillText("Добыто блоков: " + player.mined, canvas.width / 2, 290);
  ctx.fillText("Построено блоков: " + player.placed, canvas.width / 2, 320);
  ctx.fillText("Esc - продолжить, R - новая игра", canvas.width / 2, 370);
  ctx.textAlign = "left";
}

function render() {
  // Каждый кадр начинаем с заливки фона
  ctx.fillStyle = "#101418";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const { camX, camY } = getCamera();
  drawWorld(camX, camY);
  drawEffects(camX, camY);
  drawPlayer(camX, camY);
  drawMiningProgress(camX, camY);
  drawResults();
}

// HUD: меняем текст в уже существующих элементах
function updateHud() {
  const game = widget.game;
  const player = game.player;
  document.querySelector("#position").textContent = player.col + ", " + player.row;
  document.querySelector("#wood").textContent = player.inventory.count("wood");
  document.querySelector("#stone").textContent = player.inventory.count("stone");
  document.querySelector("#selected").textContent = player.selectedBlock === WOOD ? "дерево" : "камень";
  document.querySelector("#mined").textContent = player.mined;
  document.querySelector("#placed").textContent = player.placed;
  document.querySelector("#progress").textContent =
    Math.round(player.getMiningProgress(game.time) * 100) + "%";
}

// Игровой цикл с фиксированным шагом
let last = performance.now();
let accumulator = 0;

function loop(now) {
  const deltaMs = Math.min(now - last, 100);   // защита от прыжка после сворачивания
  last = now;
  accumulator += deltaMs;

  while (accumulator >= FRAME_MS) {
    step();
    accumulator -= FRAME_MS;
  }

  render();
  updateHud();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// Кнопки сценариев
for (const btn of document.querySelectorAll("[data-scenario]")) {
  btn.addEventListener("click", () => scenarios[btn.dataset.scenario]());
}

// Глобальный объект для вызова сценариев из консоли браузера
window.SandboxWidget = { widget, scenarios };
