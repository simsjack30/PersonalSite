<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { fade } from 'svelte/transition';
	import { ChevronDown, ChevronUp, Globe, Github, Eye, EyeOff } from 'lucide-svelte';
	import { imagePath, type Project } from '$lib/projects';
	import { fadeDecodedImage } from '$lib/fadeDecodedImage';

	export let project: Project;
	export let active = false;
	export let visible = false;
	export let distance = 0;
	export let expanded = false;
	export let imageOnly = false;
	export let reducedMotion = false;
	// A clear inner ring blends smoothly to the ghost surface three tiles away.
	$: distanceFade = Math.min(1, Math.max(0, (distance - 0.5) / 2.5));
	$: previewFade = distanceFade * distanceFade * (3 - 2 * distanceFade);
	$: previewColor = (1 - distanceFade) ** 1.5;
	const dispatch = createEventDispatcher<{
		select: void;
		toggleDetails: void;
		toggleImage: void;
	}>();
</script>

<div
	class="tile-frame"
	class:featured={active}
	class:expanded
	class:ghost={!visible}
	style="--preview-fade: {previewFade}; --preview-color: {previewColor};"
	aria-hidden={!visible}
	inert={!visible}
>
	{#if visible}
		<div class="tile-surface" transition:fade={{ duration: reducedMotion ? 0 : 350 }}>
			<article class="project-card" class:image-only={imageOnly} aria-label={project.title}>
				<picture class="thumbnail">
					<img
						use:fadeDecodedImage={reducedMotion ? 0 : 300}
						src={imagePath(project, 384, true)}
						alt=""
						width="384"
						height="512"
						loading="lazy"
						decoding="async"
					/>
				</picture>
				<div class="thumbnail-color" aria-hidden="true">
					<img
						use:fadeDecodedImage={reducedMotion ? 0 : 300}
						src={imagePath(project, 384)}
						alt=""
						width="384"
						height="512"
						loading="lazy"
						decoding="async"
					/>
				</div>
				<div class="color-access" aria-hidden={!active}>
					{#if active}
						<div class="color-layer" transition:fade={{ duration: reducedMotion ? 0 : 400 }}>
							<img
								class="project-image"
								use:fadeDecodedImage={reducedMotion ? 0 : 400}
								src={imagePath(project, 768)}
								srcset="{imagePath(project, 384)} 384w, {imagePath(project, 768)} 768w"
								sizes="(max-width: 432px) calc(100vw - 48px), 384px"
								alt="{project.title} project screenshot"
								width="768"
								height="1024"
								fetchpriority="high"
								decoding="async"
							/>
						</div>
					{/if}
				</div>
				<div class="preview-wash" aria-hidden="true"></div>
				<div class="content-access" aria-hidden={!active} inert={!active}>
					{#if active}
						<div
							class="project-content"
							in:fade={{ duration: reducedMotion ? 0 : 300, delay: reducedMotion ? 0 : 200 }}
							out:fade={{ duration: reducedMotion ? 0 : 100 }}
						>
							<div
								class="details"
								class:shown={expanded}
								id="project-details"
								aria-hidden={!expanded}
								inert={!expanded}
							>
								{#if !imageOnly}
									<h2 aria-live="polite">{project.title}</h2>
									<!-- Keyboard users need to be able to focus and scroll long descriptions. -->
									<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
									<div
										class="description"
										tabindex="0"
										role="region"
										aria-label="Project description"
									>
										<p>{project.description}</p>
									</div>
									<p class="technologies">{project.technologies}</p>
								{/if}
								<div class="actions">
									{#if !imageOnly && project.url}
										<a
											class="round-button"
											href={project.url}
											target="_blank"
											rel="noopener noreferrer"
											aria-label="Visit {project.title}"
											title="Visit project"><Globe size={22} /></a
										>
									{/if}
									{#if !imageOnly && project.source}
										<a
											class="round-button"
											href={project.source}
											target="_blank"
											rel="noopener noreferrer"
											aria-label="View {project.title} source code"
											title="Source code"><Github size={22} /></a
										>
									{/if}
									<button
										class="round-button"
										on:click={() => dispatch('toggleImage')}
										aria-label={imageOnly ? 'Show project text' : 'Show screenshot only'}
										aria-pressed={imageOnly}
									>
										{#if imageOnly}<EyeOff size={22} />{:else}<Eye size={22} />{/if}
									</button>
									<button
										class="round-button"
										on:click={() => dispatch('toggleDetails')}
										aria-label="Close project details"
										aria-expanded={expanded}
										aria-controls="project-details"><ChevronUp size={24} /></button
									>
								</div>
							</div>
							<div class="summary" class:shown={!expanded} aria-hidden={expanded} inert={expanded}>
								<h2 aria-live="polite">{project.title}</h2>
								<p class="technologies">{project.technologies}</p>
								<button
									class="round-button"
									on:click={() => dispatch('toggleDetails')}
									aria-label="Show project details"
									aria-expanded={expanded}
									aria-controls="project-details"><ChevronDown size={26} /></button
								>
							</div>
						</div>
					{/if}
				</div>
			</article>
			{#if !active}
				<button
					class="select-tile"
					tabindex="-1"
					aria-label="Select {project.title}"
					on:click={() => dispatch('select')}
				></button>
			{/if}
			<slot />
		</div>
	{/if}
</div>

<style>
	.tile-frame {
		position: relative;
		width: var(--preview-width);
		height: var(--card-height);
		transition:
			width 500ms ease,
			height 500ms ease;
		contain: layout style;
	}
	.tile-frame.featured {
		width: var(--card-width);
		z-index: 2;
	}
	.tile-frame.expanded {
		height: var(--detail-height);
	}
	/* Keep the outline of real projects after their image content is culled. */
	.tile-frame::before {
		content: '';
		position: absolute;
		inset: 0;
		border: 1px solid #dedede;
		border-radius: 0.5rem;
		background: #f5f5f5;
		opacity: 1;
		pointer-events: none;
	}
	.tile-surface {
		position: absolute;
		inset: 0;
	}
	.thumbnail,
	.thumbnail-color,
	.color-access,
	.color-layer,
	.content-access,
	.project-content {
		position: absolute;
		inset: 0;
	}
	.thumbnail img,
	.thumbnail-color img,
	.project-image {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.thumbnail-color {
		opacity: var(--preview-color);
		transition: opacity 500ms ease;
	}
	.select-tile {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		border-radius: 0.5rem;
		background: transparent;
		cursor: pointer;
	}
	.preview-wash {
		position: absolute;
		inset: 0;
		border: 1px solid #dedede;
		border-radius: inherit;
		background: #f5f5f5;
		opacity: var(--preview-fade);
		transition: opacity 500ms ease;
		pointer-events: none;
	}
	.featured .preview-wash {
		opacity: 0;
	}
	.featured .project-card::after {
		opacity: 1;
	}
	@media (hover: hover) and (pointer: fine) {
		.tile-frame:not(.featured):hover .preview-wash {
			opacity: calc(var(--preview-fade) * 0.8);
		}
	}

	.project-card {
		position: absolute;
		inset: 0;
		isolation: isolate;
		overflow: hidden;
		border-radius: 0.5rem;
		background: #f5f5f5;
		color: white;
	}
	.project-image {
		position: absolute;
		inset: 0;
	}
	.project-card::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		background: linear-gradient(transparent, rgb(0 0 0 / 85%));
		opacity: 0;
		transition: opacity 300ms ease;
		pointer-events: none;
	}
	.featured.expanded .project-card::after {
		background: rgb(0 0 0 / 78%);
	}
	.project-card.image-only::after {
		opacity: 0;
	}
	/* Opacity animations must not move the content below the image overlay. */
	.content-access {
		z-index: 2;
	}
	.summary,
	.details {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: flex;
		flex-direction: column;
		height: 100%;
		padding: clamp(1rem, 4vw, 1.5rem);
		gap: 0.75rem;
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transition:
			opacity 120ms ease,
			visibility 0s 120ms;
	}
	.summary.shown,
	.details.shown {
		opacity: 1;
		visibility: visible;
		pointer-events: auto;
		transition:
			opacity 300ms ease 150ms,
			visibility 0s;
	}
	.summary {
		align-items: center;
		justify-content: center;
		text-align: center;
	}
	h2 {
		margin: 0;
		font-size: clamp(1.4rem, 5vw, 2rem);
		line-height: 1.15;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.technologies {
		margin: 0;
		font-size: clamp(0.8rem, 2.8vw, 1rem);
		line-height: 1.4;
		font-weight: 600;
	}
	.summary .round-button {
		margin-top: 0.4rem;
		flex-shrink: 0;
	}
	.description {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		font-size: clamp(0.9rem, 3.5vw, 1.05rem);
		line-height: 1.6;
	}
	.description p {
		margin: 0;
	}
	.details .technologies {
		font-size: 0.8rem;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		flex-shrink: 0;
		margin-top: auto;
	}

	.round-button {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		color: black;
		background: white;
		cursor: pointer;
		transition: transform 160ms ease;
	}
	.round-button:active {
		transform: scale(0.92);
	}
	@media (hover: hover) and (pointer: fine) {
		.round-button:hover {
			transform: scale(1.08);
		}
	}
	@media (max-height: 480px) {
		.summary,
		.details {
			gap: 0.4rem;
			padding: 0.75rem 1.25rem;
		}
		.details {
			padding-top: 1.75rem;
		}
		h2 {
			font-size: 1.25rem;
		}
		.technologies {
			font-size: 0.75rem;
		}
		.details > .technologies {
			display: none;
		}
	}
</style>
