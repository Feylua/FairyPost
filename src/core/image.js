export async function decodeImageSource(blob) {
	if (typeof createImageBitmap === "function") {
		try {
			const source = await createImageBitmap(blob, { imageOrientation: "from-image" });
			return {
				source,
				cleanup: () => {
					try {
						source.close?.();
					} catch {
						/* ignore */
					}
				},
			};
		} catch {
			/* try default orientation */
		}
		try {
			const source = await createImageBitmap(blob);
			return {
				source,
				cleanup: () => {
					try {
						source.close?.();
					} catch {
						/* ignore */
					}
				},
			};
		} catch {
			/* fall through to HTMLImageElement */
		}
	}

	const objectUrl = URL.createObjectURL(blob);
	try {
		const image = new Image();
		image.decoding = "async";
		await new Promise((resolve, reject) => {
			image.onload = resolve;
			image.onerror = reject;
			image.src = objectUrl;
		});
		if (typeof image.decode === "function") {
			await image.decode().catch(() => {});
		}
		return {
			source: image,
			cleanup: () => URL.revokeObjectURL(objectUrl),
		};
	} catch (error) {
		URL.revokeObjectURL(objectUrl);
		throw error;
	}
}
