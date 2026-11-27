// Rebuild responsive gallery assets from the original screenshots in static/.
// Uses the existing Playwright dev dependency and an installed Chromium browser.
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const columns = JSON.parse(await readFile(path.join(root, 'src/lib/projects.json'), 'utf8'));
const output = path.join(root, 'static/projects');
await mkdir(output, { recursive: true });

let browser;
try {
	browser = await chromium.launch();
} catch {
	browser = await chromium.launch({ channel: 'chrome' });
}

let originalBytes = 0;
let generatedBytes = 0;
try {
	const page = await browser.newPage();
	for (const project of columns.flat()) {
		const input = await readFile(path.join(root, 'static', project.image));
		originalBytes += input.length;
		for (const { width, grayscale } of [
			{ width: 384, grayscale: false },
			{ width: 768, grayscale: false },
			{ width: 384, grayscale: true }
		]) {
			const encoded = await page.evaluate(
				async ({ data, width, grayscale }) => {
					const image = new Image();
					image.src = `data:image/png;base64,${data}`;
					await image.decode();
					const canvas = document.createElement('canvas');
					// Keep the actual width equal to the gallery's srcset descriptor,
					// including covers slightly smaller than the largest variant.
					canvas.width = width;
					canvas.height = Math.round((image.naturalHeight * canvas.width) / image.naturalWidth);
					const context = canvas.getContext('2d');
					context.imageSmoothingQuality = 'high';
					if (grayscale) context.filter = 'grayscale(1)';
					context.drawImage(image, 0, 0, canvas.width, canvas.height);
					return canvas.toDataURL('image/webp', 0.86).split(',')[1];
				},
				{ data: input.toString('base64'), width, grayscale }
			);
			const bytes = Buffer.from(encoded, 'base64');
			generatedBytes += bytes.length;
			await writeFile(
				path.join(
					output,
					project.image.replace(/\.png$/, `-${width}${grayscale ? '-gray' : ''}.webp`)
				),
				bytes
			);
		}
	}
} finally {
	await browser.close();
}
console.log(
	`Originals: ${(originalBytes / 1024 / 1024).toFixed(2)} MiB; responsive assets including grayscale previews: ${(generatedBytes / 1024 / 1024).toFixed(2)} MiB`
);
