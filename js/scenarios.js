// scenarios.js
// Вызываемые сценарии: именованные функции, которые меняют состояние виджета.

export function createScenarios(widget) {
  return {
    // Новый случайный мир и новая партия
    newWorld() {
      widget.restart();
    },

    // Добавить ресурсы в инвентарь
    giveResources(wood = 5, stone = 5) {
      widget.game.player.inventory.add("wood", wood);
      widget.game.player.inventory.add("stone", stone);
    },

    // Показать или скрыть экран итогов
    showResults() {
      widget.finished = !widget.finished;
      widget.game.player.stopMining();
    },
  };
}
