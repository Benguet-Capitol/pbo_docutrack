<template>
    <div class="diagram-frame overflow-x-auto rounded-lg bg-gray-50/70 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 p-3">
        <svg :viewBox="`0 0 ${W} ${layout.height}`" class="mx-auto w-full min-w-[640px]" :style="{ maxWidth: `${W}px` }" role="img" :aria-label="ariaLabel">
            <defs>
                <marker :id="markerId" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                    <path d="M0,0 L10,5 L0,10 z" class="fill-gray-400 dark:fill-gray-500" />
                </marker>
            </defs>

            <g v-for="(node, i) in layout.nodes" :key="i">
                <rect :x="node.x" :y="node.y" :width="node.w" :height="NODE_H" rx="21" :class="[TONES[node.state.tone].soft, TONES[node.state.tone].border]" stroke-width="1.5" />
                <circle :cx="node.x + 18" :cy="node.y + NODE_H / 2" r="5" :class="TONES[node.state.tone].band" />
                <text :x="node.x + 30" :y="node.y + NODE_H / 2 + 4" font-size="12" font-weight="700" class="fill-gray-900 dark:fill-gray-100">{{ node.state.label }}</text>
                <text v-for="(line, l) in node.note" :key="l" :x="node.x + node.w / 2" :y="node.y + NODE_H + 14 + l * 11" text-anchor="middle" font-size="9" font-style="italic" class="fill-gray-500 dark:fill-gray-400">{{ line }}</text>
            </g>

            <g v-for="(edge, i) in layout.edges" :key="`e${i}`">
                <path :d="edge.d" fill="none" stroke-width="1.5" class="stroke-gray-400 dark:stroke-gray-500" :stroke-dasharray="edge.dashed ? '4 3' : undefined" :marker-end="`url(#${markerId})`" />
                <text v-if="edge.label" :x="edge.lx" :y="edge.ly" text-anchor="middle" font-size="9.5" font-weight="600" class="fill-emerald-700 dark:fill-emerald-400">{{ edge.label }}</text>
            </g>
        </svg>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { TONES, wrap, type Tone } from './tones';

export interface LifecycleState {
    label: string;
    tone: Tone;
    /** The action that leads here from the state before (drawn on the arrow) */
    via?: string;
    /** A short line under the state */
    note?: string;
}
export interface LifecycleLoop {
    /** Index of the state the arrow leaves, and of the one it returns to (dashed, drawn under the row) */
    from: number;
    to: number;
    label: string;
}

/** A record's statuses in order, left to right, with the action on each arrow; loops back are dashed arrows below */
const props = withDefaults(defineProps<{ states: LifecycleState[]; loops?: LifecycleLoop[]; label?: string }>(), { loops: () => [], label: '' });

const W = 960;
const PAD = 16;
const NODE_H = 42;
const TOP = 34;

const markerId = `life-${Math.random().toString(36).slice(2, 8)}`;

const layout = computed(() => {
    const n = props.states.length;
    const widths = props.states.map((s) => Math.max(120, s.label.length * 7.4 + 48));
    const total = widths.reduce((a, b) => a + b, 0);
    const gap = n > 1 ? Math.max(40, (W - PAD * 2 - total) / (n - 1)) : 0;
    const scale = total + gap * (n - 1) > W - PAD * 2 ? (W - PAD * 2 - gap * (n - 1)) / total : 1;

    let x = PAD;
    const nodes = props.states.map((state, i) => {
        const w = widths[i] * scale;
        const node = { state, x, y: TOP, w, note: state.note ? wrap(state.note, Math.floor(w / 4.6)) : [] };
        x += w + gap;
        return node;
    });

    const edges: Array<{ d: string; label?: string; lx: number; ly: number; dashed?: boolean }> = [];
    nodes.forEach((node, i) => {
        const next = nodes[i + 1];
        if (!next) return;
        const y = TOP + NODE_H / 2;
        edges.push({ d: `M${node.x + node.w},${y} L${next.x},${y}`, label: next.state.via, lx: (node.x + node.w + next.x) / 2, ly: TOP - 8 });
    });

    const noteLines = Math.max(0, ...nodes.map((node) => node.note.length));
    let bottom = TOP + NODE_H + (noteLines ? noteLines * 11 + 10 : 0);
    props.loops.forEach((loop, k) => {
        const from = nodes[loop.from];
        const to = nodes[loop.to];
        if (!from || !to) return;
        const y = bottom + 18 + k * 26;
        const fx = from.x + from.w / 2;
        const tx = to.x + to.w / 2;
        edges.push({ d: `M${fx},${TOP + NODE_H} L${fx},${y} L${tx},${y} L${tx},${TOP + NODE_H}`, label: loop.label, lx: (fx + tx) / 2, ly: y - 5, dashed: true });
        if (k === props.loops.length - 1) bottom = y;
    });

    return { nodes, edges, height: bottom + PAD + 4 };
});

const ariaLabel = computed(() => props.label || props.states.map((s) => (s.via ? `${s.via}, then ${s.label}` : s.label)).join('; '));
</script>
