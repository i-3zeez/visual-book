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

/**
 * يُبعد العقد المتلاصقة حتى لا تقلّ المسافة بين أي اثنتين عن minDist (وحدات التخطيط).
 * يُطبَّق بعد محاكاة القوى، فيحافظ على الشكل العام ويفكّ التكتّلات.
 */
export function separateNodes(nodes: LayoutNode[], minDist = 26, size = 1000): LayoutNode[] {
  const p = nodes.map((n) => ({ ...n }));
  for (let it = 0; it < 80; it++) {
    let moved = false;
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        let dx = p[j].x - p[i].x, dy = p[j].y - p[i].y;
        let d = Math.hypot(dx, dy);
        if (d >= minDist) continue;
        if (d < 0.01) { dx = 1; dy = (i % 2 ? 1 : -1) * 0.5; d = Math.hypot(dx, dy); }
        const push = (minDist - d) / 2;
        p[i].x -= (dx / d) * push; p[i].y -= (dy / d) * push;
        p[j].x += (dx / d) * push; p[j].y += (dy / d) * push;
        moved = true;
      }
    if (!moved) break;
  }
  const pad = 30;
  return p.map((n) => ({ ...n, x: Math.round(Math.min(size - pad, Math.max(pad, n.x))), y: Math.round(Math.min(size - pad, Math.max(pad, n.y))) }));
}

/** درجات التكبير التي تُكشف عندها الأسماء تدريجياً */
export const LABEL_ZOOMS = [1, 1.6, 2.5, 4, 6, 9] as const;

/**
 * لكل علَم أصغر تكبير يظهر عنده اسمه دون أن يتداخل مع اسم آخر.
 * الأعلام الأكثر علاقات تأخذ مكانها أولاً، فتظهر أسماؤهم في النظرة العامة،
 * وتتكشّف البقية مع التكبير. refPx: عرض اللوحة المرجعي بالبكسل لوحدات 1000.
 */
export function labelZooms(nodes: { id: string; x: number; y: number; name: string; degree: number }[], refPx = 780, size = 1000): Map<string, number> {
  const k0 = size / refPx;
  const box = (n: { x: number; y: number; name: string }, z: number) => {
    const u = k0 / z, w = (n.name.length * 7 + 8) * u, off = 11 * u, h = 18 * u;
    return { x0: n.x - w / 2, x1: n.x + w / 2, y0: n.y + off, y1: n.y + off + h };
  };
  const order = [...nodes].sort((a, b) => b.degree - a.degree || a.name.length - b.name.length);
  const placed: { n: (typeof nodes)[number]; li: number }[] = [];
  const out = new Map<string, number>();
  for (const n of order) {
    let level = LABEL_ZOOMS.length - 1;
    for (let li = 0; li < LABEL_ZOOMS.length; li++) {
      const z = LABEL_ZOOMS[li], r = box(n, z);
      // لا يتداخل مع أي اسم يظهر عند هذا التكبير، ولا مع دوائر الأعلام الأخرى
      const clash = placed.some((q) => {
        if (q.li > li) return false;
        const b = box(q.n, z);
        return r.x0 < b.x1 && r.x1 > b.x0 && r.y0 < b.y1 && r.y1 > b.y0;
      }) || nodes.some((m) => m.id !== n.id && m.x > r.x0 - 4 && m.x < r.x1 + 4 && m.y > r.y0 - 4 && m.y < r.y1 + 4);
      if (!clash) { level = li; break; }
    }
    placed.push({ n, li: level });
    out.set(n.id, LABEL_ZOOMS[level]);
  }
  return out;
}
