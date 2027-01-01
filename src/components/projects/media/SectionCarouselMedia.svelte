<script lang="ts">
	type CarouselItem = {
		src: string;
		srcSet: string;
		avifSrcSet?: string;
		sizes: string;
		width: number;
		height: number;
		naturalWidth: number;
		alt: string;
		title?: string;
		description?: string;
	};

	type Props = {
		items?: CarouselItem[];
		imageFit?: "cover" | "contain";
		aspectRatio?: "4:3" | "16:9";
		background?: "default" | "black";
		class?: string;
	};

	const {
		items = [],
		imageFit = "cover",
		aspectRatio = "4:3",
		background = "default",
		class: className = "",
	}: Props = $props();

	const swipeThreshold = 48;
	const pointerActivationThreshold = 12;
	const defaultCarouselMaxWidth = 704;

	const navButtonBaseClass =
		"pointer-events-auto font-hand-bold text-hand-title-md bg-paper border-border-soft-token shadow-paper-button hover:shadow-paper-button-hover focus-visible:shadow-paper-button-hover hover:-translate-y-carousel-btn-hover focus-visible:-translate-y-carousel-btn-hover absolute top-1/2 -translate-y-1/2 cursor-pointer border px-2.5 py-1 uppercase transition-lift duration-200 disabled:cursor-not-allowed disabled:opacity-40 max-sm:static max-sm:translate-y-0 max-sm:rotate-0 max-sm:px-2 max-sm:py-1 max-sm:hover:-translate-y-0.5 max-sm:focus-visible:-translate-y-0.5";

	let currentIndex = $state(0);
	let activePointerId: number | null = null;
	let pointerStartX = 0;
	let pointerStartY = 0;
	let pointerDeltaX = 0;
	let pointerDeltaY = 0;
	let isSwiping = false;

	const slideCount = $derived(items.length);
	const maxIndex = $derived(Math.max(slideCount - 1, 0));
	const activeIndex = $derived(Math.min(currentIndex, maxIndex));
	const carouselMaxWidth = $derived(
		slideCount > 0 ? Math.max(...items.map((item) => item.naturalWidth)) : defaultCarouselMaxWidth,
	);
	const hasMultipleSlides = $derived(slideCount > 1);
	const slideAspectClass = $derived(aspectRatio === "16:9" ? "aspect-video" : "aspect-4/3");
	const mobileMediaAspectClass = $derived(
		aspectRatio === "16:9" ? "max-sm:aspect-video" : "max-sm:aspect-4/3",
	);
	const slideBgClass = $derived(background === "black" ? "bg-black" : "bg-media");
	const imageFitClass = $derived(imageFit === "contain" ? "object-contain" : "object-cover");

	function clampIndex(index: number): number {
		return Math.min(Math.max(index, 0), maxIndex);
	}

	function goTo(index: number): void {
		currentIndex = clampIndex(index);
	}

	function goPrev(): void {
		if (activeIndex === 0) {
			return;
		}

		goTo(activeIndex - 1);
	}

	function goNext(): void {
		if (activeIndex >= maxIndex) {
			return;
		}

		goTo(activeIndex + 1);
	}

	function resetSwipeState(): void {
		activePointerId = null;
		pointerStartX = 0;
		pointerStartY = 0;
		pointerDeltaX = 0;
		pointerDeltaY = 0;
		isSwiping = false;
	}

	function releasePointerCapture(event: PointerEvent): void {
		if (event.currentTarget instanceof HTMLElement) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
	}

	function shouldStartSwipe(): boolean {
		return (
			Math.abs(pointerDeltaX) >= pointerActivationThreshold &&
			Math.abs(pointerDeltaX) > Math.abs(pointerDeltaY)
		);
	}

	function shouldChangeSlides(): boolean {
		return (
			Math.abs(pointerDeltaX) >= swipeThreshold && Math.abs(pointerDeltaX) > Math.abs(pointerDeltaY)
		);
	}

	function updatePointerDelta(event: PointerEvent): void {
		pointerDeltaX = event.clientX - pointerStartX;
		pointerDeltaY = event.clientY - pointerStartY;
	}

	function finishPointerInteraction(event: PointerEvent): void {
		releasePointerCapture(event);
		resetSwipeState();
	}

	function handlePointerDown(event: PointerEvent): void {
		if (!hasMultipleSlides) {
			return;
		}

		if (event.pointerType === "mouse" && event.button !== 0) {
			return;
		}

		activePointerId = event.pointerId;
		pointerStartX = event.clientX;
		pointerStartY = event.clientY;
		pointerDeltaX = 0;
		pointerDeltaY = 0;
		isSwiping = false;

		if (event.currentTarget instanceof HTMLElement) {
			event.currentTarget.setPointerCapture(event.pointerId);
		}
	}

	function handlePointerMove(event: PointerEvent): void {
		if (activePointerId !== event.pointerId) {
			return;
		}

		updatePointerDelta(event);

		if (!isSwiping && shouldStartSwipe()) {
			isSwiping = true;
		}

		if (isSwiping) {
			event.preventDefault();
		}
	}

	function handlePointerUp(event: PointerEvent): void {
		if (activePointerId !== event.pointerId) {
			return;
		}

		if (shouldChangeSlides()) {
			if (pointerDeltaX < 0) {
				goNext();
			} else {
				goPrev();
			}
		}

		finishPointerInteraction(event);
	}

	function handlePointerCancel(event: PointerEvent): void {
		if (activePointerId !== event.pointerId) {
			return;
		}

		finishPointerInteraction(event);
	}
</script>

<div
	class={`carousel-max-w max-case-study:max-w-full grid w-full min-w-0 gap-3 self-center max-sm:max-w-full ${className}`}
	style={`--section-carousel-max-width: ${carouselMaxWidth}px;`}>
	<div
		class="taped-frame pt-tape-half relative min-w-0"
		style="--tape-angle: calc(var(--section-media-tilt, 0deg) + 1.2deg);">
		<div
			class="paper-frame max-sm:bg-paper relative max-w-full min-w-0 rotate-(--section-media-tilt) touch-pan-y max-sm:rotate-0"
			role="group"
			aria-label="Project media carousel"
			onpointerdown={handlePointerDown}
			onpointermove={handlePointerMove}
			onpointerup={handlePointerUp}
			onpointercancel={handlePointerCancel}>
			<div
				class="flex w-full min-w-0 translate-x-(--carousel-x) transition-transform duration-250 ease-out motion-reduce:transition-none"
				style={`--carousel-x: ${activeIndex * -100}%;`}>
				{#each items as item, index (item.src)}
					<div
						class={`max-sm:bg-paper relative flex w-full min-w-full shrink-0 items-end overflow-hidden max-sm:grid max-sm:aspect-auto max-sm:grid-cols-1 max-sm:items-stretch ${slideAspectClass} ${slideBgClass}`}
						role="group"
						aria-label={`Slide ${index + 1} of ${slideCount}`}>
						<div
							class={`absolute inset-0 z-0 min-w-0 max-sm:relative max-sm:inset-auto ${mobileMediaAspectClass}`}>
							<picture class="block size-full">
								{#if item.avifSrcSet}
									<source
										type="image/avif"
										srcset={item.avifSrcSet}
										sizes={item.sizes} />
								{/if}
								<img
									class={`block size-full ${imageFitClass}`}
									src={item.src}
									srcset={item.srcSet}
									sizes={item.sizes}
									alt={item.alt}
									width={item.width}
									height={item.height}
									loading="lazy"
									decoding="async" />
							</picture>
							<div
								class="pointer-events-none absolute inset-0 z-1 bg-linear-to-t from-(--color-overlay-carousel-start) via-(--color-overlay-carousel-mid) via-24% to-transparent to-68% max-sm:hidden"
								aria-hidden="true">
							</div>
						</div>
						<div
							class="max-sm:bg-paper relative z-2 flex w-full min-w-0 flex-col items-start gap-2 px-8 pt-4 pb-11 max-sm:gap-1 max-sm:px-2 max-sm:py-0">
							<h4
								class="font-body text-on-dark max-sm:text-body m-0 text-lg leading-tight font-bold text-balance max-sm:my-2">
								{item.title ?? `Slide ${index + 1}`}
							</h4>
							{#if item.description}
								<p
									class="font-body text-on-dark max-sm:text-body m-0 text-base leading-relaxed font-light text-pretty max-sm:my-2">
									{item.description}
								</p>
							{/if}
						</div>
					</div>
				{/each}
			</div>
			<div
				class="absolute bottom-4 left-1/2 z-2 flex -translate-x-1/2 items-center justify-center gap-2 max-sm:static max-sm:mx-3.5 max-sm:my-2 max-sm:translate-x-0 max-sm:justify-start"
				aria-label="Carousel slide indicators">
				{#each items as carouselItem, dotIndex (carouselItem.src)}
					<button
						type="button"
						class="focus-visible:outline-accent transition-indicator size-3 cursor-pointer rounded-full border-0 bg-(--color-indicator-light) p-0 duration-200 hover:scale-110 hover:bg-(--color-indicator-light-hover) focus-visible:scale-110 focus-visible:bg-(--color-indicator-light-hover) focus-visible:outline-2 focus-visible:outline-offset-3 aria-[current=true]:scale-120 aria-[current=true]:bg-(--color-indicator-light-active) max-sm:bg-(--color-indicator-dark) max-sm:hover:bg-(--color-indicator-dark-hover) max-sm:focus-visible:bg-(--color-indicator-dark-hover) max-sm:aria-[current=true]:bg-(--color-indicator-dark-active)"
						onclick={() => goTo(dotIndex)}
						aria-label={`Go to slide ${dotIndex + 1}: ${carouselItem.title ?? carouselItem.alt}`}
						aria-current={dotIndex === activeIndex ? "true" : "false"}
						disabled={!hasMultipleSlides}></button>
				{/each}
			</div>
		</div>
		<div
			class="top-tape-half pointer-events-none absolute inset-x-0 bottom-0 z-3 max-sm:pointer-events-auto max-sm:static max-sm:mt-1.5 max-sm:flex max-sm:justify-between max-sm:gap-3">
			<button
				type="button"
				class={`${navButtonBaseClass} left-3 -rotate-1`}
				onclick={goPrev}
				aria-label="Previous slide"
				disabled={!hasMultipleSlides || activeIndex === 0}>
				&lt; Prev
			</button>
			<button
				type="button"
				class={`${navButtonBaseClass} right-3 rotate-1`}
				onclick={goNext}
				aria-label="Next slide"
				disabled={!hasMultipleSlides || activeIndex === maxIndex}>
				Next &gt;
			</button>
		</div>
	</div>
</div>
