/**
 * تخطيط شبكة العلاقات وقت البناء: محاكاة قوى بسيطة حتمية (نفس النتيجة في كل بناء)،
 * فتصل الصفحة إلى المتصفح بإحداثيات جاهزة دون مكتبات.
 */
export interface LayoutNode { id: string; x: number; y: number; group: number }
export interface LayoutEdge { from: string; to: string }

export function layoutNetwork(ids: string[], edges: LayoutEdge[], groupOf: (id: string) => number, size = 1000): LayoutNode[] {
  const n = ids.length;
  if (!n) return [];
  const index = new Map(ids.map((id, i) => [id, i]));
  // البداية: دائرة مرتّبة حسب المجموعة (المجال) كي تتجاور المجالات
  const order = ids.map((id, i) => ({ i, g: groupOf(id) })).sort((a, b) => a.g - b.g || a.i - b.i);
  const pos = new Array(n).fill(null).map(() => ({ x: 0, y: 0 }));
  order.forEach(({ i }, k) => {
    const a = (2 * Math.PI * k) / n;
    pos[i] = { x: Math.cos(a) * size * 0.35, y: Math.sin(a) * size * 0.35 };
  });
  const E = edges.map((e) => [index.get(e.from)!, index.get(e.to)!]).filter(([a, b]) => a != null && b != null);
  const k = Math.sqrt((size * size) / n) * 0.55;
  let temp = size / 10;
  for (let it = 0; it < 400; it++) {
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        let dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y;
        let d = Math.hypot(dx, dy);
        if (d < 0.01) { dx = 0.01 * (i - j); dy = 0.01; d = Math.hypot(dx, dy); }
        const f = (k * k) / d;
        disp[i].x += (dx / d) * f; disp[i].y += (dy / d) * f;
        disp[j].x -= (dx / d) * f; disp[j].y -= (dy / d) * f;
      }
    for (const [a, b] of E) {
      const dx = pos[a].x - pos[b].x, dy = pos[a].y - pos[b].y;
      const d = Math.max(Math.hypot(dx, dy), 0.01);
      const f = (d * d) / k;
      disp[a].x -= (dx / d) * f; disp[a].y -= (dy / d) * f;
      disp[b].x += (dx / d) * f; disp[b].y += (dy / d) * f;
    }
    for (let i = 0; i < n; i++) {
      // جاذبية نحو المركز تمنع العقد المعزولة من الابتعاد
      disp[i].x -= pos[i].x * 0.04 * k / 10; disp[i].y -= pos[i].y * 0.04 * k / 10;
      const d = Math.max(Math.hypot(disp[i].x, disp[i].y), 0.01);
      pos[i].x += (disp[i].x / d) * Math.min(d, temp);
      pos[i].y += (disp[i].y / d) * Math.min(d, temp);
    }
    temp = Math.max(temp * 0.985, 1);
  }
  // تطبيع إلى المربع [pad, size-pad]
  const pad = size * 0.06;
  const xs = pos.map((p) => p.x), ys = pos.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const s = (size - 2 * pad) / Math.max(maxX - minX, maxY - minY, 1);
  const offX = (size - (maxX - minX) * s) / 2, offY = (size - (maxY - minY) * s) / 2;
  return ids.map((id, i) => ({
    id,
    x: Math.round((pos[i].x - minX) * s + offX),
    y: Math.round((pos[i].y - minY) * s + offY),
    group: groupOf(id),
  }));
}
