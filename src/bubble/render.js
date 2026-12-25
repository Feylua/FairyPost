import {
	BASE_CHARACTER_CANVAS_WIDTH,
	BASE_CHARACTER_CENTER_X,
	BUBBLE_IMAGE_SIZE,
	DEFAULT_HEAD_SETTINGS,
	MAX_HEAD_SCALE,
	MIN_HEAD_SCALE,
	bubble,
	selfMemberNumber,
} from "./base.js";
import {
	parseBubbleSetting,
} from "./protocol.js";

export function findBubbleCharacter(member) {
	const self = selfMemberNumber();
	if (member === self) return window.Player || null;
	for (const list of [window.ChatRoomCharacter, window.ChatRoomCharacterDrawlist]) {
		if (!Array.isArray(list)) continue;
		const found = list.find((C) => Number(C?.MemberNumber) === member);
		if (found) return found;
	}
	return null;
}

export function rebuildBubbleCharacter(member) {
	const C = findBubbleCharacter(member);
	if (!C) return;
	try {
		if (typeof window.CharacterLoadCanvas === "function") {
			window.CharacterLoadCanvas(C);
		} else {
			C.MustDraw = true;
		}
	} catch {
		C.MustDraw = true;
	}
}

export function rebuildAllBubbleCharacters() {
	rebuildBubbleCharacter(selfMemberNumber());
	for (const member of bubble.remoteBubbles.keys()) {
		rebuildBubbleCharacter(member);
	}
}

export function getCharacterCanvasUpperOverflow() {
	try {
		if (typeof CanvasUpperOverflow === "number") return CanvasUpperOverflow;
	} catch {

	}
	return 700;
}

export function getCharacterCanvasWidth(C) {
	const width = Number(C?.Canvas?.width);
	return Number.isFinite(width) && width > 0 ? width : BASE_CHARACTER_CANVAS_WIDTH;
}

export function getBubbleLayerData(C) {
	const member = Number(C?.MemberNumber) || 0;
	if (!member || !bubble.backgroundImage) return null;
	const isSelf = member === selfMemberNumber();
	if (isSelf && !bubble.visible) return null;
	const settings = isSelf ? bubble.headDraft : bubble.remoteBubbles.get(member);
	const content = isSelf
		? bubble.savedContentImage
		: bubble.imageCache.get(settings?.imageKey)?.image;
	if (!settings || !content) return null;
	const background = bubble.backgroundImage;
	if (!background.complete || !background.naturalWidth) return null;
	if (!content.complete || !content.naturalWidth) return null;

	const headPosX = parseBubbleSetting(settings.posX, DEFAULT_HEAD_SETTINGS.posX);
	const headPosY = parseBubbleSetting(settings.posY, DEFAULT_HEAD_SETTINGS.posY);
	const headScaleX = parseBubbleSetting(settings.scaleX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
	const headScaleY = parseBubbleSetting(settings.scaleY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
	return {
		background,
		content,
		posX: headPosX,
		posY: headPosY,
		width: BUBBLE_IMAGE_SIZE * headScaleX,
		height: BUBBLE_IMAGE_SIZE * headScaleY,
	};
}

export function drawBubbleOnCharacterCanvas(C) {
	if (!C) return false;
	const data = getBubbleLayerData(C);
	if (!data) {
		bubble.layerStatus.set(C, false);
		return false;
	}
	const y = getCharacterCanvasUpperOverflow() + data.posY;
	let drawn = false;

	try {
		for (const canvas of [C.Canvas, C.CanvasBlink]) {
			const ctx = canvas?.getContext("2d");
			if (!ctx) continue;
			const canvasWidth = Number(canvas.width) || getCharacterCanvasWidth(C);
			const x = canvasWidth / 2 + data.posX;
			ctx.save();
			ctx.globalCompositeOperation = "source-over";
			ctx.drawImage(data.background, x, y, data.width, data.height);
			ctx.drawImage(data.content, x, y, data.width, data.height);
			ctx.restore();
			drawn = true;
		}
	} catch {
		bubble.layerStatus.set(C, false);
		return false;
	}

	if (drawn) {
		if (C.Canvas) bubble.canvasOwners.set(C.Canvas, C);
		if (C.CanvasBlink) bubble.canvasOwners.set(C.CanvasBlink, C);
	}
	bubble.layerStatus.set(C, drawn);
	return drawn;
}

export function onBubbleCharacterDraw(args, next) {
	try {
		const source = args[0];
		const options = args[4];
		if (source instanceof HTMLCanvasElement && window.CurrentScreen === "ChatRoom"
			&& options && Array.isArray(options.SourcePos) && options.SourcePos.length >= 4
			&& !options.Invert && Number.isFinite(Number(options.SourcePos[3]))) {
			const C = bubble.canvasOwners.get(source);
			if (C) {
				const data = getBubbleLayerData(C);
				const yStart = Number(options.SourcePos[1]);
				if (data && Number.isFinite(yStart)) {
					const bubbleTop = getCharacterCanvasUpperOverflow() + data.posY;
					const extra = Math.max(0, yStart - Math.max(0, bubbleTop));
					const heightRatio = Number(C.HeightRatio) || 1;
					const zoom = Number(options.Width) / (getCharacterCanvasWidth(C) * heightRatio);
					if (extra > 0.01 && zoom > 0 && Number.isFinite(Number(options.Height))) {
						const shift = extra * heightRatio * zoom;
						args[3] = Number(args[3]) - shift;
						args[4] = {
							...options,
							SourcePos: [
								options.SourcePos[0],
								yStart - extra,
								options.SourcePos[2],
								Number(options.SourcePos[3]) + extra,
							],
							Height: Number(options.Height) + shift,
						};
					}
				}
			}
		}
	} catch {

	}
	return next(args);
}

export function drawBubbleOverhead(C, x, y, zoom) {
	const member = Number(C?.MemberNumber) || 0;
	if (!member || !bubble.backgroundUrl) return;
	if (typeof window.DrawImageResize !== "function") return;

	const isSelf = member === selfMemberNumber();
	if (isSelf && !bubble.visible) return;
	const settings = isSelf ? bubble.headDraft : bubble.remoteBubbles.get(member);
	const content = isSelf
		? bubble.savedContentImage
		: bubble.imageCache.get(settings?.imageKey)?.image;
	if (!settings || !content) return;

	const heightRatio = Number(C?.HeightRatio) || 1;
	let xOffset = 500 * (1 - heightRatio) / 2;
	let yOffset = 1000 * (1 - heightRatio) * Number(C?.HeightRatioProportion ?? 1)
		- (Number(C?.HeightModifier) || 0) * heightRatio;
	try {
		if (typeof window.CharacterAppearanceXOffset === "function") {
			xOffset = window.CharacterAppearanceXOffset(C, heightRatio);
		}
		if (typeof window.CharacterAppearanceYOffset === "function") {
			yOffset = window.CharacterAppearanceYOffset(C, heightRatio);
		}
	} catch {

	}
	const headPosX = parseBubbleSetting(settings.posX, DEFAULT_HEAD_SETTINGS.posX);
	const headPosY = parseBubbleSetting(settings.posY, DEFAULT_HEAD_SETTINGS.posY);
	const headScaleX = parseBubbleSetting(settings.scaleX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
	const headScaleY = parseBubbleSetting(settings.scaleY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE);

	const left = x + (xOffset + (BASE_CHARACTER_CENTER_X + headPosX) * heightRatio) * zoom;
	const top = y + (yOffset + headPosY * heightRatio) * zoom;
	const width = BUBBLE_IMAGE_SIZE * headScaleX * heightRatio * zoom;
	const height = BUBBLE_IMAGE_SIZE * headScaleY * heightRatio * zoom;
	window.DrawImageResize(bubble.backgroundUrl, left, top, width, height);
	window.DrawImageResize(content, left, top, width, height);
}
