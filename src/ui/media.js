import {
	base64ToBytes,
	formatFileSize,
	getFileExtension,
	sanitizeDownloadName,
	getChatTime,
	getNickname,
	appendChatCard,
	isChatLogScrolledToEnd,
	scrollChatLogToEnd,
	uiRem,
} from "../core/utils.js";
import { isValidBoardSize } from "../protocol.js";
import { DEFAULT_BOARD_H, DEFAULT_BOARD_W } from "../constants.js";
import { forgetOutgoingTransfer } from "../core/transfer-store.js";
import {
	getDoodleScalePercent,
	getEmojiMaxHeight,
	subscribeFairyPostSettings,
} from "../core/settings.js";

const mediaCards = new Set();

function applyEmojiImageStyle(image, imageWidth, imageHeight, maxHeight) {
	if (!image) return;
	const width = Number(imageWidth) > 0 ? Number(imageWidth) : DEFAULT_BOARD_W;
	const height = Number(imageHeight) > 0 ? Number(imageHeight) : DEFAULT_BOARD_H;
	let displayMaxWidth = width;
	if (maxHeight > 0) {
		displayMaxWidth = Math.min(displayMaxWidth, maxHeight * width / height);
	}
	image.style.width = `min(100%, ${uiRem(displayMaxWidth)})`;
	image.style.maxWidth = "100%";
	image.style.height = "auto";
	image.style.removeProperty("max-height");
}

function applyDoodleScaleStyle(image, imageWidth, percent) {
	if (!image) return;
	const width = Number(imageWidth) > 0 ? Number(imageWidth) : DEFAULT_BOARD_W;
	const scale = Number(percent) > 0 ? Number(percent) / 100 : 1;
	image.style.width = `${scale * 100}%`;
	image.style.maxWidth = `min(100%, ${uiRem(width * scale)})`;
	image.style.height = "auto";
}

function updateImageStyles(settings) {
	for (const entry of mediaCards) {
		if (!entry.image) continue;
		if (entry.isEmoji) {
			applyEmojiImageStyle(entry.image, entry.imageWidth, entry.imageHeight, settings.emojiMaxHeight);
		} else if (entry.isDoodle) {
			applyDoodleScaleStyle(entry.image, entry.imageWidth, settings.doodleScalePercent);
		}
	}
}

subscribeFairyPostSettings((settings) => {
	updateImageStyles(settings);
});

function legacyDoodleTransferId(base64) {
	let hash = 2166136261;
	for (let index = 0; index < base64.length; index += 1) {
		hash ^= base64.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return `legacy-${(hash >>> 0).toString(36)}`;
}

export function registerMediaEntry(entry) {
		entry.createdAt = Date.now();
		entry.cleared = false;
		mediaCards.add(entry);
		return entry;
	}

export function clearMediaEntry(entry) {
		if (!entry || entry.cleared) return;
		entry.cleared = true;
		mediaCards.delete(entry);

		if (entry.transferId) {
			forgetOutgoingTransfer(entry.transferId);
		}

		try {
			entry.clear();
		} catch (error) {
			console.warn("[FairyPost] clear media failed", error);
		}
	}

export function clearOldMedia(maxAgeMs) {
		const now = Date.now();
		for (const entry of [...mediaCards]) {
			if (!entry.card?.isConnected) {
				clearMediaEntry(entry);
			} else if (now - entry.createdAt > maxAgeMs) {
				clearMediaEntry(entry);
			}
		}
	}

export function getMediaCardCount() {
	return mediaCards.size;
}

export function clearMediaCardRegistry() {
	mediaCards.clear();
}

	export function renderDoodleImage(base64, sender, width, height, transferId = null, options = {}) {
		const log = document.getElementById("TextAreaChatLog");
		if (!log) return;

		const isEmoji = options.kind === "emoji";
		const imageWidth = isEmoji
			? (Number(width) > 0 ? Number(width) : DEFAULT_BOARD_W)
			: (isValidBoardSize(width, height) ? width : DEFAULT_BOARD_W);
		const imageHeight = isEmoji
			? (Number(height) > 0 ? Number(height) : DEFAULT_BOARD_H)
			: (isValidBoardSize(width, height) ? height : DEFAULT_BOARD_H);
		const mime = isEmoji ? (options.mime || "image/png") : "image/png";
		const emojiMaxHeight = isEmoji ? getEmojiMaxHeight() : 0;
		const doodleScalePercent = isEmoji ? 100 : getDoodleScalePercent();

		const card = document.createElement("div");
		card.className = "ChatMessage ChatMessageAction";
		card.dataset.time = getChatTime();
		card.dataset.sender = String(sender.MemberNumber);
		card.dataset.fairyPost = isEmoji ? "emoji" : "image";
		if (!isEmoji) card.dataset.fairyPostTransferId = transferId || legacyDoodleTransferId(base64);
		card.style.maxWidth = "100%";
		card.style.padding = `${uiRem(4)} 0`;
		card.style.setProperty("--label-color", sender.LabelColor || "#888888");

		const image = new Image();
		image.width = imageWidth;
		image.height = imageHeight;
		image.alt = `${getNickname(sender)}${isEmoji ? "的表情包" : "的涂鸦"}`;
		image.decoding = "async";
		image.loading = "eager";
		image.style.cssText = isEmoji
			? "display:block;width:auto;max-width:100%;height:auto;" +
				"object-fit:contain;background:#fff;border-radius:0.0625rem;"
			: "display:block;height:auto;background:#fff;border-radius:0.0625rem;";
		if (isEmoji) {
			applyEmojiImageStyle(image, imageWidth, imageHeight, emojiMaxHeight);
		} else {
			applyDoodleScaleStyle(image, imageWidth, doodleScalePercent);
		}
		image.src = `data:${mime};base64,${base64}`;

		let keepScrolledToEnd = false;
		let scrollTopAfterAppend = 0;
		const onImageError = () => card.remove();
		const onImageLoad = () => {
			try {
				if (!keepScrolledToEnd) return;
				if (Math.abs(log.scrollTop - scrollTopAfterAppend) > 1) return;
				scrollChatLogToEnd(log);
			} catch {

			}
		};

		image.addEventListener("error", onImageError, { once: true });
		image.addEventListener("load", onImageLoad, { once: true });

		const actions = document.createElement("div");
		actions.className = "fairy-post-media-actions";

		const clearButton = document.createElement("button");
		clearButton.type = "button";
		clearButton.className = "fairy-post-media-clear";
		clearButton.textContent = "清除";

		actions.append(clearButton);
		card.append(image, actions);

		appendChatCard(card);
		keepScrolledToEnd = isChatLogScrolledToEnd(log);
		scrollTopAfterAppend = log.scrollTop;

		const entry = registerMediaEntry({
			type: "image",
			card,
			transferId,
			image,
			isEmoji,
			isDoodle: !isEmoji,
			imageWidth,
			imageHeight,
			clear: () => {
				image.removeEventListener("error", onImageError);
				image.removeEventListener("load", onImageLoad);
				image.removeAttribute("src");
				image.remove();
				actions.remove();

				const placeholder = document.createElement("div");
				placeholder.className = "fairy-post-cleared";
				placeholder.textContent = isEmoji ? "该表情包已被清除" : "该图片已被清除";
				card.append(placeholder);
			},
		});

		clearButton.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			clearMediaEntry(entry);
		});
	}

export function renderEmojiImage(base64, sender, mime, width, height, transferId = null) {
		renderDoodleImage(base64, sender, width, height, transferId, { kind: "emoji", mime });
	}

export function renderFileCard(base64, transfer) {
		const log = document.getElementById("TextAreaChatLog");
		if (!log) return;

		let bytes;
		try {
			bytes = base64ToBytes(base64);
		} catch (error) {
			console.warn("[FairyPost] file decode failed", error);
			return;
		}

		const blob = new Blob([bytes], { type: transfer.mime || "application/octet-stream" });

		const card = document.createElement("div");
		card.className = "ChatMessage ChatMessageAction";
		card.dataset.time = getChatTime();
		card.dataset.sender = String(transfer.senderMemberNumber);
		card.dataset.fairyPost = "file";
		card.style.maxWidth = "100%";
		card.style.padding = `${uiRem(4)} 0`;
		card.style.setProperty("--label-color", transfer.sender?.LabelColor || "#888888");

		const row = document.createElement("div");
		row.className = "fairy-post-file-row";

		const icon = document.createElement("div");
		icon.className = "fairy-post-file-icon";
		icon.textContent = "📄";

		const info = document.createElement("div");
		info.className = "fairy-post-file-info";

		const name = document.createElement("div");
		name.className = "fairy-post-file-card-name";
		name.textContent = transfer.name || "未命名文件";

		const meta = document.createElement("div");
		meta.className = "fairy-post-file-card-meta";
		meta.textContent = `扩展名 ${getFileExtension(transfer.name)} · ${formatFileSize(bytes.length)}`;

		const download = document.createElement("button");
		download.type = "button";
		download.className = "fairy-post-file-download";
		download.textContent = "下载";
		download.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			try {
				const url = URL.createObjectURL(blob);
				const link = document.createElement("a");
				link.href = url;
				link.download = sanitizeDownloadName(transfer.name);
				link.style.display = "none";
				document.body.appendChild(link);
				link.click();
				link.remove();
				setTimeout(() => URL.revokeObjectURL(url), 5000);
			} catch (error) {
				console.warn("[FairyPost] download failed", error);
			}
		});

		const clearButton = document.createElement("button");
		clearButton.type = "button";
		clearButton.className = "fairy-post-media-clear fairy-post-file-clear";
		clearButton.textContent = "清除";

		info.append(name, meta);
		row.append(icon, info, download, clearButton);
		card.append(row);

		appendChatCard(card);

		const entry = registerMediaEntry({
			type: "file",
			card,
			transferId: transfer.id,
			clear: () => {
				row.remove();

				const placeholder = document.createElement("div");
				placeholder.className = "fairy-post-cleared";
				placeholder.textContent = "该文件已被清除";
				card.append(placeholder);
			},
		});

		clearButton.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			clearMediaEntry(entry);
		});
	}
