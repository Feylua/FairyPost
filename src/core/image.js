export function guessImageMime(pathname) {
	const ext = String(pathname || "").split(".").pop()?.toLowerCase() || "";
	const types = {
		png: "image/png",
		jpg: "image/jpeg",
		jpeg: "image/jpeg",
		webp: "image/webp",
		gif: "image/gif",
		bmp: "image/bmp",
	};
	return types[ext] || "";
}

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

					}
				},
			};
		} catch {

		}
		try {
			const source = await createImageBitmap(blob);
			return {
				source,
				cleanup: () => {
					try {
						source.close?.();
					} catch {

					}
				},
			};
		} catch {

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

const CANVAS_EXPORT_TYPES = [
	{ description: "PNG 图片", accept: { "image/png": [".png"] } },
	{ description: "JPEG 图片", accept: { "image/jpeg": [".jpg", ".jpeg"] } },
	{ description: "WebP 图片", accept: { "image/webp": [".webp"] } },
];

function getCanvasExportMime(fileName) {
	const lower = String(fileName || "").toLowerCase();
	if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
	if (lower.endsWith(".webp")) return "image/webp";
	return "image/png";
}

function canvasToBlob(canvas, mime) {
	return new Promise((resolve, reject) => {
		const output = mime === "image/jpeg"
			? (() => {
				const flattened = document.createElement("canvas");
				flattened.width = canvas.width;
				flattened.height = canvas.height;
				const ctx = flattened.getContext("2d");
				if (!ctx) return canvas;
				ctx.fillStyle = "#ffffff";
				ctx.fillRect(0, 0, flattened.width, flattened.height);
				ctx.drawImage(canvas, 0, 0);
				return flattened;
			})()
			: canvas;
		if (typeof output.toBlob !== "function") {
			reject(new Error("图片编码失败"));
			return;
		}
		const quality = mime === "image/png" ? undefined : 0.92;
		output.toBlob((blob) => {
			if (blob) resolve(blob);
			else reject(new Error("图片编码失败"));
		}, mime, quality);
	});
}

export async function copyCanvasToClipboard(canvas) {
	if (!canvas) throw new Error("画板不可用");
	if (!navigator.clipboard || typeof navigator.clipboard.write !== "function"
		|| typeof ClipboardItem !== "function") {
		throw new Error("当前浏览器不支持复制画板图片");
	}
	const blob = await canvasToBlob(canvas, "image/png");
	await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

async function downloadCanvasFallback(canvas, baseName) {
	const blob = await canvasToBlob(canvas, "image/png");
	const objectUrl = typeof URL.createObjectURL === "function"
		? URL.createObjectURL(blob)
		: "";
	const href = objectUrl || canvas.toDataURL("image/png");
	const link = document.createElement("a");
	link.href = href;
	link.download = `${baseName}.png`;
	link.style.display = "none";
	document.body.appendChild(link);
	link.click();
	link.remove();
	if (objectUrl) {
		setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
	}
}

export async function saveCanvasImage(canvas, options = {}) {
	if (!canvas) throw new Error("画板不可用");
	const baseName = String(options.suggestedName || "FairyPost")
		.replace(/\.(?:png|jpe?g|webp)$/i, "");
	if (typeof window.showSaveFilePicker === "function") {
		let handle;
		try {
			handle = await window.showSaveFilePicker({
				suggestedName: `${baseName}.png`,
				types: CANVAS_EXPORT_TYPES,
				excludeAcceptAllOption: true,
			});
		} catch (error) {
			if (error?.name === "AbortError") return { cancelled: true };
			throw error;
		}
		const mime = getCanvasExportMime(handle.name);
		const blob = await canvasToBlob(canvas, mime);
		const writable = await handle.createWritable();
		try {
			await writable.write(blob);
			await writable.close();
		} catch (error) {
			try {
				await writable.abort?.();
			} catch {

			}
			throw error;
		}
		return { cancelled: false, fileName: handle.name, mime };
	}

	await downloadCanvasFallback(canvas, baseName);
	return { cancelled: false, fileName: `${baseName}.png`, mime: "image/png", fallback: true };
}
