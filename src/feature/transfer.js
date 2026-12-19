import {
	BASE64_RE,
	CHUNK_SEND_INTERVAL_MS,
	CONTENT,
	EMOJI_IMAGE_MIMES,
	EMOJI_MAX_B64_CHARS,
	EMOJI_MAX_BYTES,
	MAX_B64_CHARS,
	MAX_FILE_B64_CHARS,
	MAX_FILE_BYTES,
	MAX_INCOMING_TRANSFERS,
	MAX_PNG_BYTES,
	MAX_VOICE_B64_CHARS,
	MAX_VOICE_BYTES,
	MOD_VERSION,
	PROTO,
	REQUEST_CONTENT,
	TRANSFER_RETENTION_MS,
} from "../constants.js";
import { state } from "../core/state.js";
import { appendChatCard, base64ToBytes, getChatTime, getPngSize, sleep } from "../core/utils.js";
import {
	buildChunkPayload,
	isLegacySingleEntry,
	isTransferId,
	parseIncomingChunk,
} from "../protocol.js";
import { renderDoodleImage, renderEmojiImage, renderFileCard } from "../ui/media.js";
import { renderVoiceCard } from "../ui/voice.js";
import {
	completedTransfers,
	incomingTransfers,
	outgoingTransfers,
} from "../core/transfer-store.js";

export function clearTransferState() {
	for (const transfer of incomingTransfers.values()) {
		clearTimeout(transfer.timeout);
		clearTimeout(transfer.cleanupTimer);
		transfer.failureCard?.remove();
	}
	incomingTransfers.clear();
	outgoingTransfers.clear();
	completedTransfers.clear();
}

export function rememberOutgoing(record) {
	if (outgoingTransfers.size >= 8) {
		const oldestKey = outgoingTransfers.keys().next().value;
		if (oldestKey != null) outgoingTransfers.delete(oldestKey);
	}
	outgoingTransfers.set(record.id, record);
	setTimeout(() => {
		if (outgoingTransfers.get(record.id) === record) {
			outgoingTransfers.delete(record.id);
		}
	}, TRANSFER_RETENTION_MS);
}

function handleLegacySingle(entry, sender) {
	if (!isLegacySingleEntry(entry)) return;
	if (entry.D.length > MAX_B64_CHARS) return;
	if (entry.D.length % 4 !== 0 || !BASE64_RE.test(entry.D)) return;

	let bytes;
	try {
		bytes = base64ToBytes(entry.D);
	} catch {
		return;
	}

	if (bytes.length > MAX_PNG_BYTES) return;

	const size = getPngSize(bytes);
	if (!size || size.width !== entry.W || size.height !== entry.H) return;

	try {
		renderDoodleImage(entry.D, sender, entry.W, entry.H);
	} catch (error) {
		console.warn("[FairyPost] legacy render failed", error);
	}
}

function transferNoun(kind) {
	if (kind === "voice") return "语音";
	if (kind === "file") return "文件";
	if (kind === "emoji") return "表情包";
	return "图片";
}

function scheduleIncomingRetry(transfer, attempt) {
	if (!transfer || transfer.expired || transfer.failed) return;
	clearTimeout(transfer.timeout);

	const delays = [500, 1000, 2000, 4000];
	const delay = delays[attempt];
	if (!Number.isFinite(delay)) {
		transfer.timeout = setTimeout(() => {
			if (transfer.expired || transfer.failed) return;
			const noun = transferNoun(transfer.kind);
			failIncomingTransfer(transfer, `${noun}接收失败（自动补片失败，请手动刷新重试）`);
		}, 4000);
		return;
	}

	transfer.timeout = setTimeout(() => {
		if (transfer.expired || transfer.failed) return;
		if (transfer.received >= transfer.count) return;
		requestMissingChunks(transfer);
		scheduleIncomingRetry(transfer, attempt + 1);
	}, delay);
}

function handleIncomingChunk(info, sender) {
	const key = `${sender.MemberNumber}:${info.id}`;
	if (completedTransfers.has(key)) return;

	let transfer = incomingTransfers.get(key);

	if (!transfer) {
		if (incomingTransfers.size >= MAX_INCOMING_TRANSFERS) return;

		transfer = {
			key,
			id: info.id,
			kind: info.kind,
			sender,
			senderMemberNumber: sender.MemberNumber,
			count: info.count,
			total: info.total,
			width: info.width,
			height: info.height,
			mime: info.mime,
			name: info.name,
			size: info.size,
			duration: info.duration,
			parts: new Array(info.count).fill(null),
			received: 0,
			failed: false,
			expired: false,
			requesting: false,
			failureMessage: "",
			failureCard: null,
			timeout: null,
			cleanupTimer: null,
		};

		incomingTransfers.set(key, transfer);
		scheduleIncomingRetry(transfer, 0);
	}

	if (transfer.count !== info.count || transfer.total !== info.total) return;
	if (transfer.kind !== info.kind) return;
	if (transfer.width !== info.width || transfer.height !== info.height) return;
	if (transfer.mime !== info.mime || transfer.name !== info.name || transfer.size !== info.size) return;
	if (transfer.duration !== info.duration) return;
	if (transfer.expired) return;

	if (transfer.parts[info.index]) {
		if (!transfer.failed) return;
		transfer.parts[info.index] = info.chunk;
	} else {
		transfer.parts[info.index] = info.chunk;
		transfer.received += 1;
		if (transfer.received < transfer.count) {
			scheduleIncomingRetry(transfer, 0);
		}
	}

	if (transfer.failed) updateTransferFailure(transfer);

	if (transfer.received === transfer.count) {
		completeIncomingTransfer(transfer);
	}
}

function completeIncomingTransfer(transfer) {
	if (transfer.expired) return;

	const noun = transferNoun(transfer.kind);
	const maxTotal = transfer.kind === "file" ? MAX_FILE_B64_CHARS
		: transfer.kind === "voice" ? MAX_VOICE_B64_CHARS
			: transfer.kind === "emoji" ? EMOJI_MAX_B64_CHARS
				: MAX_B64_CHARS;
	const joined = transfer.parts.join("");
	if (joined.length !== transfer.total || joined.length > maxTotal) {
		failIncomingTransfer(transfer, `${noun}接收失败（数据校验失败）`);
		return;
	}

	let bytes;
	try {
		bytes = base64ToBytes(joined);
	} catch {
		failIncomingTransfer(transfer, `${noun}接收失败（数据校验失败）`);
		return;
	}

	if (transfer.kind === "file") {
		if (bytes.length !== transfer.size || bytes.length > MAX_FILE_BYTES) {
			failIncomingTransfer(transfer, "文件接收失败（数据校验失败）");
			return;
		}
	} else if (transfer.kind === "voice") {
		if (bytes.length !== transfer.size || bytes.length > MAX_VOICE_BYTES) {
			failIncomingTransfer(transfer, "语音接收失败（数据校验失败）");
			return;
		}
	} else if (transfer.kind === "emoji") {
		if (bytes.length !== transfer.size || bytes.length > EMOJI_MAX_BYTES) {
			failIncomingTransfer(transfer, "表情包接收失败（数据校验失败）");
			return;
		}
		if (!EMOJI_IMAGE_MIMES.includes(transfer.mime)) {
			failIncomingTransfer(transfer, "表情包接收失败（格式不支持）");
			return;
		}
	} else {
		if (bytes.length > MAX_PNG_BYTES) {
			failIncomingTransfer(transfer, "图片接收失败（数据过大）");
			return;
		}

		const size = getPngSize(bytes);
		if (!size || size.width !== transfer.width || size.height !== transfer.height) {
			failIncomingTransfer(transfer, "图片接收失败（数据校验失败）");
			return;
		}
	}

	clearTimeout(transfer.timeout);
	clearTimeout(transfer.cleanupTimer);
	transfer.timeout = null;
	transfer.cleanupTimer = null;

	if (transfer.failureCard) {
		transfer.failureCard.remove();
		transfer.failureCard = null;
	}

	incomingTransfers.delete(transfer.key);
	completedTransfers.add(transfer.key);
	setTimeout(() => {
		completedTransfers.delete(transfer.key);
	}, TRANSFER_RETENTION_MS);

	try {
		if (transfer.kind === "file") {
			renderFileCard(joined, transfer);
		} else if (transfer.kind === "voice") {
			renderVoiceCard(joined, transfer);
		} else if (transfer.kind === "emoji") {
			renderEmojiImage(joined, transfer.sender, transfer.mime, transfer.width, transfer.height, transfer.id);
		} else {
			renderDoodleImage(joined, transfer.sender, transfer.width, transfer.height, transfer.id);
		}
	} catch (error) {
		console.warn("[FairyPost] render failed", error);
	}
}

function failIncomingTransfer(transfer, message) {
	if (!transfer || transfer.expired) return;

	transfer.failed = true;
	transfer.failureMessage = message;

	clearTimeout(transfer.timeout);
	transfer.timeout = null;

	renderTransferFailure(transfer);

	if (!transfer.cleanupTimer) {
		transfer.cleanupTimer = setTimeout(() => {
			cleanupIncomingTransfer(transfer);
		}, TRANSFER_RETENTION_MS);
	}
}

function cleanupIncomingTransfer(transfer) {
	if (!transfer) return;
	clearTimeout(transfer.timeout);
	clearTimeout(transfer.cleanupTimer);
	transfer.timeout = null;
	transfer.cleanupTimer = null;
	transfer.expired = true;

	if (incomingTransfers.get(transfer.key) === transfer) {
		incomingTransfers.delete(transfer.key);
	}

	updateTransferFailure(transfer);
}

function renderTransferFailure(transfer) {
	if (!state.active || !window.ChatRoomData) return;
	if (transfer.failureCard?.isConnected) {
		updateTransferFailure(transfer);
		return;
	}

	const card = document.createElement("div");
	card.className = "ChatMessage ChatMessageAction";
	card.dataset.time = getChatTime();
	card.dataset.sender = String(transfer.senderMemberNumber);
	card.dataset.fairyPost = "failure";
	card.style.maxWidth = "100%";
	card.style.padding = "4px 0";
	card.style.setProperty("--label-color", transfer.sender?.LabelColor || "#888888");

	const row = document.createElement("div");
	row.className = "fairy-post-failure-row";

	const text = document.createElement("span");
	text.className = "fairy-post-failure-text";

	const button = document.createElement("button");
	button.type = "button";
	button.className = "fairy-post-failure-btn";
	button.textContent = "刷新";

	button.addEventListener("click", (event) => {
		event.preventDefault();
		event.stopPropagation();

		if (transfer.expired || transfer.requesting) return;

		if (!requestMissingChunks(transfer)) {
			button.textContent = "无法请求";
			setTimeout(() => updateTransferFailure(transfer), 2000);
			return;
		}

		transfer.requesting = true;
		button.disabled = true;
		button.textContent = "已请求";

		setTimeout(() => {
			transfer.requesting = false;
			updateTransferFailure(transfer);
		}, 3000);
	});

	row.append(text, button);
	card.append(row);
	transfer.failureCard = card;

	try {
		appendChatCard(card);
	} catch (error) {
		console.warn("[FairyPost] append failure card failed", error);
		transfer.failureCard = null;
		return;
	}

	updateTransferFailure(transfer);
}

function updateTransferFailure(transfer) {
	const card = transfer.failureCard;
	if (!card?.isConnected) {
		transfer.failureCard = null;
		return;
	}

	const text = card.querySelector(".fairy-post-failure-text");
	const button = card.querySelector(".fairy-post-failure-btn");
	const noun = transferNoun(transfer.kind);

	if (text) {
		if (transfer.expired) {
			text.textContent = `${noun}接收失败（已过期）`;
		} else {
			text.textContent = `${transfer.failureMessage || `${noun}接收失败`}：已收到 ${transfer.received}/${transfer.count} 片`;
		}
	}

	if (button) {
		if (transfer.expired) {
			button.disabled = true;
			button.textContent = "已过期";
		} else if (!transfer.requesting) {
			button.disabled = false;
			button.textContent = "刷新";
		}
	}
}

function requestMissingChunks(transfer) {
	if (!transfer || transfer.expired) return false;
	if (!window.ChatRoomData || typeof ServerSend !== "function") return false;

	const missing = [];
	for (let i = 0; i < transfer.count; i++) {
		if (!transfer.parts[i]) missing.push(i);
	}

	if (!missing.length) {
		for (let i = 0; i < transfer.count; i++) missing.push(i);
	}

	if (!missing.length) return false;

	try {
		ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: REQUEST_CONTENT,
			Target: transfer.senderMemberNumber,
			Dictionary: [{
				Tag: REQUEST_CONTENT,
				V: PROTO,
				MV: MOD_VERSION,
				ID: transfer.id,
				Total: transfer.total,
				N: transfer.count,
				Missing: missing,
			}],
		});
	} catch (error) {
		console.warn("[FairyPost] request missing chunks failed", error);
		return false;
	}

	return true;
}

async function handleChunkRequest(data, sender) {
	if (!sender || !window.ChatRoomData) return;

	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === REQUEST_CONTENT)
		: null;

	if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
	if (!Array.isArray(entry.Missing)) return;

	const outgoing = outgoingTransfers.get(entry.ID);
	if (!outgoing) return;

	const now = Date.now();
	if (outgoing.lastResendAt && now - outgoing.lastResendAt < 1500) return;
	outgoing.lastResendAt = now;

	const indices = [];
	for (const value of entry.Missing) {
		if (Number.isInteger(value) && value >= 0 && value < outgoing.count && !indices.includes(value)) {
			indices.push(value);
		}
	}

	if (!indices.length) {
		for (let i = 0; i < outgoing.count; i++) indices.push(i);
	}

	for (let n = 0; n < indices.length; n++) {
		const index = indices[n];
		ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: CONTENT,
			Target: data.Sender,
			Dictionary: [buildChunkPayload(outgoing, index)],
		});

		if (n + 1 < indices.length) {
			await sleep(CHUNK_SEND_INTERVAL_MS);
		}
	}
}
export function handleTransferPacket(data, sender) {
	if (!sender || !window.ChatRoomData) return;
	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === CONTENT)
		: null;
	const info = parseIncomingChunk(entry);
	if (info) {
		handleIncomingChunk(info, sender);
	} else if (isLegacySingleEntry(entry)) {
		handleLegacySingle(entry, sender);
	}
}

export function handleRequestPacket(data, sender) {
	if (!sender || !window.ChatRoomData) return;
	void handleChunkRequest(data, sender).catch((error) => {
		console.warn("[FairyPost] chunk request failed", error);
	});
}
