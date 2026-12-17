// rect.js
// Класс Rect: прямоугольник, замена pygame.Rect для проверки столкновений.

export class Rect {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
    }

    // Центр прямоугольника
    get centerx() { return this.x + this.w / 2; }
    get centery() { return this.y + this.h / 2; }

    // Сдвиг возвращает НОВЫЙ прямоугольник, исходный не меняется (как в pygame)
    move(dx, dy) {
        return new Rect(this.x + dx, this.y + dy, this.w, this.h);
    }

    // Пересекаются ли два прямоугольника
    colliderect(other) {
        return this.x < other.x + other.w && this.x + this.w > other.x &&
            this.y < other.y + other.h && this.y + this.h > other.y;
    }

    // Попадает ли точка внутрь прямоугольника
    collidepoint(px, py) {
        return px >= this.x && px < this.x + this.w && py >= this.y && py < this.y + this.h;
    }
}
