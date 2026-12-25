import {
	BUBBLE_SIZE_LIMIT,
} from "../constants.js";
import {
	base64ToBytes,
} from "../core/utils.js";
import {
	saveCanvasImage,
} from "../core/image.js";
import {
	BOARD_SIZE,
	bubble,
	selfMemberNumber,
} from "./base.js";
import {
	startBubbleImagePlacement,
} from "./placement.js";
import {
	announceBubble,
} from "./protocol.js";
import {
	rebuildBubbleCharacter,
} from "./render.js";
import {
	createBubbleClippedCanvas,
	setBubbleStatus,
	updateBubbleVisibilityButton,
} from "./ui.js";

export function saveBubblePreview() {
	if (!bubble.canvas || !bubble.previewCtx) return;
	let contentBase64 = "";
	let clipped = null;
	try {
		clipped = createBubbleClippedCanvas();
		if (!clipped) throw new Error("裁剪失败");
		contentBase64 = clipped.toDataURL("image/png").split(",")[1] || "";
	} catch {
		setBubbleStatus("图片编码失败");
		return;
	}
	if (!contentBase64) {
		setBubbleStatus("图片编码失败");
		return;
	}
	if (contentBase64.length > BUBBLE_SIZE_LIMIT) {
		setBubbleStatus("气泡内容超过120KB，无法保存");
		return;
	}
	try {
		bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
		bubble.previewCtx.drawImage(clipped, 0, 0);
	} catch {
		setBubbleStatus("保存失败");
		return;
	}
	const image = new Image();
	image.decoding = "async";
	image.onload = () => {
		if (bubble.savedContentImage === image) {
			rebuildBubbleCharacter(selfMemberNumber());
		}
	};
	image.src = `data:image/png;base64,${contentBase64}`;
	bubble.savedContentBase64 = contentBase64;
	bubble.savedContentImage = image;
	updateBubbleVisibilityButton();
	announceBubble();
	setBubbleStatus("");
}

export async function importBubbleFromCurrent() {
	if (!bubble.savedContentBase64) {
		setBubbleStatus("当前没有气泡内容");
		return;
	}
	try {
		const bytes = base64ToBytes(bubble.savedContentBase64);
		await startBubbleImagePlacement(new Blob([bytes], { type: "image/png" }));
	} catch (error) {
		console.warn("[FairyPost] bubble current-content import failed", error);
		setBubbleStatus(error?.message || "导入失败");
	}
}

export async function exportBubbleBoard() {
	if (!bubble.canvas) {
		setBubbleStatus("导出失败");
		return;
	}
	try {
		const result = await saveCanvasImage(bubble.canvas, {
			suggestedName: "FairyPost-bubble",
		});
		if (!result?.cancelled) setBubbleStatus("已导出当前画板");
	} catch (error) {
		console.warn("[FairyPost] bubble export failed", error);
		setBubbleStatus("导出失败");
	}
}

export function deleteBubblePreview() {
	if (!bubble.previewCtx) return;
	bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	bubble.savedContentBase64 = "";
	bubble.savedContentImage = null;
	bubble.visible = true;
	updateBubbleVisibilityButton();
	rebuildBubbleCharacter(selfMemberNumber());
	announceBubble();
	setBubbleStatus("");
}

export function toggleBubbleVisibility() {
	if (!bubble.savedContentBase64) return;
	bubble.visible = !bubble.visible;
	rebuildBubbleCharacter(selfMemberNumber());
	updateBubbleVisibilityButton();
	announceBubble();
}
