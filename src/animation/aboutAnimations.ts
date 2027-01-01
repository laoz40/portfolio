import { prefersReducedMotion } from "./motionPreferences";
import { aboutTimings as timings } from "./timings";

function runAboutActionsAnimation(): void {
	const aboutPage = document.querySelector(".about-page");
	if (!(aboutPage instanceof HTMLElement) || aboutPage.dataset.animated === "true") {
		return;
	}

	const actions = aboutPage.querySelector(".about-actions-reveal");
	const thankYou = aboutPage.querySelector(".about-actions-note-reveal");
	const cta = aboutPage.querySelector(".about-actions-cta-reveal");

	if (
		!(actions instanceof HTMLElement) ||
		!(thankYou instanceof HTMLElement) ||
		!(cta instanceof HTMLElement)
	) {
		return;
	}

	aboutPage.dataset.animated = "true";

	if (prefersReducedMotion()) {
		thankYou.style.clipPath = "inset(0 0 0 0)";
		cta.style.opacity = "1";
		cta.style.transform = "translateY(0)";
		return;
	}

	thankYou.style.clipPath = "inset(0 100% 0 0)";
	cta.style.opacity = "0";
	cta.style.transform = "translateY(-12px)";

	if (!("IntersectionObserver" in window)) {
		thankYou.style.clipPath = "inset(0 0 0 0)";
		cta.style.opacity = "1";
		cta.style.transform = "translateY(0)";
		return;
	}

	const observer = new IntersectionObserver(
		(entries, observerInstance) => {
			entries.forEach((entry) => {
				if (!entry.isIntersecting || entry.intersectionRatio < 0.6) {
					return;
				}

				thankYou.style.willChange = "clip-path";
				const thankYouAnimation = thankYou.animate(
					[{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
					{
						duration: timings.thankYouDuration * 1000,
						easing: "ease-out",
						fill: "forwards",
					},
				);
				void thankYouAnimation.finished.then(
					() => {
						thankYou.style.clipPath = "inset(0 0 0 0)";
						thankYou.style.willChange = "";
						thankYouAnimation.cancel();
					},
					() => undefined,
				);

				cta.style.willChange = "transform, opacity";
				const ctaAnimation = cta.animate(
					[
						{ opacity: 0, transform: "translateY(-12px)" },
						{ opacity: 1, transform: "translateY(0px)" },
					],
					{
						duration: timings.ctaDuration * 1000,
						easing: "ease-out",
						delay: timings.thankYouDuration * 1000,
						fill: "forwards",
					},
				);
				void ctaAnimation.finished.then(
					() => {
						cta.style.opacity = "1";
						cta.style.transform = "translateY(0px)";
						cta.style.willChange = "";
						ctaAnimation.cancel();
					},
					() => undefined,
				);

				observerInstance.unobserve(actions);
			});
		},
		{ threshold: [0.6] },
	);

	observer.observe(actions);
}

document.addEventListener("astro:page-load", runAboutActionsAnimation);
runAboutActionsAnimation();
