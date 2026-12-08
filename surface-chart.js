/* Surveyed ground in metre coordinates. Each row stores joined, half-open intervals. */
class SurfaceChart {
  constructor(radius) {
    this.radius = radius;
    this.rows = new Map();
    this.bounds = null;
    this.lastX = this.lastY = null;
  }

  addSpan(y, left, right) {
    const row = this.rows.get(y) || [];
    let first = 0;
    while (first < row.length && row[first][1] < left) first++;
    if (first < row.length && row[first][0] <= left && row[first][1] >= right) return false;
    let end = first;
    while (end < row.length && row[end][0] <= right) {
      left = Math.min(left, row[end][0]);
      right = Math.max(right, row[end][1]);
      end++;
    }
    row.splice(first, end - first, [left, right]);
    this.rows.set(y, row);
    if (!this.bounds) this.bounds = {left, right, top:y, bottom:y+1};
    else {
      this.bounds.left = Math.min(this.bounds.left, left);
      this.bounds.right = Math.max(this.bounds.right, right);
      this.bounds.top = Math.min(this.bounds.top, y);
      this.bounds.bottom = Math.max(this.bounds.bottom, y+1);
    }
    return true;
  }

  visit(point) {
    const x = Math.floor(point.x), y = Math.floor(point.y);
    if (x === this.lastX && y === this.lastY) return false;
    this.lastX = x;
    this.lastY = y;
    let changed = false;
    for (let dy = -this.radius; dy <= this.radius; dy++) {
      const reach = Math.floor(Math.sqrt(this.radius ** 2 - dy ** 2));
      if (this.addSpan(y + dy, x - reach, x + reach + 1)) changed = true;
    }
    return changed;
  }

  contains(point) {
    const row = this.rows.get(Math.floor(point.y));
    return !!row?.some(([left, right]) => point.x >= left && point.x < right);
  }

  restore(rows) {
    if (!Array.isArray(rows)) return;
    for (const entry of rows) {
      if (!Array.isArray(entry)) continue;
      const [y, row] = entry;
      if (!Number.isSafeInteger(y) || !Array.isArray(row)) continue;
      for (const span of row) {
        if (!Array.isArray(span)) continue;
        const [left, right] = span;
        if (Number.isSafeInteger(left) && Number.isSafeInteger(right) && right > left)
          this.addSpan(y, left, right);
      }
    }
  }
}
