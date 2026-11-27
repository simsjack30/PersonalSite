// Reveal a bitmap only after decode completes. Cached and slow first loads follow
// the same fade, instead of starting an animation around an empty <img> element.
export function fadeDecodedImage(node: HTMLImageElement, duration: number) {
	let disposed = false;
	// Hydrated, already-painted images must not be hidden and replayed on startup.
	let revealed = node.complete && node.naturalWidth > 0;
	let animation: Animation | undefined;
	let fadeDuration = duration;
	node.style.opacity = revealed ? '1' : '0';

	async function reveal() {
		if (disposed || revealed) return;
		try {
			await node.decode();
			if (disposed || revealed) return;
			revealed = true;
			animation = node.animate([{ opacity: 0 }, { opacity: 1 }], {
				duration: fadeDuration,
				easing: 'ease',
				fill: 'both'
			});
			await animation.finished;
			if (!disposed) {
				node.style.opacity = '1';
				animation.cancel();
			}
		} catch {
			// A removed image or a changed srcset can cancel decoding. A later load
			// event retries it; a failed image leaves the lower-resolution preview.
		}
	}

	node.addEventListener('load', reveal);
	void reveal();
	return {
		update(nextDuration: number) {
			fadeDuration = nextDuration;
			if (nextDuration === 0 && animation?.playState === 'running') animation.finish();
		},
		destroy() {
			disposed = true;
			node.removeEventListener('load', reveal);
			animation?.cancel();
		}
	};
}
