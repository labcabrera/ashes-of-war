/**
 * Shapes to draw a part of a grid of points over the table.
 */
interface Grid {
  columns: number;
  rows: number;
  /** Inches between points. */
  step: number;
  /** By rows, from the top left corner. */
  values: readonly number[];
}

/** Area of the points with a value of 1 or less, and its outline between those of the grid. */
export function gridArea({ columns, rows, step, values }: Grid): { area: string; line: string } {
  const text = (x: number, y: number) => `${(x * step).toFixed(2)} ${(y * step).toFixed(2)}`;
  let [area, line] = ['', ''];
  for (let row = 0; row < rows - 1; row += 1) {
    /** Whole squares in a row are drawn as one rectangle. */
    let since: number | undefined;
    const close = (column: number) => {
      if (since !== undefined) area += `M${text(since, row)}L${text(column, row)}L${text(column, row + 1)}L${text(since, row + 1)}Z`;
      since = undefined;
    };
    for (let column = 0; column < columns - 1; column += 1) {
      const corners = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([x, y]) => ({
        x: column + x, y: row + y, value: values[(row + y) * columns + column + x]!,
      }));
      if (corners.every(({ value }) => value <= 1)) {
        since ??= column;
        continue;
      }
      close(column);
      if (corners.every(({ value }) => value > 1)) continue;
      const shape: string[] = [];
      const limits: string[] = [];
      corners.forEach((from, index) => {
        const to = corners[(index + 1) % 4]!;
        if (from.value <= 1) shape.push(text(from.x, from.y));
        if (from.value <= 1 === to.value <= 1) return;
        const share = Number.isFinite(from.value + to.value) ? (1 - from.value) / (to.value - from.value) : 0.5;
        const limit = text(from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share);
        shape.push(limit);
        limits.push(limit);
      });
      area += `M${shape.join('L')}Z`;
      // From where it leaves the zone to where it enters again.
      if (corners[0]!.value > 1) limits.push(limits.shift()!);
      for (let index = 0; index < limits.length; index += 2) line += `M${limits[index]}L${limits[index + 1]}`;
    }
    close(columns - 1);
  }
  return { area, line };
}
