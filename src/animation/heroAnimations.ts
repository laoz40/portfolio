import { prefersReducedMotion } from "./motionPreferences";
import { heroTimings as timings } from "./timings";

type HeroElements = {
	strokes: SVGPathElement[];
	letters: HTMLElement[];
	actions: Element | null;
	imageClusters: HTMLElement[];
	footerNote: Element | null;
	featuredCard: Element | null;
	featuredCta: Element | null;
};

function collectHeroElements(hero: HTMLElement): HeroElements | null {
	const strokes = Array.from(hero.querySelectorAll<SVGPathElement>(".hero-pen"));
	if (!strokes.length) return null;
	return {
		strokes,
		letters: Array.from(hero.querySelectorAll<HTMLElement>(".hero-letter")),
		actions: hero.querySelector(".hero-actions"),
		imageClusters: Array.from(hero.querySelectorAll(".hero-image-reveal")).filter(
			(cluster): cluster is HTMLElement => cluster instanceof HTMLElement,
		),
		footerNote: hero.querySelector(".hero-note"),
		featuredCard: document.querySelector(".featured-project-card-reveal"),
		featuredCta: document.querySelector(".featured-projects-cta-reveal"),
	};
}

function showHeroReducedMotion(elements: HeroElements): void {
	const { actions, imageClusters, footerNote, featuredCard, featuredCta } = elements;

	if (actions instanceof HTMLElement) {
		actions.style.opacity = "1";
		actions.style.transform = "translateY(0)";
	}

	imageClusters.forEach((cluster) => {
		cluster.style.opacity = "1";
		cluster.style.transform = "translateY(0)";
	});
	if (footerNote instanceof HTMLElement) {
		footerNote.style.clipPath = "inset(0 0 0 0)";
	}
	if (featuredCard instanceof HTMLElement) {
		featuredCard.style.transform = "translateY(0)";
		featuredCard.style.opacity = "1";
	}
	if (featuredCta instanceof HTMLElement) {
		featuredCta.style.transform = "translateY(0)";
		featuredCta.style.opacity = "1";
	}
}

function setHeroHiddenState(elements: HeroElements): void {
	const { actions, imageClusters, footerNote, featuredCard, featuredCta } = elements;

	if (actions instanceof HTMLElement) {
		actions.style.opacity = "0";
		actions.style.transform = "translateY(-5px)";
	}

	imageClusters.forEach((cluster) => {
		cluster.style.opacity = "0";
		cluster.style.transform = "translateY(16px)";
		cluster.style.willChange = "transform, opacity";
	});
	if (footerNote instanceof HTMLElement) {
		footerNote.style.clipPath = "inset(0 100% 0 0)";
		footerNote.style.willChange = "clip-path";
	}
	if (featuredCard instanceof HTMLElement) {
		featuredCard.style.transform = "translateY(16rem)";
		featuredCard.style.opacity = "0";
		featuredCard.style.willChange = "transform, opacity";
	}
	if (featuredCta instanceof HTMLElement) {
		featuredCta.style.transform = "translateY(-12px)";
		featuredCta.style.opacity = "0";
	}
}

function setupFeaturedCtaReveal(featuredCta: HTMLElement): void {
	if (!("IntersectionObserver" in window)) {
		featuredCta.style.transform = "translateY(0)";
		featuredCta.style.opacity = "1";
		return;
	}

	const featuredCtaObserver = new IntersectionObserver(
		(entries, observer) => {
			entries.forEach((entry) => {
				if (!entry.isIntersecting || entry.intersectionRatio < 0.6) {
					return;
				}
				const target = entry.target;
				if (!(target instanceof HTMLElement)) {
					return;
				}

				target.style.willChange = "transform, opacity";
				const animation = target.animate(
					[
						{ transform: "translateY(-12px)", opacity: 0 },
						{ transform: "translateY(0px)", opacity: 1 },
					],
					{
						duration: timings.featuredCtaDuration * 1000,
						easing: "ease-in",
						fill: "forwards",
					},
				);
				void animation.finished.then(
					() => {
						target.style.transform = "translateY(0px)";
						target.style.opacity = "1";
						target.style.willChange = "";
						animation.cancel();
					},
					() => undefined,
				);

				observer.unobserve(target);
			});
		},
		{ threshold: [0.6] },
	);

	featuredCtaObserver.observe(featuredCta);
}

function animateFeaturedCard(featuredCard: HTMLElement, delay: number): void {
	const delayMs = delay * 1000;
	const moveAnimation = featuredCard.animate(
		[{ transform: "translateY(16rem)" }, { transform: "translateY(0px)" }],
		{
			duration: timings.featuredCardDuration * 1000,
			easing: "ease-out",
			delay: delayMs,
			fill: "forwards",
		},
	);
	void moveAnimation.finished.then(
		() => {
			featuredCard.style.transform = "translateY(0px)";
			featuredCard.style.willChange = "";
			moveAnimation.cancel();
		},
		() => undefined,
	);

	const fadeAnimation = featuredCard.animate([{ opacity: 0 }, { opacity: 1 }], {
		duration: timings.featuredCardFadeDuration * 1000,
		delay: delayMs,
		fill: "forwards",
	});
	void fadeAnimation.finished.then(
		() => {
			featuredCard.style.opacity = "1";
			fadeAnimation.cancel();
		},
		() => undefined,
	);
}

function runHeroMotionSequence(hero: HTMLElement, elements: HeroElements): void {
	const { actions, imageClusters, footerNote, featuredCard, featuredCta } = elements;

	// Batch geometry reads before writing hidden styles to avoid forced synchronous reflow.
	const lengths = elements.strokes.map((stroke) => stroke.getTotalLength());
	const beats = elements.letters.map((letter) => {
		const penLift = letter.nextElementSibling ? 0 : letter.offsetHeight * 0.35;
		return letter.offsetWidth + penLift;
	});

	setHeroHiddenState(elements);

	if (featuredCta instanceof HTMLElement) {
		setupFeaturedCtaReveal(featuredCta);
	}

	// Weight the writing time by distance so a dot takes less time than a loop.
	const totalLength = lengths.reduce((sum, length) => sum + length, 0);
	let elapsed = 0;
	hero.classList.add("hero-writing");
	elements.strokes.forEach((stroke, index) => {
		const duration = (timings.titleDuration * lengths[index]) / totalLength;
		const drawing = stroke.animate(
			[
				{ strokeDashoffset: "1", opacity: 0 },
				{ opacity: 1, offset: 0.001 },
				{ strokeDashoffset: "0", opacity: 1 },
			],
			{
				delay: elapsed * 1000,
				duration: duration * 1000,
				fill: "backwards",
			},
		);
		if (index === elements.strokes.length - 1) {
			void drawing.finished.then(
				() => hero.classList.remove("hero-writing"),
				() => undefined,
			);
		}
		elapsed += duration;
	});

	const subtitleDelay = timings.titleDuration + timings.afterTitleDelay;
	const letterDuration = 0.09;
	// Space the letters by their printed width and pause briefly before each word.
	const totalBeats = beats.slice(0, -1).reduce((sum, width) => sum + width, 0);
	let roleElapsed = 0;
	elements.letters.forEach((letter, index) => {
		letter.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)" }], {
			duration: letterDuration * 1000,
			delay: (subtitleDelay + roleElapsed) * 1000,
			easing: "ease-out",
			fill: "backwards",
		});
		roleElapsed +=
			((timings.subtitleDuration - letterDuration) * beats[index]) / Math.max(1, totalBeats);
	});

	const actionsDelay = subtitleDelay + timings.subtitleDuration + timings.afterSubtitleDelay;
	const actionsDelayMs = actionsDelay * 1000;
	const featuredCardDelay = actionsDelay + timings.heroImagesDuration;

	if (featuredCard instanceof HTMLElement) {
		animateFeaturedCard(featuredCard, featuredCardDelay);
	}

	if (actions instanceof HTMLElement) {
		const actionsAnimation = actions.animate(
			[
				{ opacity: 0, transform: "translateY(-5px)" },
				{ opacity: 1, transform: "translateY(0px)" },
			],
			{
				duration: timings.actionsDuration * 1000,
				easing: "ease-out",
				delay: actionsDelayMs,
				fill: "forwards",
			},
		);
		void actionsAnimation.finished.then(
			() => {
				actions.style.opacity = "1";
				actions.style.transform = "translateY(0px)";
				actionsAnimation.cancel();
			},
			() => undefined,
		);
	}

	imageClusters.forEach((cluster) => {
		const clusterAnimation = cluster.animate(
			[
				{ opacity: 0, transform: "translateY(16px)" },
				{ opacity: 1, transform: "translateY(0px)" },
			],
			{
				duration: timings.heroImagesDuration * 1000,
				easing: "ease-out",
				delay: actionsDelayMs,
				fill: "forwards",
			},
		);
		void clusterAnimation.finished.then(
			() => {
				cluster.style.opacity = "1";
				cluster.style.transform = "translateY(0px)";
				cluster.style.willChange = "";
				clusterAnimation.cancel();
			},
			() => undefined,
		);
	});

	if (footerNote instanceof HTMLElement) {
		const noteAnimation = footerNote.animate(
			[{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
			{
				duration: timings.footerNoteDuration * 1000,
				easing: "ease-out",
				delay: actionsDelayMs,
				fill: "forwards",
			},
		);
		void noteAnimation.finished.then(
			() => {
				footerNote.style.clipPath = "inset(0 0 0 0)";
				footerNote.style.willChange = "";
				noteAnimation.cancel();
			},
			() => undefined,
		);
	}
}

function runHeroTitleAnimation(): void {
	const hero = document.querySelector("#hero");
	if (!(hero instanceof HTMLElement) || hero.dataset.animated === "true") {
		return;
	}

	const elements = collectHeroElements(hero);
	if (!elements) {
		return;
	}

	hero.dataset.animated = "true";

	if (prefersReducedMotion()) {
		showHeroReducedMotion(elements);
		return;
	}

	runHeroMotionSequence(hero, elements);
}

document.addEventListener("astro:page-load", runHeroTitleAnimation);
runHeroTitleAnimation();
