import {
	MAX_IMAGE_PIXELS,
	MAX_IMAGE_FILE_BYTES,
	MAX_CROP_DIMENSION,
	STAGE_PAD,
	CROP_MIN_SIZE,
} from "../constants.js";
import {
	clamp,
} from "../core/utils.js";
import {
	decodeImageSource,
} from "../core/image.js";
import {
	BOARD_SIZE,
	bubble,
} from "./base.js";
import {
	cancelBubbleText,
	commitBubbleText,
} from "./text.js";
import {
	closeBubbleMenus,
	pushBubbleHistory,
	scheduleBubbleSizeUpdate,
	setBubbleDirty,
	setBubbleStatus,
} from "./ui.js";

export function fitBubbleImageRect(width, height) {
	const pad = STAGE_PAD;
	const available = BOARD_SIZE - pad * 2;
	const scale = Math.min(available / width, available / height);
	const w = Math.max(1, width * scale);
	const h = Math.max(1, height * scale);
	return {
		x: (BOARD_SIZE - w) / 2,
		y: (BOARD_SIZE - h) / 2,
		w,
		h,
	};
}

export function getBubbleStagePoint(event) {
	const rect = bubble.stage.getBoundingClientRect();
	if (!rect.width || !rect.height) return { x: 0, y: 0 };
	return {
		x: clamp((event.clientX - rect.left) * BOARD_SIZE / rect.width, 0, BOARD_SIZE),
		y: clamp((event.clientY - rect.top) * BOARD_SIZE / rect.height, 0, BOARD_SIZE),
	};
}

export function getBubblePlacementRect() {
	const placement = bubble.placement;
	if (!placement) return { x: 0, y: 0, w: 0, h: 0 };
	return {
		x: placement.x,
		y: placement.y,
		w: placement.croppedW * placement.scale,
		h: placement.croppedH * placement.scale,
	};
}

export function getBubbleImageDragRect() {
	const placement = bubble.placement;
	if (!placement) return null;
	if (placement.stage === 1) return placement.crop;
	return getBubblePlacementRect();
}

export function hitBubbleImageCorner(rect, point) {
	const radius = 16;
	const corners = [
		[rect.x, rect.y, "lt"],
		[rect.x + rect.w, rect.y, "rt"],
		[rect.x, rect.y + rect.h, "lb"],
		[rect.x + rect.w, rect.y + rect.h, "rb"],
	];
	for (const [x, y, name] of corners) {
		if (Math.hypot(point.x - x, point.y - y) <= radius) return name;
	}
	return null;
}

export function drawBubbleStageHandles(ctx, rect) {
	ctx.save();
	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 1.5;
	ctx.setLineDash([6, 4]);
	ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
	ctx.setLineDash([]);
	const corners = [
		[rect.x, rect.y],
		[rect.x + rect.w, rect.y],
		[rect.x, rect.y + rect.h],
		[rect.x + rect.w, rect.y + rect.h],
	];
	for (const [x, y] of corners) {
		ctx.fillStyle = "#ffffff";
		ctx.strokeStyle = "#111111";
		ctx.lineWidth = 1.5;
		ctx.fillRect(x - 5, y - 5, 10, 10);
		ctx.strokeRect(x - 5.5, y - 5.5, 11, 11);
	}
	ctx.restore();
}

export function renderBubbleStage() {
	const placement = bubble.placement;
	const ctx = bubble.stageCtx;
	if (!placement || !ctx || !bubble.stage) return;
	ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	ctx.drawImage(bubble.canvas, 0, 0);
	if (placement.stage === 1) {
		const imageRect = placement.imageRect;
		ctx.drawImage(
			placement.source,
			imageRect.x,
			imageRect.y,
			imageRect.w,
			imageRect.h
		);
		const crop = placement.crop;
		ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
		ctx.fillRect(0, 0, BOARD_SIZE, crop.y);
		ctx.fillRect(0, crop.y + crop.h, BOARD_SIZE, BOARD_SIZE - crop.y - crop.h);
		ctx.fillRect(0, crop.y, crop.x, crop.h);
		ctx.fillRect(crop.x + crop.w, crop.y, BOARD_SIZE - crop.x - crop.w, crop.h);
		drawBubbleStageHandles(ctx, crop);
	} else if (placement.croppedCanvas) {
		const rect = getBubblePlacementRect();
		ctx.drawImage(placement.croppedCanvas, rect.x, rect.y, rect.w, rect.h);
		drawBubbleStageHandles(ctx, rect);
	}
}

export function updateBubblePlacementBar() {
	const placement = bubble.placement;
	const bar = bubble.placementBar;
	if (!bar || !placement) return;
	const step = bar.querySelector(".fairy-post-bubble-placement-step");
	const back = bar.querySelector('[data-bubble-place="back"]');
	const confirm = bar.querySelector('[data-bubble-place="confirm"]');
	if (step) step.textContent = placement.stage === 1 ? "1/2 裁剪" : "2/2 位置与缩放";
	if (back) back.hidden = placement.stage !== 2;
	if (confirm) {
		confirm.textContent = placement.stage === 1 ? "下一步" : "确定放置";
		confirm.title = placement.stage === 1 ? "确认裁剪并进入位置调整" : "确认放置";
	}
}

export function showBubblePlacementUi() {
	bubble.panel?.classList.add("is-placing");
	if (bubble.stage) bubble.stage.hidden = false;
	if (bubble.placementBar) bubble.placementBar.hidden = false;
	updateBubblePlacementBar();
}

export function hideBubblePlacementUi() {
	bubble.panel?.classList.remove("is-placing");
	if (bubble.stage) bubble.stage.hidden = true;
	if (bubble.placementBar) bubble.placementBar.hidden = true;
	bubble.placementDrag = null;
}

export function cancelBubbleImagePlacement() {
	const placement = bubble.placement;
	if (!placement) return;
	try {
		placement.cleanup?.();
	} catch {

	}
	bubble.placement = null;
	bubble.stageCtx?.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	hideBubblePlacementUi();
}

export function confirmBubbleCrop() {
	const placement = bubble.placement;
	if (!placement || placement.stage !== 1) return;
	const imageRect = placement.imageRect;
	const crop = placement.crop;
	const sx = clamp((crop.x - imageRect.x) / imageRect.w * placement.sourceW, 0, placement.sourceW - 1);
	const sy = clamp((crop.y - imageRect.y) / imageRect.h * placement.sourceH, 0, placement.sourceH - 1);
	const sw = clamp(crop.w / imageRect.w * placement.sourceW, 1, placement.sourceW - sx);
	const sh = clamp(crop.h / imageRect.h * placement.sourceH, 1, placement.sourceH - sy);

	let cw = Math.max(1, Math.round(sw));
	let ch = Math.max(1, Math.round(sh));
	const cropScale = Math.min(1, MAX_CROP_DIMENSION / Math.max(cw, ch));
	cw = Math.max(1, Math.round(cw * cropScale));
	ch = Math.max(1, Math.round(ch * cropScale));

	const cropped = document.createElement("canvas");
	cropped.width = cw;
	cropped.height = ch;
	const croppedCtx = cropped.getContext("2d");
	if (!croppedCtx) {
		setBubbleStatus("裁剪失败");
		return;
	}
	croppedCtx.drawImage(placement.source, sx, sy, sw, sh, 0, 0, cw, ch);
	placement.croppedCanvas = cropped;
	placement.croppedW = cw;
	placement.croppedH = ch;
	placement.stage = 2;
	placement.stageChangedAt = Date.now();
	const maxScale = Math.min(BOARD_SIZE / cw, BOARD_SIZE / ch);
	placement.maxScale = Math.max(0.01, maxScale);
	placement.minScale = Math.max(0.01, placement.maxScale * 0.2);
	placement.scale = Math.min(1, placement.maxScale);
	placement.x = (BOARD_SIZE - cw * placement.scale) / 2;
	placement.y = (BOARD_SIZE - ch * placement.scale) / 2;
	placement.drag = null;
	updateBubblePlacementBar();
	renderBubbleStage();
}

export function backToBubbleCrop() {
	const placement = bubble.placement;
	if (!placement || placement.stage !== 2) return;
	placement.stage = 1;
	placement.croppedCanvas = null;
	placement.croppedW = 0;
	placement.croppedH = 0;
	placement.drag = null;
	placement.stageChangedAt = Date.now();
	updateBubblePlacementBar();
	renderBubbleStage();
}

export function commitBubbleImagePlacement() {
	const placement = bubble.placement;
	if (!placement || placement.stage !== 2 || !placement.croppedCanvas) return;
	const rect = getBubblePlacementRect();
	const ctx = bubble.ctx;
	if (!ctx) return;
	pushBubbleHistory();
	ctx.save();
	ctx.drawImage(placement.croppedCanvas, rect.x, rect.y, rect.w, rect.h);
	ctx.restore();
	setBubbleDirty(true);
	scheduleBubbleSizeUpdate();
	try {
		placement.cleanup?.();
	} catch {

	}
	bubble.placement = null;
	bubble.stageCtx?.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	hideBubblePlacementUi();
	setBubbleStatus("");
}

export function handleBubblePlacementAction(action) {
	if (bubble.textEditor) {
		if (action === "cancel") cancelBubbleText();
		else if (action === "confirm") commitBubbleText();
		return;
	}
	const placement = bubble.placement;
	if (!placement) return;
	if (action === "cancel") {
		cancelBubbleImagePlacement();
	} else if (action === "back") {
		backToBubbleCrop();
	} else if (action === "confirm") {
		if (placement.stage === 1) confirmBubbleCrop();
		else commitBubbleImagePlacement();
	}
}

export function onBubbleStagePointerDown(event) {
	const placement = bubble.placement;
	if (!placement) return;
	if (event.pointerType === "mouse" && event.button !== 0) return;
	event.preventDefault();
	event.stopPropagation();
	const point = getBubbleStagePoint(event);

	if (placement.stage === 1) {
		const corner = hitBubbleImageCorner(placement.crop, point);
		if (!corner) return;
		placement.drag = {
			type: "crop",
			corner,
			startCrop: { ...placement.crop },
		};
	} else {
		const rect = getBubblePlacementRect();
		const corner = hitBubbleImageCorner(rect, point);
		const inside = point.x >= rect.x && point.x <= rect.x + rect.w
			&& point.y >= rect.y && point.y <= rect.y + rect.h;
		if (corner) {
			placement.drag = {
				type: "scale",
				corner,
				startRect: { ...rect },
			};
		} else if (inside) {
			placement.drag = {
				type: "pan",
				startX: placement.x,
				startY: placement.y,
				startPoint: point,
			};
		} else {
			return;
		}
	}
	try {
		bubble.stage.setPointerCapture?.(event.pointerId);
	} catch {

	}
}

export function onBubbleStagePointerMove(event) {
	const placement = bubble.placement;
	const drag = placement?.drag;
	if (!placement || !drag) return;
	event.preventDefault();
	event.stopPropagation();
	const point = getBubbleStagePoint(event);

	if (drag.type === "crop") {
		const imageRect = placement.imageRect;
		const start = drag.startCrop;
		const minW = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.w));
		const minH = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.h));
		let left = start.x;
		let top = start.y;
		let right = start.x + start.w;
		let bottom = start.y + start.h;
		if (drag.corner.includes("l")) left = clamp(point.x, imageRect.x, right - minW);
		if (drag.corner.includes("r")) right = clamp(point.x, left + minW, imageRect.x + imageRect.w);
		if (drag.corner.includes("t")) top = clamp(point.y, imageRect.y, bottom - minH);
		if (drag.corner.includes("b")) bottom = clamp(point.y, top + minH, imageRect.y + imageRect.h);
		placement.crop = { x: left, y: top, w: right - left, h: bottom - top };
	} else if (drag.type === "pan") {
		const rect = getBubblePlacementRect();
		const maxX = Math.max(0, BOARD_SIZE - rect.w);
		const maxY = Math.max(0, BOARD_SIZE - rect.h);
		placement.x = clamp(drag.startX + (point.x - drag.startPoint.x), 0, maxX);
		placement.y = clamp(drag.startY + (point.y - drag.startPoint.y), 0, maxY);
	} else if (drag.type === "scale") {
		const rect = drag.startRect;
		const anchor = {
			lt: { x: rect.x + rect.w, y: rect.y + rect.h },
			rt: { x: rect.x, y: rect.y + rect.h },
			lb: { x: rect.x + rect.w, y: rect.y },
			rb: { x: rect.x, y: rect.y },
		}[drag.corner];
		if (anchor) {
			const scaleX = Math.abs(point.x - anchor.x) / placement.croppedW;
			const scaleY = Math.abs(point.y - anchor.y) / placement.croppedH;
			const scale = clamp(Math.max(scaleX, scaleY), placement.minScale, placement.maxScale);
			const w = placement.croppedW * scale;
			const h = placement.croppedH * scale;
			let x = anchor.x;
			let y = anchor.y;
			if (drag.corner.includes("l")) x = anchor.x - w;
			if (drag.corner.includes("t")) y = anchor.y - h;
			placement.scale = scale;
			placement.x = clamp(x, 0, Math.max(0, BOARD_SIZE - w));
			placement.y = clamp(y, 0, Math.max(0, BOARD_SIZE - h));
		}
	}
	renderBubbleStage();
}

export function onBubbleStagePointerUp(event) {
	const placement = bubble.placement;
	if (!placement || !placement.drag) return;
	placement.drag = null;
	try {
		bubble.stage.releasePointerCapture?.(event.pointerId);
	} catch {

	}
}

export async function startBubbleImagePlacement(blob) {
	if (!blob || (blob.type && !blob.type.startsWith("image/"))) throw new Error("不是图片文件");
	if (blob.size > MAX_IMAGE_FILE_BYTES) throw new Error("图片文件太大");
	if (String(blob.type || "").toLowerCase().startsWith("image/svg")
		|| String(blob.name || "").toLowerCase().endsWith(".svg")) {
		throw new Error("暂不支持 SVG 图片");
	}
	if (bubble.placement) cancelBubbleImagePlacement();
	if (bubble.textEditor) commitBubbleText();
	bubble.imageLoading = true;
	let loaded = null;
	try {
		loaded = await decodeImageSource(blob);
		const source = loaded.source;
		const width = Number(source.naturalWidth || source.width) || 0;
		const height = Number(source.naturalHeight || source.height) || 0;
		if (!width || !height) throw new Error("图片尺寸无效");
		if (width * height > MAX_IMAGE_PIXELS) throw new Error("图片像素尺寸太大");
		const imageRect = fitBubbleImageRect(width, height);
		bubble.placement = {
			source,
			cleanup: loaded.cleanup,
			sourceW: width,
			sourceH: height,
			imageRect,
			crop: { ...imageRect },
			croppedCanvas: null,
			croppedW: 0,
			croppedH: 0,
			stage: 1,
			x: 0,
			y: 0,
			scale: 1,
			minScale: 1,
			maxScale: 1,
			drag: null,
			stageChangedAt: Date.now(),
		};
		bubble.imageLoading = false;
		showBubblePlacementUi();
		renderBubbleStage();
	} catch (error) {
		loaded?.cleanup?.();
		throw error;
	} finally {
		bubble.imageLoading = false;
	}
}

export async function insertBubbleImageFromFile(file) {
	try {
		closeBubbleMenus();
		await startBubbleImagePlacement(file);
	} catch (error) {
		console.warn("[FairyPost] bubble image file failed", error);
		setBubbleStatus(error?.message || "图片插入失败");
	}
}

export async function insertBubbleImageFromClipboard() {
	try {
		closeBubbleMenus();
		if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
			throw new Error("剪贴板不可用");
		}
		const items = await navigator.clipboard.read();
		let blob = null;
		for (const item of items) {
			const type = item.types.find((value) => value.startsWith("image/"));
			if (type) {
				blob = await item.getType(type);
				break;
			}
		}
		if (!blob) throw new Error("剪贴板中没有图片");
		await startBubbleImagePlacement(blob);
	} catch (error) {
		console.warn("[FairyPost] bubble clipboard image failed", error);
		setBubbleStatus(error?.message || "剪贴板图片读取失败");
	}
}

export async function insertBubbleImageFromUrl() {
	const input = bubble.panel?.querySelector(".fairy-post-image-url input");
	const url = String(input?.value || "").trim();
	if (!/^https?:\/\//i.test(url)) {
		setBubbleStatus("请输入 http:// 或 https:// 图片链接");
		return;
	}
	try {
		closeBubbleMenus();
		const response = await fetch(url, { mode: "cors", cache: "no-store" });
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const blob = await response.blob();
		await startBubbleImagePlacement(blob);
	} catch (error) {
		console.warn("[FairyPost] bubble url image failed", error);
		setBubbleStatus(error?.message || "外部图片加载失败");
	}
}
