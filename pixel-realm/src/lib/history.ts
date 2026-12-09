export type Stroke = [number, number, number, number][]; // x, y, prev, next
export class History {
  undoS: Stroke[] = []; redoS: Stroke[] = [];
  push(s: Stroke) { if (s.length) { this.undoS.push(s); this.redoS = []; } }
  undo() { const s = this.undoS.pop(); if (s) this.redoS.push(s); return s; }
  redo() { const s = this.redoS.pop(); if (s) this.undoS.push(s); return s; }
  clear() { this.undoS = []; this.redoS = []; }
}
