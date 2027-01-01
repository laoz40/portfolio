import { prefersReducedMotion } from "./motionPreferences";
import { contactTimings as timings } from "./timings";

function runContactAnimations(): void {
	const contactPage = document.querySelector(".contact-page");
	if (!(contactPage instanceof HTMLElement) || contactPage.dataset.animated === "true") {
		return;
	}

	const linkItems = Array.from(contactPage.querySelectorAll(".contact-link-reveal")).filter(
		(item): item is HTMLElement => item instanceof HTMLElement,
	);
	const thanks = contactPage.querySelector(".contact-thanks-reveal");

	if (linkItems.length === 0 && !(thanks instanceof HTMLElement)) {
		return;
	}

	contactPage.dataset.animated = "true";

	if (prefersReducedMotion()) {
		linkItems.forEach((item) => {
			item.style.transform = "translateY(0)";
			item.style.opacity = "1";
		});
		if (thanks instanceof HTMLElement) {
			thanks.style.clipPath = "inset(0 0 0 0)";
		}
		return;
	}

	linkItems.forEach((item) => {
		item.style.transform = "translateY(-14px)";
		item.style.opacity = "0";
		item.style.willChange = "transform, opacity";
	});

	if (thanks instanceof HTMLElement) {
		thanks.style.clipPath = "inset(0 100% 0 0)";
		thanks.style.willChange = "clip-path";
	}

	linkItems.forEach((item, index) => {
		const animation = item.animate(
			[
				{ transform: "translateY(-14px)", opacity: 0 },
				{ transform: "translateY(0px)", opacity: 1 },
			],
			{
				duration: timings.linkDuration * 1000,
				easing: "ease-in",
				delay: index * timings.linkStagger * 1000,
				fill: "forwards",
			},
		);
		void animation.finished.then(
			() => {
				item.style.transform = "translateY(0px)";
				item.style.opacity = "1";
				item.style.willChange = "";
				animation.cancel();
			},
			() => undefined,
		);
	});

	if (thanks instanceof HTMLElement) {
		const thanksDelay =
			(linkItems.length ? (linkItems.length - 1) * timings.linkStagger + timings.linkDuration : 0) +
			timings.thanksDelay;
		const animation = thanks.animate(
			[{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
			{
				duration: timings.thanksDuration * 1000,
				easing: "ease-in",
				delay: thanksDelay * 1000,
				fill: "forwards",
			},
		);
		void animation.finished.then(
			() => {
				thanks.style.clipPath = "inset(0 0 0 0)";
				thanks.style.willChange = "";
				animation.cancel();
			},
			() => undefined,
		);
	}
}

document.addEventListener("astro:page-load", runContactAnimations);
runContactAnimations();
