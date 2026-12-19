import {
	getNickname,
} from "../core/utils.js";
import {
	giftState,
} from "./base.js";

export function previewPathsForAsset(asset, fallbackGroup, fallbackName) {
	const paths = [];
	if (!asset) {
		paths.push(`Assets/Female3DCG/${fallbackGroup}/Preview/${fallbackName}.png`);
		return paths;
	}
	let base = "";
	try {
		base = typeof window.AssetGetPreviewPath === "function"
			? window.AssetGetPreviewPath(asset)
			: `Assets/Female3DCG/${asset.DynamicGroupName || fallbackGroup}/Preview`;
	} catch {
		base = `Assets/Female3DCG/${asset.DynamicGroupName || fallbackGroup}/Preview`;
	}
	let dynamic = "";
	try {
		dynamic = typeof asset.DynamicPreviewImage === "function"
			? asset.DynamicPreviewImage(window.Player) || ""
			: "";
	} catch {

	}
	if (dynamic) paths.push(`${base}/${asset.Name}${dynamic}.png`);
	paths.push(`${base}/${asset.Name}.png`);
	return [...new Set(paths)];
}

export function findAssetByName(name) {
	try {
		const groups = window.AssetGroup || [];
		const assetMapSize = window.AssetMap?.size || 0;
		const signature = `${groups.length}:${groups.reduce((sum, group) => sum + (group?.Asset?.length || 0), 0)}:${assetMapSize}`;
		if (!giftState.assetByNameCache || signature !== giftState.assetByNameSignature) {
			giftState.assetByNameCache = new Map();
			giftState.assetByNameSignature = signature;
			for (const group of groups) {
				for (const asset of group.Asset || []) {
					if (asset?.Name && !giftState.assetByNameCache.has(asset.Name)) {
						giftState.assetByNameCache.set(asset.Name, asset);
					}
				}
			}
			if (window.AssetMap) {
				for (const asset of window.AssetMap.values()) {
					if (asset?.Name && !giftState.assetByNameCache.has(asset.Name)) {
						giftState.assetByNameCache.set(asset.Name, asset);
					}
				}
			}
		}
		return giftState.assetByNameCache.get(name) || null;
	} catch {

	}
	return null;
}

export function getCraftPreviewPaths(craft) {
	const name = String(craft?.Item || "");
	const asset = findAssetByName(name);
	return previewPathsForAsset(asset, "ItemMisc", name || "Unknown");
}

export function loadImage(src) {
	return new Promise((resolve) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => resolve(null);
		image.src = src;
	});
}

export async function loadImageFromCandidates(paths) {
	for (const path of paths) {
		const image = await loadImage(path);
		if (image) return image;
	}
	return null;
}

export async function drawOutfitPreview(canvas, outfit) {
	const width = 144;
	const height = 144;
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	if (!ctx) {
		const icon = canvas.closest(".fairy-post-gift-preview-icon");
		canvas.remove();
		if (icon) showGiftNoPreview(icon);
		return;
	}
	ctx.clearRect(0, 0, width, height);

	const cloth = Array.isArray(outfit)
		? outfit.filter((entry) => entry && entry.Name && String(entry.Group || "").startsWith("Cloth"))
		: [];
	const sources = cloth.slice(0, 2).map((entry) => {
		const asset = window.AssetGet?.("Female3DCG", "Cloth", entry.Name)
			|| findAssetByName(entry.Name);
		return previewPathsForAsset(asset, "Cloth", entry.Name);
	});
	const images = (await Promise.all(sources.map(loadImageFromCandidates))).filter(Boolean);
	if (!images.length) {
		const icon = canvas.closest(".fairy-post-gift-preview-icon");
		canvas.remove();
		if (icon) showGiftNoPreview(icon);
		return;
	}

	const columns = images.length;
	const cell = images.length === 1
		? 126
		: Math.floor((144 - 12 - (columns - 1) * 4) / columns);
	const gap = 4;
	const rows = Math.ceil(images.length / columns);
	const totalWidth = columns * cell + (columns - 1) * gap;
	const totalHeight = rows * cell + (rows - 1) * gap;
	const startX = (width - totalWidth) / 2;
	const startY = (height - totalHeight) / 2;
	for (let i = 0; i < images.length; i++) {
		const image = images[i];
		const x = startX + (i % columns) * (cell + gap);
		const y = startY + Math.floor(i / columns) * (cell + gap);
		const ratio = Math.min(cell / image.width, cell / image.height);
		const drawW = image.width * ratio;
		const drawH = image.height * ratio;
		ctx.drawImage(image, x + (cell - drawW) / 2, y + (cell - drawH) / 2, drawW, drawH);
	}
}

export function renderTargetPreview(container, character) {
	if (!container) return;
	container.replaceChildren();
	const card = document.createElement("div");
	card.className = "fairy-post-gift-preview";
	const icon = document.createElement("div");
	icon.className = "fairy-post-gift-preview-icon fairy-post-gift-target-icon";
	icon.innerHTML = `<svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true">
		<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/>
		<path d="M4.5 20c.8-4 3.3-6 7.5-6s6.7 2 7.5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
	</svg>`;
	const name = document.createElement("div");
	name.className = "fairy-post-gift-preview-name";
	name.textContent = character ? getNickname(character) : "未选择";
	card.append(icon, name);
	container.appendChild(card);
}

export function renderItemPreview(container, item) {
	if (!container) return;
	container.replaceChildren();
	const card = document.createElement("div");
	card.className = "fairy-post-gift-preview";
	const icon = document.createElement("div");
	icon.className = "fairy-post-gift-preview-icon";
	const name = document.createElement("div");
	name.className = "fairy-post-gift-preview-name";

	if (!item) {
		showGiftNoPreview(icon);
		name.textContent = "未选择";
	} else if (item.kind === "none") {
		showGiftNoPreview(icon);
		name.textContent = item.name || "";
	} else {
		name.textContent = item.name || (item.kind === "outfit" ? "未命名套装" : "未命名物品");
		if (item.kind === "outfit") {
			const canvas = document.createElement("canvas");
			canvas.className = "fairy-post-gift-outfit-canvas";
			icon.appendChild(canvas);
			drawOutfitPreview(canvas, item.data);
		} else {
			const img = document.createElement("img");
			img.className = "fairy-post-gift-item-image";
			img.alt = "";
			const paths = getCraftPreviewPaths(item.data);
			let pathIndex = 0;
			const tryNext = () => {
				if (pathIndex >= paths.length) {
					showGiftNoPreview(icon);
					return;
				}
				img.src = paths[pathIndex++];
			};
			img.addEventListener("error", tryNext);
			tryNext();
			icon.appendChild(img);
		}
	}
	card.append(icon, name);
	container.appendChild(card);
}

export function showGiftNoPreview(icon) {
	icon.replaceChildren();
	icon.classList.add("is-empty");
	icon.textContent = "暂无预览";
}
