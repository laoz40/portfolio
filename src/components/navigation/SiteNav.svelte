<script
	context="module"
	lang="ts">
	export interface Props {
		home?: boolean;
	}
</script>

<script lang="ts">
	import { onMount } from "svelte";

	type LinkVariant = "yellow" | "lime" | "sky";

	type SiteLink = {
		href: string;
		label: string;
		variant: LinkVariant;
	};

	const links: SiteLink[] = [
		{ href: "/projects", label: "Projects", variant: "yellow" },
		{ href: "/about", label: "About", variant: "sky" },
		{ href: "/contact", label: "Contact", variant: "lime" },
	];

	const highlightByVariant: Record<LinkVariant, string> = {
		yellow: "var(--color-highlight-yellow)",
		lime: "var(--color-highlight-lime)",
		sky: "var(--color-highlight-sky)",
	};

	export let home: Props["home"] = false;

	let isScrolled = false;
	let isMenuOpen = false;

	function syncSiteNavState(): void {
		isScrolled = window.scrollY > 16;

		if (window.innerWidth >= 820) {
			isMenuOpen = false;
		}
	}

	function toggleMenu(): void {
		isMenuOpen = !isMenuOpen;
	}

	function closeMenu(): void {
		isMenuOpen = false;
	}

	onMount(() => {
		syncSiteNavState();
	});
</script>

<svelte:window
	on:scroll|passive={syncSiteNavState}
	on:resize|passive={syncSiteNavState} />

<nav
	class="max-nav:grid max-nav:gap-0 max-nav:py-1 fixed inset-x-0 top-0 isolate z-50 flex items-center justify-between gap-4 px-(--page-gutter)"
	class:is-scrolled={isScrolled}
	class:is-open={isMenuOpen}
	class:nav-fade-in={home}>
	<div
		class="nav-grain pointer-events-none absolute inset-x-0 top-0 bottom-[0.55rem] z-0 mix-blend-multiply"
		aria-hidden="true">
		<svg class="nav-grain-svg">
			<filter id="nav-grain-filter">
				<feTurbulence
					type="fractalNoise"
					baseFrequency="0.5"
					numOctaves="3"
					stitchTiles="stitch"></feTurbulence>
			</filter>
			<rect
				width="100%"
				height="100%"
				filter="url(#nav-grain-filter)"></rect>
		</svg>
	</div>

	<div class="nav-brand relative z-1 flex font-bold">
		<a
			class="nav-link selectable inline-block no-underline"
			on:click={closeMenu}
			href="/"
			style={`--highlight-color: ${highlightByVariant.lime};`}>
			Leo Zhou
		</a>
	</div>

	<button
		type="button"
		class="menu-toggle text-handwriting focus-visible:outline-accent max-nav:inline-flex max-nav:h-[3.05rem] max-nav:w-[3.05rem] min-nav:h-[2.8rem] min-nav:w-[2.8rem] z-1 hidden cursor-pointer items-center justify-center border-none bg-transparent p-1.5 focus-visible:outline-2 focus-visible:outline-offset-2"
		class:is-open={isMenuOpen}
		on:click={toggleMenu}
		aria-expanded={isMenuOpen}
		aria-controls="site-nav-links"
		aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}>
		<svg
			class="size-7"
			viewBox="0 0 32 32"
			fill="none"
			stroke="currentColor"
			stroke-width="2.7"
			stroke-linecap="round"
			aria-hidden="true">
			<path d="M3 7 Q13 5.7 29 6.6" />
			<path d="M4 16 Q18 15.1 28 16.4" />
			<path d="M3 25 Q15 25.6 29 24.3" />
		</svg>
	</button>

	<div
		id="site-nav-links"
		class="nav-links max-nav:col-span-2 max-nav:min-h-0 max-nav:overflow-hidden max-nav:flex-col max-nav:gap-px relative z-1 flex min-w-0 items-center gap-4">
		{#each links as link (link.href)}
			<a
				class="nav-link max-nav:w-full inline-block no-underline"
				on:click={closeMenu}
				href={link.href}
				style={`--highlight-color: ${highlightByVariant[link.variant]};`}>
				{link.label}
			</a>
		{/each}
	</div>
</nav>

<style>
	nav::before {
		content: "";
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0.55rem;
		background: var(--color-surface-page);
		border: 1px solid var(--color-border-soft);
		border-radius: 0;
		clip-path: polygon(
			0 0,
			100% 0,
			100% 94%,
			96% 98%,
			91% 95%,
			86% 99%,
			74% 98%,
			61% 99%,
			54% 95%,
			47% 98%,
			33% 98%,
			26% 95%,
			18% 99%,
			10% 95%,
			4% 98%,
			0 94%
		);
		box-shadow: inset 0 -3px 1px var(--color-border-soft);
		filter: drop-shadow(0 1px 2px var(--color-shadow-soft))
			drop-shadow(0 10px 16px var(--color-shadow-medium));
		opacity: 0;
		transform: translateY(-0.4rem);
		transition:
			opacity 220ms ease,
			transform 220ms ease,
			filter 220ms ease;
		pointer-events: none;
		z-index: 0;
	}

	nav.is-scrolled::before {
		opacity: 1;
		transform: translateY(0);
	}

	.nav-grain-svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.nav-grain {
		clip-path: polygon(
			0 0,
			100% 0,
			100% 94%,
			96% 98%,
			91% 95%,
			86% 99%,
			74% 98%,
			61% 99%,
			54% 95%,
			47% 98%,
			33% 98%,
			26% 95%,
			18% 99%,
			10% 95%,
			4% 98%,
			0 94%
		);
		opacity: 0;
		transform: translateY(-0.4rem);
		transition:
			opacity 220ms ease,
			transform 220ms ease;
	}

	nav.is-scrolled .nav-grain {
		opacity: 0.3;
		transform: translateY(0);
	}

	.nav-link {
		position: relative;
		display: inline-block;
		font-family: var(--font-handwriting);
		font-size: var(--type-hand-size-title-md);
		line-height: 1.1;
		--highlight-top: 0.4em;
		--highlight-bottom: 0.6em;
		--highlight-left: -0.04em;
		--highlight-right: -0.03em;
		padding: 0.85rem 0.7rem;
		transition: transform 120ms ease;
		z-index: 0;
		user-select: none;
	}

	.nav-link.selectable {
		user-select: text;
	}

	.nav-link::before {
		content: "";
		position: absolute;
		left: var(--highlight-left);
		right: var(--highlight-right);
		top: var(--highlight-top);
		bottom: var(--highlight-bottom);
		background: var(--highlight-color);
		clip-path: polygon(
			2% 22%,
			8% 8%,
			35% 5%,
			48% 14%,
			78% 18%,
			98% 24%,
			96% 82%,
			88% 95%,
			57% 94%,
			42% 86%,
			28% 93%,
			13% 85%,
			4% 91%
		);
		transform-origin: left;
		transform: var(--highlight-transform-base, scaleX(0.2) skewX(-4deg) rotate(-1.2deg));
		opacity: 0;
		transition:
			transform 220ms ease,
			opacity 100ms ease;
		z-index: -1;
		pointer-events: none;
	}

	.nav-link:hover::before,
	.nav-link:focus-visible::before {
		transform: var(--highlight-transform-active, scaleX(1) skewX(-4deg) rotate(-1.2deg));
		opacity: 1;
	}

	.nav-link:active {
		transform: scale(0.95);
	}

	nav.nav-fade-in {
		opacity: 0;
		animation: navFadeIn 1000ms ease-out 1500ms forwards;
	}

	@keyframes navFadeIn {
		to {
			opacity: 1;
		}
	}

	.menu-toggle path {
		transform-origin: center;
		transition:
			transform 200ms ease,
			opacity 150ms ease;
	}
	.menu-toggle.is-open path:first-child {
		transform: rotate(44deg) translateY(9px);
	}
	.menu-toggle.is-open path:nth-child(2) {
		opacity: 0;
		transform: scaleX(0.3);
	}
	.menu-toggle.is-open path:last-child {
		transform: rotate(-44deg) translateY(-9px);
	}

	@media (width < 820px) {
		nav {
			grid-template-columns: 1fr auto;
			grid-template-rows: max-content 0fr;
			transition: grid-template-rows 260ms ease;
		}
		nav.is-open {
			grid-template-rows: max-content 1fr;
		}
		nav::before {
			bottom: 0;
			border: none;
			clip-path: none;
			filter: none;
			box-shadow: 3px 5px 10px var(--color-shadow-soft);
			transform: none;
			transition: opacity 140ms ease 220ms;
		}
		nav.is-scrolled::before,
		nav.is-open::before {
			opacity: 1;
			transition-delay: 0s;
		}
		.nav-grain {
			bottom: 0;
			clip-path: none;
		}
		nav.is-open .nav-grain {
			opacity: 0.3;
			transform: none;
		}
		.nav-links {
			visibility: hidden;
			transition: visibility 0s 260ms;
		}
		nav.is-open .nav-links {
			visibility: visible;
			transition-delay: 0s;
		}
		.nav-links .nav-link {
			flex: none;
			width: 100%;
			font-size: var(--type-hand-size-title-md);
			padding: 0.82rem 0.75rem;
		}

		.nav-brand .nav-link {
			font-size: var(--type-hand-size-title-sm);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		nav,
		nav::before,
		.nav-grain,
		.nav-links,
		.menu-toggle path {
			transition: none;
		}
		nav.nav-fade-in {
			animation: none;
			opacity: 1;
		}
	}
</style>
