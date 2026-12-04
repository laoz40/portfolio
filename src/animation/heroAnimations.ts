import { animate } from "motion";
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
		cluster.style.clipPath = "inset(0 0 0 0)";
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
		actions.style.transform = "translateY(8px)";
	}

	imageClusters.forEach((cluster) => {
		cluster.style.clipPath = "inset(0 0 100% 0)";
		cluster.style.willChange = "clip-path";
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
		featuredCta.style.willChange = "transform, opacity";
	}
}

function setupFeaturedCtaReveal(featuredCta: HTMLElement): void {
	if (!("IntersectionObserver" in window)) {
		featuredCta.style.transform = "translateY(0)";
		featuredCta.style.opacity = "1";
		featuredCta.style.willChange = "";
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

				void animate(
					target,
					{
						transform: ["translateY(-12px)", "translateY(0px)"],
						opacity: [0, 1],
					},
					{ duration: timings.featuredCtaDuration, ease: "easeIn" },
				).finished.then(() => {
					target.style.willChange = "";
				});

				observer.unobserve(target);
			});
		},
		{ threshold: [0.6] },
	);

	featuredCtaObserver.observe(featuredCta);
}

function animateFeaturedCard(featuredCard: HTMLElement, delay: number): void {
	void animate(
		featuredCard,
		{ transform: ["translateY(16rem)", "translateY(0px)"] },
		{
			duration: timings.featuredCardDuration,
			ease: "easeOut",
			delay,
		},
	).finished.then(() => {
		featuredCard.style.willChange = "";
	});
	void animate(
		featuredCard,
		{ opacity: [0, 1] },
		{ duration: timings.featuredCardFadeDuration, delay },
	);
}

function runHeroMotionSequence(hero: HTMLElement, elements: HeroElements): void {
	const { actions, imageClusters, footerNote, featuredCard, featuredCta } = elements;

	setHeroHiddenState(elements);

	if (featuredCta instanceof HTMLElement) {
		setupFeaturedCtaReveal(featuredCta);
	}

	// Weight the writing time by distance so a dot takes less time than a loop.
	const lengths = elements.strokes.map((stroke) => stroke.getTotalLength());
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
			void drawing.finished.then(() => hero.classList.remove("hero-writing"));
		}
		elapsed += duration;
	});

	const subtitleDelay = timings.titleDuration + timings.afterTitleDelay;
	const letterDuration = 0.09;
	// Space the letters by their printed width and pause briefly before each word.
	const beats = elements.letters.map((letter) => {
		const penLift = letter.nextElementSibling ? 0 : letter.offsetHeight * 0.35;
		return letter.offsetWidth + penLift;
	});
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
	const featuredCardDelay = actionsDelay + timings.heroImagesDuration;

	if (featuredCard instanceof HTMLElement) {
		animateFeaturedCard(featuredCard, featuredCardDelay);
	}

	if (actions instanceof HTMLElement) {
		animate(
			actions,
			{ opacity: [0, 1], y: [-5, 0] },
			{ duration: timings.actionsDuration, ease: "easeOut", delay: actionsDelay },
		);
	}

	if (imageClusters.length) {
		void animate(
			imageClusters,
			{ clipPath: ["inset(0 0 100% 0)", "inset(0 0 0 0)"] },
			{ duration: timings.heroImagesDuration, ease: "easeOut", delay: actionsDelay },
		).finished.then(() =>
			imageClusters.forEach((cluster) => {
				cluster.style.willChange = "";
			}),
		);
	}

	const footerAnimations: Promise<void>[] = [];

	if (footerNote instanceof HTMLElement) {
		footerAnimations.push(
			animate(
				footerNote,
				{ clipPath: ["inset(0 100% 0 0)", "inset(0 0 0 0)"] },
				{ duration: timings.footerNoteDuration, ease: "easeOut", delay: actionsDelay },
			).finished.then(() => undefined),
		);
	}

	if (footerAnimations.length && footerNote instanceof HTMLElement) {
		const note = footerNote;
		void Promise.all(footerAnimations).then(() => {
			note.style.willChange = "";
		});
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
