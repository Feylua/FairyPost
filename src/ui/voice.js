import { registerMediaEntry, clearMediaEntry } from "./media.js";
import { appendChatCard, base64ToBytes, getChatTime } from "../core/utils.js";

export function formatVoiceDuration(seconds) {
	const value = Number(seconds);
	return Number.isFinite(value) && value > 0 ? `${value.toFixed(2)}秒` : "未知时长";
}

export function renderVoiceCard(base64, transfer) {
	const log = document.getElementById("TextAreaChatLog");
	if (!log) return;

	let bytes;
	try {
		bytes = base64ToBytes(base64);
	} catch (error) {
		console.warn("[FairyPost] voice decode failed", error);
		return;
	}

	const blob = new Blob([bytes], { type: transfer.mime || "audio/webm" });
	const url = URL.createObjectURL(blob);
	const audio = new Audio(url);
	audio.controls = true;
	audio.preload = "metadata";
	audio.className = "fairy-post-voice-card-audio";

	const card = document.createElement("div");
	card.className = "ChatMessage ChatMessageAction";
	card.dataset.time = getChatTime();
	card.dataset.sender = String(transfer.senderMemberNumber);
	card.dataset.fairyPost = "voice";
	card.style.maxWidth = "100%";
	card.style.padding = "4px 0";
	card.style.setProperty("--label-color", transfer.sender?.LabelColor || "#888888");

	const row = document.createElement("div");
	row.className = "fairy-post-voice-row";

	const icon = document.createElement("div");
	icon.className = "fairy-post-voice-icon";
	icon.textContent = "🎤";

	const info = document.createElement("div");
	info.className = "fairy-post-voice-info";

	const title = document.createElement("div");
	title.className = "fairy-post-voice-title";
	title.textContent = "语音";

	const meta = document.createElement("div");
	meta.className = "fairy-post-voice-meta";
	meta.textContent = `时长 ${formatVoiceDuration(transfer.duration)}`;

	const clearButton = document.createElement("button");
	clearButton.type = "button";
	clearButton.className = "fairy-post-media-clear";
	clearButton.textContent = "清除";

	info.append(title, meta);
	row.append(icon, info, clearButton);
	card.append(row, audio);

	try {
		appendChatCard(card);
	} catch (error) {
		console.warn("[FairyPost] append voice card failed", error);
		log.appendChild(card);
	}

	const entry = registerMediaEntry({
		type: "voice",
		card,
		transferId: transfer.id,
		clear: () => {
			try {
				audio.pause();
				audio.removeAttribute("src");
				audio.load();
			} catch {
				/* ignore */
			}
			URL.revokeObjectURL(url);
			row.remove();
			audio.remove();

			const placeholder = document.createElement("div");
			placeholder.className = "fairy-post-cleared";
			placeholder.textContent = "该语音已被清除";
			card.append(placeholder);
		},
	});

	clearButton.addEventListener("click", (event) => {
		event.preventDefault();
		event.stopPropagation();
		clearMediaEntry(entry);
	});
}
