import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Project } from '../src/lib/projects';

const columns: Project[][] = JSON.parse(
	readFileSync(new URL('../src/lib/projects.json', import.meta.url), 'utf8')
);

test.beforeEach(async ({ page }) => {
	// Keep local checks independent of third-party analytics.
	await page.route('https://sandpiper-umami.up.railway.app/**', (route) => route.abort());
});

async function expectInsideViewport(page: Page, selector: string) {
	const viewport = page.viewportSize()!;
	const bounds = await page.locator(selector).boundingBox();
	expect(bounds).not.toBeNull();
	expect(bounds!.x).toBeGreaterThanOrEqual(0);
	expect(bounds!.y).toBeGreaterThanOrEqual(0);
	expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width + 1);
	expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height + 1);
}

async function settleGallery(page: Page) {
	await page.evaluate(async () => {
		await new Promise(requestAnimationFrame);
		await Promise.all(
			document.getAnimations().map((animation) => animation.finished.catch(() => {}))
		);
	});
}

for (const [width, height] of [
	[320, 568],
	[360, 640],
	[375, 667],
	[390, 844],
	[412, 915],
	[768, 1024],
	[1024, 768],
	[1440, 900],
	[844, 390],
	[667, 375],
	[568, 320]
]) {
	test(`gallery and controls fit ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Jack Sims', exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'D3 Portfolio', exact: true })).toBeVisible();
		await expectInsideViewport(page, '.featured');
		for (const selector of [
			'.site-header',
			'.next-column',
			'.previous-column',
			'.next-row',
			'.previous-row'
		]) {
			await expectInsideViewport(page, selector);
		}
		await page.getByRole('button', { name: 'Show project details', exact: true }).click();
		await expect(page.getByRole('region', { name: 'Project description' })).toBeVisible();
		await settleGallery(page);
		await expectInsideViewport(page, '.featured');
		await expectInsideViewport(page, '.actions');
		await expectInsideViewport(page, '.next-row');
		await page.getByRole('button', { name: 'Show screenshot only', exact: true }).click();
		await expect(page.getByRole('region', { name: 'Project description' })).toHaveCount(0);
		await page.getByRole('button', { name: 'Show project text', exact: true }).click();
		await expect(page.getByRole('region', { name: 'Project description' })).toBeVisible();
		await page.getByRole('button', { name: 'Close project details', exact: true }).click();
		await expect(
			page.getByRole('button', { name: 'Show project details', exact: true })
		).toBeVisible();
		expect(await page.locator('button button, a button, button a').count()).toBe(0);
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
			true
		);
	});
}

test('all projects can be reached and column selections are remembered', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await page.keyboard.press('ArrowLeft');
	for (const column of columns) {
		for (let i = 0; i < column.length; i++) await page.keyboard.press('ArrowUp');
		for (const [row, project] of column.entries()) {
			await expect(page.getByRole('heading', { name: project.title, exact: true })).toBeVisible();
			await expect
				.poll(() =>
					page.locator('.featured .project-image').evaluate((image) => {
						const screenshot = image as HTMLImageElement;
						return screenshot.complete && screenshot.naturalWidth > 0;
					})
				)
				.toBe(true);
			await page.getByRole('button', { name: 'Show project details', exact: true }).click();
			await expect(page.getByRole('region', { name: 'Project description' })).toHaveText(
				project.description
			);
			if (project.url)
				await expect(
					page.getByRole('link', { name: `Visit ${project.title}`, exact: true })
				).toHaveAttribute('href', project.url);
			if (project.source)
				await expect(
					page.getByRole('link', { name: `View ${project.title} source code`, exact: true })
				).toHaveAttribute('href', project.source);
			await page.keyboard.press('Escape');
			if (row < column.length - 1)
				await page.getByRole('button', { name: 'Next project', exact: true }).click();
		}
		await page.keyboard.press('ArrowRight');
	}
	await expect(page.getByRole('heading', { name: 'Laravel Demo', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Next column', exact: true })).toHaveCount(0);
	await page.keyboard.press('ArrowLeft');
	await expect(page.getByRole('heading', { name: 'Punchline', exact: true })).toBeVisible();
});

test('resizing and rotation keep the current selection and details usable', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/');
	await page.getByRole('button', { name: 'Next column', exact: true }).click();
	await page.getByRole('button', { name: 'Show project details', exact: true }).click();
	for (const viewport of [
		{ width: 320, height: 568 },
		{ width: 844, height: 390 },
		{ width: 768, height: 1024 }
	]) {
		await page.setViewportSize(viewport);
		await settleGallery(page);
		await expect(page.getByRole('heading', { name: 'Katapult', exact: true })).toBeVisible();
		await expectInsideViewport(page, '.featured');
		await expectInsideViewport(page, '.actions');
	}
});

test('gallery works before screenshots have finished loading', async ({ page }) => {
	await page.route('**/projects/*.webp', () => {
		/* Leave image requests pending. */
	});
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await page
		.getByRole('button', { name: 'Show project details', exact: true })
		.click({ timeout: 1500 });
	await expect(page.getByRole('region', { name: 'Project description' })).toBeVisible();
});

test('reduced motion disables gallery movement', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	const duration = await page
		.locator('.preview-column')
		.first()
		.evaluate((element) => getComputedStyle(element).transitionDuration);
	expect(parseFloat(duration)).toBeLessThan(0.001);
});

test('tabbing through controls keeps the gallery canvas in place', async ({ page }) => {
	await page.setViewportSize({ width: 667, height: 375 });
	await page.goto('/');
	for (let i = 0; i < 18; i++) {
		await page.keyboard.press('Tab');
		expect(await page.locator('.gallery').evaluate((gallery) => gallery.scrollTop)).toBe(0);
		await expectInsideViewport(page, '.featured');
	}
});

test('selection grows the actual tile before the delayed track movement', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/');
	const incoming = page.locator('[data-project="Katapult"] .tile-frame');
	const track = page.locator('.preview-column').nth(2);
	const initialWidth = (await incoming.boundingBox())!.width;
	const initialTransform = await track.evaluate((element) => getComputedStyle(element).transform);
	await page.locator('.next-column').click();
	await page.waitForTimeout(100);
	const intermediateWidth = (await incoming.boundingBox())!.width;
	expect(intermediateWidth).toBeGreaterThan(initialWidth + 1);
	expect(intermediateWidth).toBeLessThan(383);
	expect(await track.evaluate((element) => getComputedStyle(element).transform)).toBe(
		initialTransform
	);
	await settleGallery(page);
	expect((await incoming.boundingBox())!.width).toBeCloseTo(384, 0);
	expect(await track.evaluate((element) => getComputedStyle(element).transform)).not.toBe(
		initialTransform
	);
	await expectInsideViewport(page, '.featured');
	const heightBefore = (await incoming.boundingBox())!.height;
	await page.getByRole('button', { name: 'Show project details', exact: true }).click();
	await page.waitForTimeout(100);
	const intermediateHeight = (await incoming.boundingBox())!.height;
	expect(intermediateHeight).toBeGreaterThan(heightBefore + 1);
	expect(intermediateHeight).toBeLessThan(383);
	await settleGallery(page);
	expect((await incoming.boundingBox())!.height).toBeCloseTo(384, 0);
	await expect(page.locator('.featured .edge')).toHaveCount(4);
	expect(
		await page
			.locator('.next-column')
			.evaluate((element) => getComputedStyle(element).backgroundColor)
	).toBe('rgba(0, 0, 0, 0)');
});

test('virtualized previews fade out before removal and fade in on return', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/');
	const preview = page.locator('[data-project="Glory Farms"] .tile-surface');
	await page.keyboard.press('ArrowRight');
	await settleGallery(page);
	await expect(preview).toHaveCount(1);
	await page.keyboard.press('ArrowRight');
	await page.waitForTimeout(100);
	const fadingOut = await preview.evaluate((element) =>
		parseFloat(getComputedStyle(element).opacity)
	);
	expect(fadingOut).toBeGreaterThan(0);
	expect(fadingOut).toBeLessThan(1);
	await expect(preview).toHaveCount(0);
	await page.keyboard.press('ArrowLeft');
	await page.waitForTimeout(100);
	const fadingIn = await preview.evaluate((element) =>
		parseFloat(getComputedStyle(element).opacity)
	);
	expect(fadingIn).toBeGreaterThan(0);
	expect(fadingIn).toBeLessThan(1);
	await settleGallery(page);
	expect(await preview.evaluate((element) => parseFloat(getComputedStyle(element).opacity))).toBe(
		1
	);
});

test('rapid mobile navigation settles on one selected tile', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowRight']) {
		await page.keyboard.press(key);
	}
	await settleGallery(page);
	await expect(page.getByRole('heading', { name: 'After Hours', exact: true })).toBeVisible();
	await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);
	await expect(page.locator('.featured')).toHaveCount(1);
	await expectInsideViewport(page, '.featured');
	await expect(page.getByRole('button', { name: 'Next column', exact: true })).toHaveCount(0);
});

test('arrows and bevels fade in together when a tile becomes selected', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/');
	await page.getByRole('button', { name: 'Next column', exact: true }).click();
	const navigation = page.locator('.featured .navigation-layer');
	await page.waitForTimeout(80);
	expect(await navigation.evaluate((element) => Number(getComputedStyle(element).opacity))).toBe(0);
	await page.waitForTimeout(250);
	const intermediateOpacity = await navigation.evaluate((element) =>
		Number(getComputedStyle(element).opacity)
	);
	expect(intermediateOpacity).toBeGreaterThan(0);
	expect(intermediateOpacity).toBeLessThan(1);
	await expect(navigation.locator('.edge')).toHaveCount(4);
	await expect(navigation.locator('.gallery-arrow')).toHaveCount(4);
	await settleGallery(page);
	expect(await navigation.evaluate((element) => Number(getComputedStyle(element).opacity))).toBe(1);
});

for (const viewport of [
	{ width: 1440, height: 900 },
	{ width: 390, height: 844 }
]) {
	test(`content stays above the image overlay at the fade boundary (${viewport.width}px)`, async ({
		page
	}) => {
		await page.setViewportSize(viewport);
		await page.goto('/');
		await settleGallery(page);
		const content = page.locator('.featured .project-content');
		const button = page.getByRole('button', { name: 'Show project details', exact: true });
		const pixels: number[][] = [];
		for (const opacity of [1, 0.99]) {
			await content.evaluate((element, opacity) => {
				element.style.opacity = String(opacity);
			}, opacity);
			const screenshot = await button.screenshot();
			pixels.push(
				await page.evaluate(async (png) => {
					const image = new Image();
					image.src = `data:image/png;base64,${png}`;
					await image.decode();
					const canvas = document.createElement('canvas');
					canvas.width = image.width;
					canvas.height = image.height;
					const context = canvas.getContext('2d')!;
					context.drawImage(image, 0, 0);
					// Sample the white button surface clear of the chevron and rounded edge.
					return Array.from(
						context.getImageData(
							Math.floor(image.width * 0.8),
							Math.floor(image.height * 0.5),
							1,
							1
						).data
					);
				}, screenshot.toString('base64'))
			);
		}
		for (let channel = 0; channel < 3; channel++) {
			expect(Math.abs(pixels[0][channel] - pixels[1][channel])).toBeLessThanOrEqual(4);
		}
	});
}

test.describe('touch controls', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

	test('detail buttons stay mounted through repeated touch toggles', async ({ page }) => {
		await page.goto('/');
		const expand = await page
			.getByRole('button', { name: 'Show project details', exact: true })
			.elementHandle();
		const navigation = await page.locator('.featured .navigation-layer').elementHandle();
		for (let i = 0; i < 3; i++) {
			await page.getByRole('button', { name: 'Show project details', exact: true }).tap();
			await settleGallery(page);
			await page.getByRole('button', { name: 'Show screenshot only', exact: true }).tap();
			await page.getByRole('button', { name: 'Show project text', exact: true }).tap();
			await page.getByRole('button', { name: 'Close project details', exact: true }).tap();
			await settleGallery(page);
			expect(await expand!.evaluate((button) => button.isConnected)).toBe(true);
			expect(
				await navigation!.evaluate(
					(layer) => layer.isConnected && getComputedStyle(layer).opacity === '1'
				)
			).toBe(true);
			await expectInsideViewport(page, '.featured');
		}
	});

	test('outgoing buttons disable while the incoming controls fade in', async ({ page }) => {
		await page.goto('/');
		const outgoing = await page.locator('.featured .navigation-host').elementHandle();
		await page.getByRole('button', { name: 'Next column', exact: true }).tap();
		expect(await outgoing!.evaluate((host) => host.hasAttribute('inert'))).toBe(true);
		await settleGallery(page);
		await expect(page.getByRole('heading', { name: 'Katapult', exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Next column', exact: true }).tap();
		await settleGallery(page);
		await expect(page.getByRole('heading', { name: 'jacksims.dev', exact: true })).toBeVisible();
		await expect(page.locator('.navigation-host.active')).toHaveCount(1);
		await expectInsideViewport(page, '.featured');
	});
});

test.describe('mobile horizontal rendering', () => {
	test.use({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
		deviceScaleFactor: 3
	});

	test('a late first image load fades in after decoding instead of appearing at full opacity', async ({
		page
	}) => {
		let releaseImage!: () => void;
		const imageGate = new Promise<void>((resolve) => {
			releaseImage = resolve;
		});
		await page.route('**/projects/katapult5-768.webp', async (route) => {
			await imageGate;
			await route.continue();
		});
		await page.goto('/');
		await page.getByRole('button', { name: 'Next column', exact: true }).tap();
		await settleGallery(page);
		const image = page.locator('.featured .project-image');
		await expect(image).toHaveAttribute('src', '/projects/katapult5-768.webp');
		expect(await image.evaluate((node) => getComputedStyle(node).opacity)).toBe('0');
		expect(await image.evaluate((node) => (node as HTMLImageElement).complete)).toBe(false);
		expect(
			await page
				.locator('.featured .thumbnail-color img')
				.evaluate((node) => (node as HTMLImageElement).naturalWidth)
		).toBeGreaterThan(0);
		releaseImage();
		await expect
			.poll(() => image.evaluate((node) => Number(getComputedStyle(node).opacity)))
			.toBeGreaterThan(0);
		const intermediateOpacity = await image.evaluate((node) =>
			Number(getComputedStyle(node).opacity)
		);
		expect(intermediateOpacity).toBeLessThan(1);
		await settleGallery(page);
		expect(await image.evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
	});

	test('columns stay paintable through repeated horizontal swaps', async ({ page }) => {
		await page.goto('/');
		for (const direction of ['Next column', 'Previous column', 'Next column', 'Previous column']) {
			const outgoing = await page.locator('.preview-column.current').elementHandle();
			await page.getByRole('button', { name: direction, exact: true }).tap();
			await page.waitForTimeout(400);
			expect(await outgoing!.evaluate((node) => getComputedStyle(node).visibility)).toBe('visible');
			expect(await outgoing!.evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
			await settleGallery(page);
			await expectInsideViewport(page, '.featured');
		}
	});
});
