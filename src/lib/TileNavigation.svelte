<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { fade } from 'svelte/transition';
	import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-svelte';

	export let active = false;
	export let reducedMotion = false;
	export let previousColumn = false;
	export let nextColumn = false;
	export let previousRow = false;
	export let nextRow = false;
	const dispatch = createEventDispatcher<{
		previousColumn: void;
		nextColumn: void;
		previousRow: void;
		nextRow: void;
	}>();
	const curve = 'M 0 0 C 4 0 12 0 16 8 C 19 14 31 14 34 8 C 38 0 46 0 50 0';
	$: controls = [
		{
			direction: 'previous-column',
			edge: 'left',
			label: 'Previous column',
			enabled: previousColumn,
			icon: ChevronLeft,
			action: () => dispatch('previousColumn')
		},
		{
			direction: 'next-column',
			edge: 'right',
			label: 'Next column',
			enabled: nextColumn,
			icon: ChevronRight,
			action: () => dispatch('nextColumn')
		},
		{
			direction: 'previous-row',
			edge: 'top',
			label: 'Previous project',
			enabled: previousRow,
			icon: ChevronUp,
			action: () => dispatch('previousRow')
		},
		{
			direction: 'next-row',
			edge: 'bottom',
			label: 'Next project',
			enabled: nextRow,
			icon: ChevronDown,
			action: () => dispatch('nextRow')
		}
	];
</script>

<!-- The host disables outgoing controls immediately, while their visual layer fades away. -->
<div class="navigation-host" class:active aria-hidden={!active} inert={!active}>
	{#if active}
		<div
			class="navigation-layer"
			in:fade={{ duration: reducedMotion ? 0 : 400, delay: reducedMotion ? 0 : 200 }}
			out:fade={{ duration: reducedMotion ? 0 : 120 }}
		>
			{#each controls as control (control.direction)}
				{#if control.enabled}
					<svg class="edge edge-{control.edge}" viewBox="0 0 50 12.5" aria-hidden="true"
						><path d={curve} fill="white" /></svg
					>
					<button
						class="gallery-arrow {control.direction}"
						on:click={control.action}
						aria-label={control.label}
					>
						<svelte:component this={control.icon} size={22} />
					</button>
				{/if}
			{/each}
		</div>
	{/if}
</div>

<style>
	.navigation-host,
	.navigation-layer {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.navigation-host {
		z-index: 3;
	}
	.edge {
		position: absolute;
		width: 4rem;
		height: 1rem;
		pointer-events: none;
	}
	.edge-top {
		top: 0;
		left: calc(25% - 2rem);
	}
	.edge-bottom {
		bottom: 0;
		left: calc(25% - 2rem);
		transform: rotate(180deg);
	}
	.edge-left {
		left: -1.5rem;
		top: calc(50% - 0.5rem);
		transform: rotate(-90deg);
	}
	.edge-right {
		right: -1.5rem;
		top: calc(50% - 0.5rem);
		transform: rotate(90deg);
	}
	.gallery-arrow {
		position: absolute;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 0;
		background: transparent;
		color: black;
		cursor: pointer;
		pointer-events: none;
	}
	.active .gallery-arrow {
		pointer-events: auto;
	}
	.gallery-arrow :global(svg) {
		transition: transform 160ms ease;
	}
	.previous-column {
		left: -1.375rem;
		top: calc(50% - 1.375rem);
	}
	.next-column {
		right: -1.375rem;
		top: calc(50% - 1.375rem);
	}
	.previous-row {
		top: -1.375rem;
		left: calc(25% - 1.375rem);
	}
	.next-row {
		bottom: -1.375rem;
		left: calc(25% - 1.375rem);
	}
	@media (hover: hover) and (pointer: fine) {
		.previous-column:hover :global(svg) {
			transform: translateX(-2px);
		}
		.next-column:hover :global(svg) {
			transform: translateX(2px);
		}
		.previous-row:hover :global(svg) {
			transform: translateY(-2px);
		}
		.next-row:hover :global(svg) {
			transform: translateY(2px);
		}
	}
</style>
