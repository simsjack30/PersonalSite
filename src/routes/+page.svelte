<script lang="ts">
	import { onMount } from 'svelte';
	import TileNavigation from '$lib/TileNavigation.svelte';
	import ProjectTile from '$lib/ProjectTile.svelte';
	import { faGithub, faLinkedin, faItchIo } from '@fortawesome/free-brands-svg-icons';
	import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
	import { columns, initialRows } from '$lib/projects';

	const socials = [
		{ href: 'mailto:simsjack30@gmail.com', label: 'Email Jack Sims', icon: faEnvelope },
		{ href: 'https://github.com/simsjack30', label: 'GitHub', icon: faGithub },
		{ href: 'https://www.linkedin.com/in/1jacksims/', label: 'LinkedIn', icon: faLinkedin },
		{ href: 'https://chimefever.itch.io/', label: 'itch.io', icon: faItchIo }
	];

	let activeColumn = 1;
	let selectedRows = [...initialRows];
	let detailsOpen = false;
	let imageOnly = false;
	let reducedMotion = false;
	onMount(() => {
		const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
		const update = () => (reducedMotion = preference.matches);
		update();
		preference.addEventListener('change', update);
		return () => preference.removeEventListener('change', update);
	});

	function selectProject(column: number, row = selectedRows[column]) {
		if (column < 0 || column >= columns.length || row < 0 || row >= columns[column].length) return;
		activeColumn = column;
		selectedRows[column] = row;
		detailsOpen = false;
		imageOnly = false;
	}

	function toggleDetails() {
		detailsOpen = !detailsOpen;
		imageOnly = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const target = event.target as HTMLElement;
		if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
		// Let the description scroll normally with the up/down keys when expanded.
		if (detailsOpen && ['ArrowUp', 'ArrowDown'].includes(event.key)) return;
		switch (event.key) {
			case 'ArrowLeft':
				selectProject(activeColumn - 1);
				break;
			case 'ArrowRight':
				selectProject(activeColumn + 1);
				break;
			case 'ArrowUp':
				selectProject(activeColumn, selectedRows[activeColumn] - 1);
				break;
			case 'ArrowDown':
				selectProject(activeColumn, selectedRows[activeColumn] + 1);
				break;
			case 'Escape':
				detailsOpen = false;
				imageOnly = false;
				break;
			default:
				return;
		}
		event.preventDefault();
	}
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="portfolio">
	<header class="site-header">
		<h1>Jack Sims</h1>
		<nav class="socials" aria-label="Social links">
			{#each socials as social}
				<a
					href={social.href}
					aria-label={social.label}
					title={social.label}
					target={social.href.startsWith('mailto:') ? undefined : '_blank'}
					rel="noopener noreferrer"
				>
					<svg viewBox="0 0 {social.icon.icon[0]} {social.icon.icon[1]}" aria-hidden="true">
						{#each [social.icon.icon[4]].flat() as path}<path d={path} fill="currentColor" />{/each}
					</svg>
				</a>
			{/each}
		</nav>
	</header>

	<main class="gallery" aria-label="Project gallery">
		<div class="gallery-anchor" class:expanded={detailsOpen}>
			<!-- Stable tracks keep their motion when distant image content fades out. -->
			{#each columns as column, columnIndex}
				<div
					class="preview-column"
					class:current={columnIndex === activeColumn}
					style="--column: {columnIndex - activeColumn}; --after: {columnIndex > activeColumn
						? 1
						: 0};"
				>
					<div class="column-offset">
						{#each column as project, rowIndex (project.image)}
							<div
								class="tile-position"
								data-project={project.title}
								style="--row: {rowIndex - selectedRows[columnIndex]}; --below: {columnIndex ===
									activeColumn && rowIndex > selectedRows[columnIndex]
									? 1
									: 0};"
							>
								<div class="tile-offset">
									<ProjectTile
										{project}
										{reducedMotion}
										active={columnIndex === activeColumn && rowIndex === selectedRows[columnIndex]}
										distance={Math.hypot(
											columnIndex - activeColumn,
											rowIndex - selectedRows[columnIndex]
										)}
										visible={Math.hypot(
											columnIndex - activeColumn,
											rowIndex - selectedRows[columnIndex]
										) < 3}
										expanded={columnIndex === activeColumn &&
											rowIndex === selectedRows[columnIndex] &&
											detailsOpen}
										imageOnly={columnIndex === activeColumn &&
											rowIndex === selectedRows[columnIndex] &&
											imageOnly}
										on:select={() => selectProject(columnIndex, rowIndex)}
										on:toggleDetails={toggleDetails}
										on:toggleImage={() => (imageOnly = !imageOnly)}
									>
										<TileNavigation
											active={columnIndex === activeColumn &&
												rowIndex === selectedRows[columnIndex]}
											{reducedMotion}
											previousColumn={columnIndex > 0}
											nextColumn={columnIndex < columns.length - 1}
											previousRow={rowIndex > 0}
											nextRow={rowIndex < column.length - 1}
											on:previousColumn={() => selectProject(columnIndex - 1)}
											on:nextColumn={() => selectProject(columnIndex + 1)}
											on:previousRow={() => selectProject(columnIndex, rowIndex - 1)}
											on:nextRow={() => selectProject(columnIndex, rowIndex + 1)}
										/>
									</ProjectTile>
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</main>
</div>

<style>
	.portfolio {
		display: flex;
		flex-direction: column;
		height: 100vh;
		height: 100dvh;
		min-height: 17rem;
		font-family: 'Quicksand', sans-serif;
	}

	.site-header {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
		padding: max(0.75rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) 0.75rem
			max(1rem, env(safe-area-inset-left));
		background: white;
	}

	h1 {
		margin: 0;
		font-size: clamp(1.25rem, 4vw, 3rem);
		font-weight: 600;
		line-height: 1.2;
	}
	.socials {
		display: flex;
		gap: clamp(0rem, 1vw, 0.75rem);
	}
	.socials a {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.75rem;
		transition: transform 160ms ease;
	}
	.socials svg {
		width: clamp(1.4rem, 3vw, 2rem);
		height: 2rem;
	}

	.gallery {
		--card-width: min(
			24rem,
			calc(100vw - 3rem - env(safe-area-inset-left) - env(safe-area-inset-right))
		);
		--card-height: min(16rem, calc(100vh - 9rem));
		--detail-height: min(24rem, calc(100vh - 7rem));
		--preview-width: calc(var(--card-width) / 2);
		--gap: 1rem;
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: hidden;
		isolation: isolate;
	}

	@supports (height: 100dvh) {
		.gallery {
			--card-height: min(16rem, calc(100dvh - 9rem));
			--detail-height: min(24rem, calc(100dvh - 7rem));
		}
	}

	.gallery::before,
	.gallery::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		height: clamp(1rem, 10vh, 6rem);
		z-index: 3;
		pointer-events: none;
	}
	.gallery::before {
		top: 0;
		background: linear-gradient(white, transparent);
	}
	.gallery::after {
		bottom: 0;
		background: linear-gradient(transparent, white);
	}

	.gallery-anchor {
		position: absolute;
		left: calc((100% - var(--card-width)) / 2);
		top: max(1.5rem, calc((100% - var(--detail-height)) / 2));
		width: var(--card-width);
		--extra-height: 0px;
	}
	.gallery-anchor.expanded {
		--extra-height: calc(var(--detail-height) - var(--card-height));
	}

	.preview-column {
		position: absolute;
		inset: 0 auto auto 0;
		width: var(--preview-width);
		transform: translateX(calc(var(--column) * (var(--preview-width) + var(--gap))));
		transition: transform 500ms ease 200ms;
	}
	.column-offset {
		transform: translateX(calc(var(--after) * (var(--card-width) - var(--preview-width))));
		transition: transform 500ms ease;
	}

	.preview-column.current {
		z-index: 2;
	}
	.tile-position {
		position: absolute;
		left: 0;
		top: 0;
		transform: translateY(calc(var(--row) * (var(--card-height) + var(--gap))));
		transition: transform 500ms ease 200ms;
	}
	.tile-offset {
		transform: translateY(calc(var(--below) * var(--extra-height)));
		transition: transform 500ms ease;
	}

	.tile-position:has(.featured) {
		z-index: 2;
	}
	@media (hover: hover) and (pointer: fine) {
		.socials a:hover {
			transform: translateY(-3px) rotate(-6deg);
		}
	}
	@media (max-height: 480px) {
		.site-header {
			padding-top: max(0.25rem, env(safe-area-inset-top));
			padding-bottom: 0.25rem;
		}
		h1 {
			font-size: 1.5rem;
		}
	}
</style>
