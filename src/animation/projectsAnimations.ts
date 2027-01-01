import { prefersReducedMotion } from "./motionPreferences";
import { projectsTimings as timings } from "./timings";

const selectors = {
	page: ".projects-page",
	card: ".project-card-reveal",
	cta: ".projects-cta-reveal",
};

function runProjectsAnimations(): void {
	const page = document.querySelector(selectors.page);
	if (!(page instanceof HTMLElement) || page.dataset.animated === "true") {
		return;
	}

	const cta = page.querySelector(selectors.cta);
	const cards = Array.from(page.querySelectorAll(selectors.card)).filter(
		(card): card is HTMLElement => card instanceof HTMLElement,
	);

	if (!(cta instanceof HTMLElement) && cards.length === 0) {
		return;
	}

	page.dataset.animated = "true";

	if (prefersReducedMotion()) {
		cards.forEach((card) => {
			card.style.transform = "translateY(0)";
			card.style.opacity = "1";
		});
		if (cta instanceof HTMLElement) {
			cta.style.transform = "translateY(0)";
			cta.style.opacity = "1";
		}
		return;
	}

	cards.forEach((card) => {
		card.style.transform = "translateY(-18px)";
		card.style.opacity = "0";
		card.style.willChange = "transform, opacity";
	});

	if (cta instanceof HTMLElement) {
		cta.style.transform = "translateY(-14px)";
		cta.style.opacity = "0";
		cta.style.willChange = "transform, opacity";
	}

	cards.forEach((card, index) => {
		const animation = card.animate(
			[
				{ transform: "translateY(-18px)", opacity: 0 },
				{ transform: "translateY(0px)", opacity: 1 },
			],
			{
				duration: timings.cardDuration * 1000,
				easing: "ease-out",
				delay: index * timings.cardStagger * 1000,
				fill: "forwards",
			},
		);
		void animation.finished.then(
			() => {
				card.style.transform = "translateY(0px)";
				card.style.opacity = "1";
				card.style.willChange = "";
				animation.cancel();
			},
			() => undefined,
		);
	});

	if (cta instanceof HTMLElement) {
		const animation = cta.animate(
			[
				{ transform: "translateY(-14px)", opacity: 0 },
				{ transform: "translateY(0px)", opacity: 1 },
			],
			{
				duration: timings.ctaDuration * 1000,
				easing: "ease-in",
				delay: cards.length * timings.cardStagger * 1000,
				fill: "forwards",
			},
		);
		void animation.finished.then(
			() => {
				cta.style.transform = "translateY(0px)";
				cta.style.opacity = "1";
				cta.style.willChange = "";
				animation.cancel();
			},
			() => undefined,
		);
	}
}

document.addEventListener("astro:page-load", runProjectsAnimations);
runProjectsAnimations();
