import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Isometric line drawing of a wall calendar for the admin login page. Days with
 * an event stand out from the page; the days near the pointer push out further.
 * Colors come from `--figure-plate`, the background it sits on.
 */

type Point = [x: number, y: number];

const COLS = 7;
const ROWS = 5;
const CELL = 34;
const GAP = 5;
const PITCH = CELL + GAP;
const PAD = 14;
const WIDTH = COLS * PITCH - GAP + PAD * 2;
const HEADER = 40;
const HEIGHT = ROWS * PITCH - GAP + PAD * 2 + HEADER;
const THICK = 12;

// A month that starts on Tuesday and has 30 days.
const FIRST = 2;
const DAYS = 30;
const TODAY = 16;
/** Day of the month -> how many events are drawn on it. */
const EVENTS: Record<number, number> = {
	3: 1,
	9: 2,
	12: 1,
	16: 3,
	20: 1,
	25: 2,
};

const FLAT = 2;
const RAISED = 11;
const PUSH = 16;
const REACH = 2.4;

/** 3D to screen. x runs along the calendar, y toward the viewer, z up. */
const project = (x: number, y: number, z: number): Point => [
	(x - y) * 0.866,
	(x + y) * 0.42 - z,
];

const path = (points: Point[]) =>
	`M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

/** Outline of a rounded rectangle on the calendar's face, at depth y. */
const face = (
	x: number,
	z: number,
	w: number,
	h: number,
	r: number,
	y: number,
) => {
	const points: Point[] = [];
	const corners = [
		[x + w - r, z + h - r, 0],
		[x + r, z + h - r, 90],
		[x + r, z + r, 180],
		[x + w - r, z + r, 270],
	];
	for (const [cx, cz, start] of corners) {
		for (let a = 0; a <= 90; a += 15) {
			const t = ((start + a) * Math.PI) / 180;
			points.push(project(cx + r * Math.cos(t), y, cz + r * Math.sin(t)));
		}
	}
	return points;
};

/** Convex hull, used as the silhouette of a plate with thickness. */
const hull = (points: Point[]) => {
	const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const half = (list: Point[]) => {
		const out: Point[] = [];
		for (const p of list) {
			while (out.length > 1) {
				const [a, b] = [out[out.length - 2], out[out.length - 1]];
				const cross =
					(b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
				if (cross > 0) break;
				out.pop();
			}
			out.push(p);
		}
		return out.slice(0, -1);
	};
	return [...half(sorted), ...half(sorted.reverse())];
};

const plate = (
	x: number,
	z: number,
	w: number,
	h: number,
	r: number,
	from: number,
	to: number,
) => ({
	outline: path(
		hull([...face(x, z, w, h, r, from), ...face(x, z, w, h, r, to)]),
	),
	front: path(face(x, z, w, h, r, to)),
});

const cells = Array.from({ length: DAYS }, (_, i) => {
	const day = i + 1;
	const slot = i + FIRST;
	const col = slot % COLS;
	const row = Math.floor(slot / COLS);
	return {
		day,
		col,
		row,
		x: PAD + col * PITCH,
		z: PAD + (ROWS - 1 - row) * PITCH,
		rest: EVENTS[day] ? RAISED : FLAT,
	};
	// Paint back to front: lower rows first, then left to right.
}).sort((a, b) => b.row - a.row || a.col - b.col);

type Cell = (typeof cells)[number];

const drawCell = (cell: Cell, depth: number) => {
	const { outline, front } = plate(
		cell.x,
		cell.z,
		CELL,
		CELL,
		5,
		THICK,
		THICK + depth,
	);
	const marks = Array.from({ length: EVENTS[cell.day] ?? 0 }, (_, i) =>
		path(
			face(
				cell.x + 7,
				cell.z + 22 - i * 7,
				i === 1 ? 13 : 20,
				3,
				1.4,
				THICK + depth,
			),
		),
	).join("");
	return [outline, front, marks];
};

const board = plate(0, 0, WIDTH, HEIGHT, 10, 0, THICK);
const headerZ = HEIGHT - HEADER;
const header = plate(0, headerZ, WIDTH, HEADER, 10, THICK, THICK + 6);
const title = path(face(PAD, headerZ + 16, 92, 8, 4, THICK + 6));
const rings = [0.2, 0.4, 0.6, 0.8].map((t) => {
	const x = WIDTH * t;
	const loop = Array.from({ length: 19 }, (_, i) => {
		const a = (i / 18) * Math.PI * 1.25 - Math.PI * 0.25;
		return project(x, 9 + 13 * Math.cos(a), HEIGHT - 4 + 15 * Math.sin(a));
	});
	return `M${loop.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join("L")}`;
});

const BOX = {
	x: -44,
	y: -HEIGHT - 24,
	w: WIDTH * 0.866 + 60,
	h: HEIGHT + WIDTH * 0.42 + 56,
};

const EDGE = "rgb(255 255 255 / 0.75)";
const MID = "rgb(255 255 255 / 0.45)";
const line = { fill: "var(--figure-plate)", strokeWidth: 1 };

export const CalendarFigure = ({ className }: { className?: string }) => {
	const svgRef = useRef<SVGSVGElement>(null);

	useEffect(() => {
		const svg = svgRef.current;
		if (!svg) return;
		const groups = cells.map(
			(c) => svg.querySelector<SVGGElement>(`[data-day="${c.day}"]`)?.children,
		);
		const depth = cells.map((c) => c.rest);
		const speed = cells.map(() => 0);
		const target = cells.map((c) => c.rest);
		const still = window.matchMedia("(prefers-reduced-motion: reduce)");
		let active = TODAY;
		let frame = 0;
		let last = 0;

		const draw = (i: number) => {
			const paths = drawCell(cells[i], depth[i]);
			paths.forEach((d, n) => {
				groups[i]?.[n]?.setAttribute("d", d);
			});
		};
		const tick = (now: number) => {
			const dt = Math.min(0.032, (now - last) / 1000);
			last = now;
			let moving = false;
			for (let i = 0; i < cells.length; i++) {
				const gap = target[i] - depth[i];
				if (Math.abs(gap) < 0.02 && Math.abs(speed[i]) < 0.02) continue;
				speed[i] += (gap * 100 - speed[i] * 18) * dt;
				depth[i] = still.matches ? target[i] : depth[i] + speed[i] * dt;
				if (still.matches) speed[i] = 0;
				draw(i);
				moving = true;
			}
			frame = moving ? requestAnimationFrame(tick) : 0;
		};
		const wake = () => {
			if (frame) return;
			last = performance.now();
			frame = requestAnimationFrame(tick);
		};
		const highlight = (day: number) => {
			if (day === active) return;
			for (const [d, color] of [
				[active, EDGE],
				[day, "#fff"],
			] as const) {
				const g = svg.querySelector<SVGGElement>(`[data-day="${d}"]`);
				g?.setAttribute("stroke", color);
				g?.setAttribute("stroke-width", d === day ? "1.8" : "1");
			}
			active = day;
		};

		const move = (e: PointerEvent) => {
			const matrix = svg.getScreenCTM();
			if (!matrix) return;
			const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
				matrix.inverse(),
			);
			// Read the pointer against the calendar's flat page, which never moves.
			const x = p.x / 0.866 + THICK;
			const z = (x + THICK) * 0.42 - p.y;
			const col = (x - PAD - CELL / 2) / PITCH;
			const row = ROWS - 1 - (z - PAD - CELL / 2) / PITCH;
			let nearest = cells[0];
			let best = Number.POSITIVE_INFINITY;
			cells.forEach((c, i) => {
				const distance = Math.hypot(c.col - col, c.row - row);
				if (distance < best) {
					best = distance;
					nearest = c;
				}
				const pull = Math.max(0, 1 - distance / REACH);
				target[i] = c.rest + PUSH * pull * pull;
			});
			highlight(best < REACH ? nearest.day : TODAY);
			wake();
		};
		const leave = () => {
			cells.forEach((c, i) => {
				target[i] = c.rest;
			});
			highlight(TODAY);
			wake();
		};

		svg.addEventListener("pointermove", move);
		svg.addEventListener("pointerleave", leave);
		return () => {
			cancelAnimationFrame(frame);
			svg.removeEventListener("pointermove", move);
			svg.removeEventListener("pointerleave", leave);
		};
	}, []);

	return (
		<svg
			ref={svgRef}
			viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`}
			className={cn("h-auto w-full", className)}
			strokeLinejoin="round"
			strokeLinecap="round"
			aria-hidden="true"
		>
			<g {...line} stroke={EDGE}>
				<path d={board.outline} />
				<path d={board.front} stroke={MID} />
				<path d={header.outline} />
				<path d={header.front} stroke={MID} />
				<path d={title} stroke={MID} />
			</g>
			{cells.map((cell) => {
				const [outline, front, marks] = drawCell(cell, cell.rest);
				const today = cell.day === TODAY;
				return (
					<g
						key={cell.day}
						data-day={cell.day}
						{...line}
						stroke={today ? "#fff" : EDGE}
						strokeWidth={today ? 1.8 : 1}
					>
						<path d={outline} />
						<path d={front} strokeOpacity={0.6} />
						<path d={marks} />
					</g>
				);
			})}
			<g fill="none" stroke={EDGE} strokeWidth={1.4}>
				{rings.map((d) => (
					<path key={d} d={d} />
				))}
			</g>
		</svg>
	);
};
