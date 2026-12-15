<template>
    <div class="diagram-frame overflow-x-auto rounded-lg bg-gray-50/70 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 p-3">
        <svg :viewBox="`0 0 ${W} ${layout.height}`" class="mx-auto w-full min-w-[640px]" :style="{ maxWidth: `${W}px` }" role="img" :aria-label="ariaLabel">
            <defs>
                <marker :id="markerId" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                    <path d="M0,0 L10,5 L0,10 z" class="fill-gray-400 dark:fill-gray-500" />
                </marker>
            </defs>

            <!-- Boxes first, so arrows are never hidden under one -->
            <g v-for="(box, i) in layout.boxes" :key="i">
                <rect :x="box.x" :y="box.y" :width="box.w" :height="box.h" rx="6" class="fill-white dark:fill-gray-800" :class="TONES[box.step.tone].border" stroke-width="1.3" />
                <path :d="`M${box.x},${box.y + 6} a6,6 0 0 1 6,-6 h${box.w - 12} a6,6 0 0 1 6,6 v${HEADER - 6} h${-box.w} z`" :class="TONES[box.step.tone].band" />
                <text :x="box.x + 10" :y="box.y + 15" font-size="9" font-weight="700" letter-spacing=".06em" class="fill-white">{{ String(i + 1).padStart(2, '0') }} · {{ box.step.actor.toUpperCase() }}</text>
                <text v-for="(line, l) in box.title" :key="`t${l}`" :x="box.x + 10" :y="box.y + HEADER + 16 + l * TITLE_LH" font-size="11.5" font-weight="700" class="fill-gray-900 dark:fill-gray-100">{{ line }}</text>
                <template v-for="(point, p) in box.points" :key="`p${p}`">
                    <text v-for="(line, l) in point.lines" :key="`p${p}l${l}`" :x="box.x + (l === 0 ? 10 : 18)" :y="point.y + l * POINT_LH" font-size="9.5" class="fill-gray-600 dark:fill-gray-300">{{ l === 0 ? `• ${line}` : line }}</text>
                </template>
            </g>

            <g fill="none" stroke-width="1.5" class="stroke-gray-400 dark:stroke-gray-500">
                <path v-for="(d, i) in layout.arrows" :key="i" :d="d" :marker-end="`url(#${markerId})`" />
            </g>
        </svg>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { TONES, wrap, type Tone } from './tones';

export interface FlowStep {
    actor: string;
    tone: Tone;
    title: string;
    points: string[];
}

/**
 * A process flow drawn from its steps: boxes left to right (a new row after `perRow`), each headed by who does it, then
 * its title and points; arrows follow the order, turning down to the next row.
 */
const props = withDefaults(defineProps<{ steps: FlowStep[]; perRow?: number; label?: string }>(), { perRow: 4, label: '' });

const W = 960;
const PAD = 16;
const GAP = 34;
const ROW_GAP = 44;
const HEADER = 22;
const TITLE_LH = 15;
const POINT_LH = 12.5;

const markerId = `flow-${Math.random().toString(36).slice(2, 8)}`;

const layout = computed(() => {
    const cols = Math.min(props.perRow, Math.max(1, props.steps.length));
    const w = (W - PAD * 2 - GAP * (cols - 1)) / cols;
    const titleChars = Math.floor((w - 20) / 6.4);
    const pointChars = Math.floor((w - 28) / 5.0);

    // Measure every box, then give each row its tallest height
    const measured = props.steps.map((step) => {
        const title = wrap(step.title, titleChars);
        const points = step.points.map((point) => wrap(point, pointChars));
        const pointLines = points.reduce((n, lines) => n + lines.length, 0);
        const h = HEADER + 12 + title.length * TITLE_LH + 6 + pointLines * POINT_LH + (points.length - 1) * 3 + 12;
        return { step, title, points, h };
    });

    const rows: number[] = [];
    measured.forEach((m, i) => {
        const r = Math.floor(i / cols);
        rows[r] = Math.max(rows[r] ?? 0, m.h);
    });

    let y = PAD;
    const rowTops = rows.map((h) => {
        const top = y;
        y += h + ROW_GAP;
        return top;
    });

    const boxes = measured.map((m, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const bx = PAD + c * (w + GAP);
        const by = rowTops[r];
        let py = by + HEADER + 12 + m.title.length * TITLE_LH + 12;
        const points = m.points.map((lines) => {
            const point = { lines, y: py };
            py += lines.length * POINT_LH + 3;
            return point;
        });
        return { step: m.step, title: m.title, points, x: bx, y: by, w, h: rows[r] };
    });

    const arrows: string[] = [];
    boxes.forEach((box, i) => {
        const next = boxes[i + 1];
        if (!next) return;
        if (next.y === box.y) {
            const ay = box.y + HEADER + 18;
            arrows.push(`M${box.x + box.w},${ay} L${next.x},${ay}`);
        } else {
            // Down from this box, across the gap between rows, down into the first box of the next row
            const fromX = box.x + box.w / 2;
            const midY = box.y + box.h + ROW_GAP / 2;
            const toX = next.x + next.w / 2;
            arrows.push(`M${fromX},${box.y + box.h} L${fromX},${midY} L${toX},${midY} L${toX},${next.y}`);
        }
    });

    return { boxes, arrows, height: y - ROW_GAP + PAD };
});

const ariaLabel = computed(() => props.label || props.steps.map((s, i) => `Step ${i + 1}, ${s.actor}: ${s.title}`).join('. '));
</script>
