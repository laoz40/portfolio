import { prefersReducedMotion } from "./motionPreferences";

type StripNodes = {
	hinge: HTMLDivElement;
	clip: HTMLDivElement;
	content: HTMLDivElement;
	shade: HTMLDivElement;
};

type BendRig = {
	root: HTMLDivElement;
	strips: StripNodes[];
};

type CardState = {
	frame: HTMLElement;
	sheet: HTMLElement;
	shadow: HTMLElement | null;
	stage: HTMLElement | null;
	rig: BendRig | null;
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

const STRIP_COUNT = 10;
const CORNER_BEND_DEG = 48;
const CENTER_BEND_DEG = 38;
const CLIP_OUTSET_PX = 28;
const SEAM_OVERLAP_PX = 2.5;
const STRIP_OVERLAP_PX = 1.5;
const TRACK_SPEED = 11.5;
const RETURN_SPEED = 7.5;
const SETTLE_EPSILON = 0.0015;

// Progressive bend weights: gentle near the tape crease, stronger curl toward the free edge.
const STRIP_WEIGHTS = (() => {
	const raw = Array.from({ length: STRIP_COUNT }, (_, i) => Math.pow(i + 1, 1.2));
	const total = raw.reduce((sum, w) => sum + w, 0);
	return raw.map((w) => w / total);
})();

// Curvature shading per strip: warm shading through the bend trough fading toward bright lifted edge.
const STRIP_SHADE_CONFIG = Array.from({ length: STRIP_COUNT }, (_, i) => {
	const t = (i + 0.5) / STRIP_COUNT;
	if (t < 0.55) {
		const strength = Math.sin((t / 0.55) * Math.PI);
		return {
			background: "rgb(54 43 21 / 0.095)",
			maxOpacity: strength,
		};
	}
	const highlight = Math.pow((t - 0.55) / 0.45, 1.15);
	return {
		background: "rgb(255 255 255 / 0.22)",
		maxOpacity: highlight,
	};
});

const activeCards = new Set<CardState>();

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
	const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
	return t * t * (3 - 2 * t);
}

function canUsePaperHover(): boolean {
	if (prefersReducedMotion()) {
		return false;
	}
	return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function sanitizeClone(node: HTMLElement): void {
	node.removeAttribute("data-paper-sheet");
	node.removeAttribute("id");
	node.classList.add("paper-bend-clone");
	node.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
	node.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
		img.loading = "eager";
		img.decoding = "sync";
	});
}

function ensureBendRig(state: CardState): BendRig | null {
	if (state.rig) {
		return state.rig;
	}
	if (!state.stage) {
		return null;
	}

	const root = document.createElement("div");
	root.className = "paper-bend-root";

	const strips: StripNodes[] = [];
	let parent: HTMLElement = root;

	for (let i = 0; i < STRIP_COUNT; i += 1) {
		const hinge = document.createElement("div");
		hinge.className = "paper-bend-hinge";

		const clip = document.createElement("div");
		clip.className = "paper-bend-clip";

		const content = document.createElement("div");
		content.className = "paper-bend-content";

		const clone = state.sheet.cloneNode(true) as HTMLElement;
		sanitizeClone(clone);
		content.appendChild(clone);

		const shade = document.createElement("div");
		shade.className = "paper-bend-shade";
		shade.style.background = STRIP_SHADE_CONFIG[i].background;
		shade.style.opacity = "0";

		content.appendChild(shade);
		clip.appendChild(content);
		hinge.appendChild(clip);
		parent.appendChild(hinge);

		strips.push({ hinge, clip, content, shade });
		parent = hinge;
	}

	state.stage.replaceChildren(root);
	state.rig = { root, strips };
	return state.rig;
}

function clearPaperState(state: CardState): void {
	const { frame, sheet, shadow, stage } = state;
	frame.style.zIndex = "";
	sheet.style.clipPath = "";
	if (stage) {
		stage.style.display = "";
	}
	if (shadow) {
		shadow.style.opacity = "";
		shadow.style.transform = "";
		shadow.style.willChange = "";
		shadow.style.removeProperty("--shadow-blur");
		shadow.style.removeProperty("--shadow-x");
		shadow.style.removeProperty("--shadow-y");
	}
}

function applyShadowState(shadow: HTMLElement | null, u: number, bendAmount: number): void {
	if (!shadow) {
		return;
	}
	const shadowX = 50 + u * 34;
	const shadowY = 48 + 26 * bendAmount;
	const shadowShiftX = u * 18 * bendAmount;
	const shadowShiftY = (6 + 16 * bendAmount) * bendAmount;
	const shadowScaleX = 0.94 + 0.12 * bendAmount;
	const shadowScaleY = 0.9 + 0.22 * bendAmount;
	const shadowBlur = 8 + 16 * bendAmount;

	shadow.style.willChange = "transform, opacity";
	shadow.style.setProperty("--shadow-x", `${shadowX.toFixed(1)}%`);
	shadow.style.setProperty("--shadow-y", `${shadowY.toFixed(1)}%`);
	shadow.style.setProperty("--shadow-blur", `${shadowBlur.toFixed(1)}px`);
	shadow.style.opacity = clamp(bendAmount * 1.05, 0, 1).toFixed(3);
	shadow.style.transform = `translate3d(${shadowShiftX.toFixed(2)}px, ${shadowShiftY.toFixed(2)}px, 0) scale(${shadowScaleX.toFixed(4)}, ${shadowScaleY.toFixed(4)})`;
}

function applyPaperState(state: CardState): void {
	const { frame, sheet, shadow, stage, width, height, currentNx, currentNy, currentActive } = state;

	const u = clamp(currentNx, -1, 1);

	// Keep the top 2/3 responsive while tapering gently right over the top-center tape attachment.
	const tapeProximity =
		(1 - smoothstep(0, 0.24, currentNy)) * (1 - smoothstep(0.14, 0.58, Math.abs(u)));
	const verticalActivation =
		(0.68 + 0.32 * smoothstep(0.08, 0.85, currentNy)) * (1 - 0.55 * tapeProximity);
	const bendAmount = currentActive * verticalActivation;

	if (bendAmount <= SETTLE_EPSILON || width <= 0 || height <= 0) {
		clearPaperState(state);
		return;
	}

	const rig = ensureBendRig(state);
	if (!rig || !stage) {
		return;
	}

	// Compute bend-line endpoints at x = 0 and x = width.
	// Starts below the top-center tape (~16%-26% height) so the bend travels across the card
	// while keeping the tape and immediate attachment area completely stationary.
	const baseY = 0.16 + 0.1 * currentNy;
	const yLeft = (u >= 0 ? baseY + 0.42 * u : baseY + 0.06 * u) * height;
	const yRight = (u >= 0 ? baseY - 0.06 * u : baseY - 0.42 * u) * height;

	const alphaRad = Math.atan2(yRight - yLeft, width);
	const alphaDeg = (alphaRad * 180) / Math.PI;
	const cosAlpha = Math.cos(alphaRad);
	const tanAlpha = Math.tan(alphaRad);

	const px = width * 0.5;
	const py = (yLeft + yRight) * 0.5;

	// Max perpendicular distance of bottom corners below the bend line.
	const distBottomLeft = (height - yLeft) * cosAlpha;
	const distBottomRight = (height - yRight) * cosAlpha;
	const maxBendDist = Math.max(24, distBottomLeft, distBottomRight);

	const stripHeight = maxBendDist / STRIP_COUNT;
	const stripWidth = Math.ceil(Math.hypot(width, height)) + 8;
	const halfStripWidth = stripWidth * 0.5;

	// Clip the stationary sheet above the bend line with slight overlap under Strip 0 to prevent hairlines.
	const seamOffsetY = SEAM_OVERLAP_PX / Math.max(0.5, cosAlpha);
	const clipYLeft = py + (-CLIP_OUTSET_PX - px) * tanAlpha + seamOffsetY;
	const clipYRight = py + (width + CLIP_OUTSET_PX - px) * tanAlpha + seamOffsetY;
	sheet.style.clipPath = `polygon(${-CLIP_OUTSET_PX}px ${-CLIP_OUTSET_PX}px, ${(width + CLIP_OUTSET_PX).toFixed(1)}px ${-CLIP_OUTSET_PX}px, ${(width + CLIP_OUTSET_PX).toFixed(1)}px ${clipYRight.toFixed(1)}px, ${-CLIP_OUTSET_PX}px ${clipYLeft.toFixed(1)}px)`;

	frame.style.zIndex = "10";
	stage.style.display = "block";
	stage.style.perspectiveOrigin = `${(50 + u * 20).toFixed(1)}% ${(70 + 20 * currentNy).toFixed(1)}%`;

	rig.root.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) rotateZ(${alphaDeg.toFixed(3)}deg)`;

	// Stronger peel when lifting a corner, smooth upward curl when lifting bottom-center.
	const cornerFactor = Math.abs(u);
	const totalBendDeg =
		(CENTER_BEND_DEG + (CORNER_BEND_DEG - CENTER_BEND_DEG) * cornerFactor) * bendAmount;

	for (let i = 0; i < STRIP_COUNT; i += 1) {
		const { hinge, clip, content, shade } = rig.strips[i];
		const dTheta = totalBendDeg * STRIP_WEIGHTS[i];

		hinge.style.width = `${stripWidth}px`;
		hinge.style.height = `${stripHeight.toFixed(2)}px`;
		hinge.style.top = i === 0 ? "0px" : `${stripHeight.toFixed(2)}px`;
		hinge.style.left = i === 0 ? `${(-halfStripWidth).toFixed(2)}px` : "0px";
		hinge.style.transform = `rotateX(${dTheta.toFixed(3)}deg)`;

		const clipHeight = i === STRIP_COUNT - 1 ? stripHeight + 12 : stripHeight + STRIP_OVERLAP_PX;
		clip.style.width = `${stripWidth}px`;
		clip.style.height = `${clipHeight.toFixed(2)}px`;

		content.style.width = `${width.toFixed(2)}px`;
		content.style.height = `${height.toFixed(2)}px`;
		content.style.transform = `translate3d(${halfStripWidth.toFixed(2)}px, ${(-i * stripHeight).toFixed(2)}px, 0) rotateZ(${(-alphaDeg).toFixed(3)}deg) translate3d(${(-px).toFixed(2)}px, ${(-py).toFixed(2)}px, 0)`;

		shade.style.opacity = (STRIP_SHADE_CONFIG[i].maxOpacity * bendAmount).toFixed(3);
	}

	applyShadowState(shadow, u, bendAmount);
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
	clearPaperState(state);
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
	state.width = state.sheet.offsetWidth || rect.width;
	state.height = state.sheet.offsetHeight || rect.height;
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
		stage: frame.querySelector<HTMLElement>("[data-paper-bend-stage]"),
		rig: null,
		width: sheet.offsetWidth,
		height: sheet.offsetHeight,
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
