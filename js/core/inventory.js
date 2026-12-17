// inventory.js
// Класс Inventory: ресурсы игрока, например {wood: 0, stone: 0}.

export class Inventory {
    constructor(items = {}) {
        this.items = { wood: items.wood ?? 0, stone: items.stone ?? 0 };
    }

    add(name, amount = 1) {
        this.items[name] = this.count(name) + amount;
    }

    // Убирает ресурсы, если их хватает. Возвращает true, если получилось.
    remove(name, amount = 1) {
        if (!this.has(name, amount)) {
            return false;
        }
        this.items[name] -= amount;
        return true;
    }

    has(name, amount = 1) {
        return this.count(name) >= amount;
    }

    count(name) {
        return this.items[name] ?? 0;
    }
}
