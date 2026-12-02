export type Point = { x: number; y: number };
export const size = 20;
export const initialBody = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
export const east = { x: 1, y: 0 };

export function placeFood(body: Point[]) {
  const occupied = new Set(body.map(p => p.y * size + p.x));
  const free = Array.from({ length: size * size }, (_, i) => i).filter(i => !occupied.has(i));
  if (!free.length) return null;
  const cell = free[Math.floor(Math.random() * free.length)];
  return { x: cell % size, y: Math.floor(cell / size) };
}

export function advance(body: Point[], direction: Point, food: Point | null) {
  const head = {
    x: (body[0].x + direction.x + size) % size,
    y: (body[0].y + direction.y + size) % size
  };
  const ate = head.x === food?.x && head.y === food.y;
  const rest = ate ? body : body.slice(0, -1);
  const crashed = rest.some(p => p.x === head.x && p.y === head.y);
  return { body: crashed ? body : [head, ...rest], ate, crashed };
}
