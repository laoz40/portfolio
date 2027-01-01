import { prefersReducedMotion } from "./motionPreferences";

type CardState = {
	frame: HTMLElement;
	sheet: HTMLElement;
	shadow: HTMLElement | null;
	sheen: HTMLElement | null;
	width: number;
	height: number;
	hovering: boolean;
	targetNx: number;
	targetNy: number;
	targetActive: number;
	currentNx: number;
	currentNy: number;
	currentActive: number;
	rafId: number | null;
	lastTime: number;
};

// Target ~10px apparent lift on screen (8-12px range) while keeping tape at (50%, 0%) stationary.
const MAX_Z_LIFT_PX = 26;
const MAX_TILT_RAD = 0.085; // ~4.9deg safety cap for very short cards
const PERSPECTIVE_PX = 1150;
const TRACK_SPEED = 11;
const RETURN_SPEED = 6.5;
const SETTLE_EPSILON = 0.001;

const activeCards = new Set<CardState>();

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

function canUsePaperHover(): boolean {
	if (prefersReducedMotion()) {
		return false;
	}
	return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function applyPaperState(state: CardState): void {
	const { sheet, shadow, sheen, width, height, currentNx, currentNy, currentActive } = state;

	if (currentActive <= SETTLE_EPSILON) {
		sheet.style.transform = "";
		sheet.style.willChange = "";
		if (shadow) {
			shadow.style.opacity = "";
			shadow.style.transform = "";
			shadow.style.willChange = "";
		}
		if (sheen) {
			sheen.style.opacity = "";
		}
		return;
	}

	const verticalTaper = Math.pow(clamp(currentNy, 0, 1), 1.35);
	const absX = Math.abs(currentNx);

	// Bottom-center lifts evenly across bottom; corners bias toward the nearby side
	// while keeping the opposite side close to the desk and the top tape stationary.
	const lxNorm = verticalTaper * (1 - 0.45 * absX * absX) * currentActive;
	const lyNorm = currentNx * 0.45 * (0.2 + 0.8 * verticalTaper) * currentActive;

	const safeHeight = Math.max(height, 160);
	const safeHalfWidth = Math.max(width * 0.5, 120);

	const rxRad = Math.asin(Math.min(Math.sin(MAX_TILT_RAD), (lxNorm * MAX_Z_LIFT_PX) / safeHeight));
	const ryRad = -Math.asin(
		clamp(
			(lyNorm * MAX_Z_LIFT_PX) / safeHalfWidth,
			-Math.sin(MAX_TILT_RAD),
			Math.sin(MAX_TILT_RAD),
		),
	);

	const rxDeg = (rxRad * 180) / Math.PI;
	const ryDeg = (ryRad * 180) / Math.PI;

	sheet.style.willChange = "transform";
	sheet.style.transform = `perspective(${PERSPECTIVE_PX}px) rotateX(${rxDeg.toFixed(3)}deg) rotateY(${ryDeg.toFixed(3)}deg)`;

	const liftIntensity = clamp(lxNorm + Math.abs(lyNorm), 0, 1);

	if (shadow) {
		const shadowOriginX = 50 + currentNx * 36;
		const shadowOriginY = 22 + currentNy * 74;
		const shadowShiftX = currentNx * 9 * liftIntensity;
		const shadowShiftY = (4 + 8 * verticalTaper) * liftIntensity;
		const shadowScale = 0.96 + 0.06 * liftIntensity;

		shadow.style.willChange = "transform, opacity";
		shadow.style.setProperty("--shadow-x", `${shadowOriginX.toFixed(1)}%`);
		shadow.style.setProperty("--shadow-y", `${shadowOriginY.toFixed(1)}%`);
		shadow.style.opacity = liftIntensity.toFixed(3);
		shadow.style.transform = `translate3d(${shadowShiftX.toFixed(2)}px, ${shadowShiftY.toFixed(2)}px, 0) scale(${shadowScale.toFixed(4)})`;
	}

	if (sheen) {
		const sheenX = 50 + currentNx * 42;
		const sheenY = 12 + currentNy * 86;
		sheen.style.setProperty("--sheen-x", `${sheenX.toFixed(1)}%`);
		sheen.style.setProperty("--sheen-y", `${sheenY.toFixed(1)}%`);
		sheen.style.opacity = (liftIntensity * 0.7).toFixed(3);
	}
}

function stopCardAnimation(state: CardState): void {
	if (state.rafId !== null) {
		window.cancelAnimationFrame(state.rafId);
		state.rafId = null;
	}
}

function resetCard(state: CardState): void {
	stopCardAnimation(state);
	state.hovering = false;
	state.targetActive = 0;
	state.currentActive = 0;
	state.targetNx = 0;
	state.targetNy = 0;
	state.currentNx = 0;
	state.currentNy = 0;
	applyPaperState(state);
}

function stepCard(state: CardState, now: number): void {
	const dt = Math.min(0.05, Math.max(0.001, (now - state.lastTime) / 1000));
	state.lastTime = now;

	const speed = state.hovering ? TRACK_SPEED : RETURN_SPEED;
	const factor = 1 - Math.exp(-speed * dt);

	state.currentActive += (state.targetActive - state.currentActive) * factor;
	state.currentNx += (state.targetNx - state.currentNx) * factor;
	state.currentNy += (state.targetNy - state.currentNy) * factor;

	const settled =
		Math.abs(state.targetActive - state.currentActive) < SETTLE_EPSILON &&
		Math.abs(state.targetNx - state.currentNx) < SETTLE_EPSILON &&
		Math.abs(state.targetNy - state.currentNy) < SETTLE_EPSILON;

	if (settled) {
		state.currentActive = state.targetActive;
		state.currentNx = state.targetNx;
		state.currentNy = state.targetNy;
		applyPaperState(state);
		state.rafId = null;
		return;
	}

	applyPaperState(state);
	state.rafId = window.requestAnimationFrame((timestamp) => stepCard(state, timestamp));
}

function ensureAnimationRunning(state: CardState): void {
	if (state.rafId !== null) {
		return;
	}
	state.lastTime = performance.now();
	state.rafId = window.requestAnimationFrame((timestamp) => stepCard(state, timestamp));
}

function updatePointerTarget(state: CardState, event: PointerEvent): void {
	const rect = state.frame.getBoundingClientRect();
	if (rect.width <= 0 || rect.height <= 0) {
		return;
	}
	state.width = rect.width;
	state.height = rect.height;
	state.targetNx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
	state.targetNy = clamp((event.clientY - rect.top) / rect.height, 0, 1);
}

function bindCard(frame: HTMLElement): void {
	if (frame.dataset.paperHoverBound === "true") {
		return;
	}

	const sheet = frame.querySelector<HTMLElement>("[data-paper-sheet]");
	if (!sheet) {
		return;
	}

	frame.dataset.paperHoverBound = "true";

	const state: CardState = {
		frame,
		sheet,
		shadow: frame.querySelector<HTMLElement>("[data-paper-shadow]"),
		sheen: frame.querySelector<HTMLElement>("[data-paper-sheen]"),
		width: frame.offsetWidth,
		height: frame.offsetHeight,
		hovering: false,
		targetNx: 0,
		targetNy: 0,
		targetActive: 0,
		currentNx: 0,
		currentNy: 0,
		currentActive: 0,
		rafId: null,
		lastTime: 0,
	};

	activeCards.add(state);

	frame.addEventListener("pointerenter", (event) => {
		if (event.pointerType === "touch" || !canUsePaperHover()) {
			return;
		}
		state.hovering = true;
		state.targetActive = 1;
		updatePointerTarget(state, event);
		// Seed direction on fresh entry so lift starts toward the entry side without snapping.
		if (state.currentActive <= SETTLE_EPSILON) {
			state.currentNx = state.targetNx;
			state.currentNy = state.targetNy;
		}
		ensureAnimationRunning(state);
	});

	frame.addEventListener("pointermove", (event) => {
		if (event.pointerType === "touch" || !canUsePaperHover()) {
			if (state.hovering || state.currentActive > 0) {
				resetCard(state);
			}
			return;
		}
		if (!state.hovering) {
			state.hovering = true;
			state.targetActive = 1;
		}
		updatePointerTarget(state, event);
		ensureAnimationRunning(state);
	});

	const handleExit = (): void => {
		if (!state.hovering && state.currentActive <= SETTLE_EPSILON) {
			return;
		}
		state.hovering = false;
		state.targetActive = 0;
		ensureAnimationRunning(state);
	};

	frame.addEventListener("pointerleave", handleExit);
	frame.addEventListener("pointercancel", handleExit);
}

function cleanupCards(): void {
	activeCards.forEach((state) => resetCard(state));
	activeCards.clear();
}

function initProjectCardHover(): void {
	document.querySelectorAll<HTMLElement>("[data-paper-card]").forEach(bindCard);
}

document.addEventListener("astro:before-swap", cleanupCards);
document.addEventListener("astro:page-load", initProjectCardHover);
window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => {
	if (prefersReducedMotion()) {
		activeCards.forEach((state) => resetCard(state));
	}
});

initProjectCardHover();
