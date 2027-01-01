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

	let isHome = home;
	let isScrolled = false;
	let isMenuOpen = false;
	let linksHeight = 0;

	function toggleMenu(): void {
		isMenuOpen = !isMenuOpen;
	}

	function closeMenu(): void {
		isMenuOpen = false;
	}

	onMount(() => {
		const desktopMedia = window.matchMedia("(min-width: 820px)");
		const handleMediaChange = (event: MediaQueryList | MediaQueryListEvent): void => {
			if (event.matches) {
				isMenuOpen = false;
			}
		};
		handleMediaChange(desktopMedia);
		desktopMedia.addEventListener("change", handleMediaChange);

		let observer: IntersectionObserver | null = null;
		const observeSentinel = (): void => {
			observer?.disconnect();
			observer = null;

			const sentinel = document.querySelector("[data-nav-sentinel]");
			if (sentinel && "IntersectionObserver" in window) {
				observer = new IntersectionObserver(([entry]) => {
					if (entry) {
						isScrolled = !entry.isIntersecting;
					}
				});
				observer.observe(sentinel);
			} else {
				isScrolled = window.scrollY > 16;
			}
		};

		const syncRouteState = (): void => {
			isHome = window.location.pathname === "/" || window.location.pathname === "";
			isMenuOpen = false;
			observeSentinel();
		};

		observeSentinel();
		document.addEventListener("astro:after-swap", syncRouteState);
		document.addEventListener("astro:page-load", syncRouteState);

		return () => {
			desktopMedia.removeEventListener("change", handleMediaChange);
			document.removeEventListener("astro:after-swap", syncRouteState);
			document.removeEventListener("astro:page-load", syncRouteState);
			observer?.disconnect();
		};
	});
</script>

<nav
	class="max-nav:grid max-nav:gap-0 max-nav:py-1 fixed inset-x-0 top-0 isolate z-50 flex items-center justify-between gap-4 px-(--page-gutter)"
	class:is-scrolled={isScrolled}
	class:is-open={isMenuOpen}
	class:nav-fade-in={isHome}
	style={linksHeight > 0 ? `--nav-links-height: ${linksHeight}px;` : undefined}>
	<div
		class="nav-sheet pointer-events-none absolute inset-x-0 top-0 bottom-[0.55rem] z-0"
		aria-hidden="true">
		<div class="nav-paper absolute inset-0"></div>
		<div class="nav-grain bg-paper-grain absolute inset-0"></div>
	</div>

	<div class="nav-brand relative z-1 flex">
		<a
			class="nav-link font-hand-bold selectable inline-block no-underline"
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
		class="nav-links-clip min-nav:contents max-nav:col-span-2 max-nav:overflow-hidden relative z-1">
		<div
			id="site-nav-links"
			bind:clientHeight={linksHeight}
			class="nav-links max-nav:flex-col max-nav:gap-px relative z-1 flex min-w-0 items-center gap-4">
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
	</div>
</nav>

<style>
	.nav-sheet {
		--nav-paper-clip: polygon(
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
		filter: drop-shadow(0 1px 2px var(--color-shadow-soft))
			drop-shadow(0 10px 16px var(--color-shadow-medium));
		opacity: 0;
		transform: translateY(-0.4rem);
		transition:
			opacity 220ms ease,
			transform 220ms ease;
	}

	nav.is-scrolled .nav-sheet {
		opacity: 1;
		transform: translateY(0);
	}

	.nav-paper {
		background: var(--color-surface-page);
		border: 1px solid var(--color-border-soft);
		border-radius: 0;
		clip-path: var(--nav-paper-clip);
		box-shadow: inset 0 -3px 1px var(--color-border-soft);
	}

	.nav-grain {
		clip-path: var(--nav-paper-clip);
	}

	.nav-link {
		position: relative;
		display: inline-block;
		font-family: var(--font-handwriting);
		font-weight: 400;
		font-synthesis: none;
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
			grid-template-rows: max-content auto;
			pointer-events: none;
		}
		.nav-brand,
		.menu-toggle,
		nav.is-open {
			pointer-events: auto;
		}
		.nav-sheet {
			--nav-paper-clip: polygon(
				0 0,
				100% 0,
				100% calc(100% - 5px),
				94% calc(100% - 2px),
				87% calc(100% - 6px),
				79% calc(100% - 3px),
				71% calc(100% - 1px),
				62% calc(100% - 5px),
				53% calc(100% - 2px),
				44% calc(100% - 6px),
				35% calc(100% - 3px),
				26% calc(100% - 1px),
				17% calc(100% - 5px),
				9% calc(100% - 2px),
				3% calc(100% - 6px),
				0 calc(100% - 4px)
			);
			bottom: -0.35rem;
			filter: drop-shadow(3px 5px 6px var(--color-shadow-soft));
			transform: translate3d(0, calc(-1 * var(--nav-links-height, 12rem)), 0);
			transition:
				transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
				opacity 140ms ease 200ms;
		}
		nav.is-scrolled .nav-sheet {
			opacity: 1;
			transform: translate3d(0, calc(-1 * var(--nav-links-height, 12rem)), 0);
			transition:
				transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
				opacity 140ms ease 0s;
		}
		nav.is-open .nav-sheet {
			opacity: 1;
			transform: translate3d(0, 0, 0);
			transition:
				transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
				opacity 100ms ease 0s;
			will-change: transform, opacity;
		}
		.nav-paper {
			border: none;
			box-shadow: none;
		}
		.nav-links {
			transform: translate3d(0, -100%, 0);
			visibility: hidden;
			transition:
				transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
				visibility 0s 260ms;
		}
		nav.is-open .nav-links {
			transform: translate3d(0, 0, 0);
			visibility: visible;
			transition:
				transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
				visibility 0s 0s;
			will-change: transform;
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
		.nav-sheet,
		.nav-links,
		.menu-toggle path {
			transition: none;
			will-change: auto;
		}
		nav.nav-fade-in {
			animation: none;
			opacity: 1;
		}
	}
</style>
