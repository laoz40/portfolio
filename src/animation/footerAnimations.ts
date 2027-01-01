import { prefersReducedMotion } from "./motionPreferences";
import { footerTimings as timings } from "./timings";

function syncFooterYear(): void {
	const currentYearTargets = document.querySelectorAll("[data-current-year]");

	if (currentYearTargets.length === 0) {
		return;
	}

	const currentYear = new Date().toLocaleDateString(undefined, {
		year: "numeric",
	});

	currentYearTargets.forEach((target) => {
		target.textContent = currentYear;
	});
}

function getFooterRevealItems(footerRoot: HTMLElement): HTMLElement[] {
	const cta = footerRoot.querySelector(".footer-cta-reveal");
	const buttons = Array.from(footerRoot.querySelectorAll(".footer-link-reveal"));
	const copyright = footerRoot.querySelector(".footer-copyright-reveal");
	const note = footerRoot.querySelector(".footer-note-reveal");

	return [cta, ...buttons, copyright, note].filter(
		(item): item is HTMLElement => item instanceof HTMLElement,
	);
}

function runFooterRevealAnimation(): void {
	const footerRoot = document.querySelector("[data-footer-root]");

	if (!(footerRoot instanceof HTMLElement)) {
		return;
	}

	if (footerRoot.dataset.animReady === "true") {
		return;
	}

	footerRoot.dataset.animReady = "true";
	const revealItems = getFooterRevealItems(footerRoot);

	if (revealItems.length === 0) {
		return;
	}

	const showFinalState = () => {
		revealItems.forEach((item) => {
			item.style.clipPath = "inset(0 0 0 0)";
			item.style.willChange = "";
		});
	};

	if (prefersReducedMotion()) {
		showFinalState();
		return;
	}

	revealItems.forEach((item) => {
		item.style.clipPath = "inset(0 100% 0 0)";
	});

	if (!("IntersectionObserver" in window)) {
		showFinalState();
		return;
	}

	const observer = new IntersectionObserver(
		(entries) => {
			entries.forEach((entry) => {
				if (!entry.isIntersecting) {
					return;
				}

				revealItems.forEach((item, index) => {
					item.style.willChange = "clip-path";
					const animation = item.animate(
						[{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
						{
							duration: timings.revealDuration * 1000,
							easing: "ease-out",
							delay: index * timings.revealStagger * 1000,
							fill: "forwards",
						},
					);
					void animation.finished.then(
						() => {
							item.style.clipPath = "inset(0 0 0 0)";
							item.style.willChange = "";
							animation.cancel();
						},
						() => undefined,
					);
				});

				observer.disconnect();
			});
		},
		{
			threshold: 0.25,
			rootMargin: "0px 0px -8% 0px",
		},
	);

	observer.observe(footerRoot);
}

function runFooterUi(): void {
	syncFooterYear();
	runFooterRevealAnimation();
}

document.addEventListener("astro:page-load", runFooterUi);
runFooterUi();
