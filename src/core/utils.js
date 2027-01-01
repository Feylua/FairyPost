export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function getUiScale() {
	try {
		const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
		if (Number.isFinite(rootFontSize) && rootFontSize > 0) return rootFontSize / 32;
	} catch {

	}
	return 1.25;
}

export function uiRem(value) {
	const px = Number(value);
	return `${(Number.isFinite(px) ? px : 0) / 32}rem`;
}

export function uiPx(value) {
	const px = Number(value);
	return (Number.isFinite(px) ? px : 0) * getUiScale();
}

export function clamp(value, min, max) {
	return Math.max(min, Math.min(max, value));
}

export function getNickname(C) {
	try {
		if (typeof CharacterNickname === "function") return CharacterNickname(C);
	} catch {

	}
	return C?.Nickname || C?.Name || "玩家";
}

export function getChatTime() {
	try {
		if (typeof ChatRoomCurrentTime === "function") return ChatRoomCurrentTime();
	} catch {

	}
	return new Date().toTimeString().slice(0, 5);
}

export function isChatLogScrolledToEnd(log = document.getElementById("TextAreaChatLog")) {
	if (!log) return false;
	if (typeof ElementIsScrolledToEnd === "function") {
		try {
			return ElementIsScrolledToEnd("TextAreaChatLog");
		} catch {

		}
	}
	return log.scrollHeight - log.scrollTop - log.clientHeight <= 1;
}

export function scrollChatLogToEnd(log = document.getElementById("TextAreaChatLog")) {
	if (!log) return;
	if (typeof ElementScrollToEnd === "function") {
		try {
			ElementScrollToEnd("TextAreaChatLog");
		} catch {

		}
	}
	log.scrollTop = log.scrollHeight;
}

export function runWithChatScrollAtEnd(callback) {
	const log = document.getElementById("TextAreaChatLog");
	if (!log) return callback();
	const isScrolledToEnd = isChatLogScrolledToEnd(log);
	try {
		return callback();
	} finally {
		if (isScrolledToEnd) scrollChatLogToEnd(log);
	}
}

export function appendChatCard(card) {
	const log = document.getElementById("TextAreaChatLog");
	if (!log) return false;
	const isScrolledToEnd = isChatLogScrolledToEnd(log);
	try {
		if (typeof ChatRoomAppendChat === "function") {
			ChatRoomAppendChat(card);
		} else {
			log.appendChild(card);
		}
	} catch (error) {
		console.warn("[FairyPost] chat card append failed", error);
	}
	if (!card?.isConnected) {
		try {
			log.appendChild(card);
		} catch (error) {
			console.warn("[FairyPost] chat card fallback append failed", error);
		}
	}
	if (isScrolledToEnd) scrollChatLogToEnd(log);
	return Boolean(card?.isConnected);
}

export function formatFileSize(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
	return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
}

export function formatKb(value) {
	return `${(value / 1024).toFixed(1)}KB`;
}

export function getFileExtension(name) {
	const match = /\.([^.\\/]+)$/.exec(String(name || ""));
	return match ? `.${match[1]}` : "无扩展名";
}

export function sanitizeDownloadName(name) {
	return String(name || "file")
		.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
		.slice(0, 180) || "file";
}

export function base64ToBytes(base64) {
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes;
}

export function arrayBufferToBase64(buffer) {
	const bytes = new Uint8Array(buffer);
	const parts = [];
	const block = 0x8000;
	for (let i = 0; i < bytes.length; i += block) {
		parts.push(String.fromCharCode(...bytes.subarray(i, i + block)));
	}
	return btoa(parts.join(""));
}

export function getPngSize(bytes) {
	if (!(bytes instanceof Uint8Array) || bytes.length < 33) return null;

	const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
	for (let i = 0; i < signature.length; i++) {
		if (bytes[i] !== signature[i]) return null;
	}

	if (String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]) !== "IHDR") {
		return null;
	}

	const width = ((bytes[16] << 24) | (bytes[17] << 16)
		| (bytes[18] << 8) | bytes[19]) >>> 0;
	const height = ((bytes[20] << 24) | (bytes[21] << 16)
		| (bytes[22] << 8) | bytes[23]) >>> 0;

	return { width, height };
}
