import {
	BOARD_SIZE,
	BUBBLE_ICON_BRANCH,
	BUBBLE_ICON_PATH,
	BUBBLE_ICON_REPO,
	bubble,
} from "./base.js";
import {
	rebuildAllBubbleCharacters,
} from "./render.js";
import {
	uiRem,
} from "../core/utils.js";

export async function fetchBubbleIconRevision() {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 8000);
	try {
		const response = await fetch(
			`https://api.github.com/repos/${BUBBLE_ICON_REPO}/commits?sha=${BUBBLE_ICON_BRANCH}&path=${encodeURIComponent(BUBBLE_ICON_PATH)}&per_page=1`,
			{ cache: "no-store", signal: controller.signal }
		);
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const data = await response.json();
		const sha = data?.[0]?.sha;
		if (typeof sha !== "string" || !/^[0-9a-f]{40}$/i.test(sha)) {
			throw new Error("GitHub 未返回有效版本");
		}
		return sha;
	} finally {
		clearTimeout(timer);
	}
}

export async function fetchBubbleBackground(url) {
	const response = await fetch(url, { cache: "force-cache" });
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	const blob = await response.blob();
	if (blob.type && !blob.type.startsWith("image/")) {
		throw new Error("气泡背景不是图片");
	}
	return URL.createObjectURL(blob);
}

export function loadBubbleBackgroundImage(url) {
	return new Promise((resolve, reject) => {
		const image = new Image();
		image.decoding = "async";
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error("气泡背景加载失败"));
		image.src = url;
	});
}

export function applyBubbleBackground() {
	if (!bubble.preview || !bubble.backgroundUrl) return;
	bubble.preview.style.backgroundImage = `url("${bubble.backgroundUrl}")`;
	bubble.preview.style.backgroundSize = `${uiRem(BOARD_SIZE)} ${uiRem(BOARD_SIZE)}`;
	bubble.preview.style.backgroundPosition = "center";
	bubble.preview.style.backgroundRepeat = "no-repeat";
	bubble.preview.style.backgroundColor = "transparent";
}

export async function loadBubbleBackground() {
	if (bubble.backgroundUrl) {
		if (!bubble.backgroundImage) {
			try {
				bubble.backgroundImage = await loadBubbleBackgroundImage(bubble.backgroundUrl);
				rebuildAllBubbleCharacters();
			} catch {

			}
		}
		applyBubbleBackground();
		return bubble.backgroundUrl;
	}
	if (bubble.backgroundLoadPromise) return bubble.backgroundLoadPromise;
	bubble.backgroundLoadPromise = (async () => {
		let revision = BUBBLE_ICON_BRANCH;
		try {
			revision = await fetchBubbleIconRevision();
		} catch (error) {
			console.warn("[FairyPost] bubble icon revision failed", error);
		}
		const candidates = [
			`https://cdn.jsdelivr.net/gh/${BUBBLE_ICON_REPO}@${revision}/${BUBBLE_ICON_PATH}`,
			`https://raw.githubusercontent.com/${BUBBLE_ICON_REPO}/${revision}/${BUBBLE_ICON_PATH}`,
		];
		for (const url of candidates) {
			let objectUrl = "";
			try {
				objectUrl = await fetchBubbleBackground(url);
				const image = await loadBubbleBackgroundImage(objectUrl);
				bubble.backgroundUrl = objectUrl;
				bubble.backgroundImage = image;
				applyBubbleBackground();
				rebuildAllBubbleCharacters();
				return objectUrl;
			} catch {
				if (objectUrl) URL.revokeObjectURL(objectUrl);

			}
		}
		console.warn("[FairyPost] bubble background unavailable");
		return "";
	})().finally(() => {
		bubble.backgroundLoadPromise = null;
	});
	return bubble.backgroundLoadPromise;
}
