import {
	PROTO,
	CONTENT,
	MOD_VERSION,
	ACTION_PLACEHOLDER,
	MAX_BOARD_W,
	MAX_BOARD_H,
	MIN_BOARD_W,
	MIN_BOARD_H,
	MAX_B64_CHARS,
	MAX_FILE_BYTES,
	MAX_FILE_B64_CHARS,
	MAX_VOICE_BYTES,
	MAX_VOICE_B64_CHARS,
	EMOJI_IMAGE_MIMES,
	EMOJI_MAX_BYTES,
	EMOJI_MAX_B64_CHARS,
	MAX_IMAGE_PIXELS,
	CHUNK_B64_CHARS,
	MAX_DECLARED_CHUNKS,
	SINGLE_B64_LIMIT,
	CHUNK_SEND_INTERVAL_MS,
	BASE64_RE,
} from "./constants.js";
import { sleep } from "./core/utils.js";

export function makeTransferId() {
	return (
		(typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
			? crypto.randomUUID()
			: `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`
	).replace(/-/g, "").slice(0, 24);
}

export function splitBase64(base64) {
	const chunks = [];
	if (base64.length < SINGLE_B64_LIMIT) {
		chunks.push(base64);
	} else {
		for (let i = 0; i < base64.length; i += CHUNK_B64_CHARS) {
			chunks.push(base64.slice(i, i + CHUNK_B64_CHARS));
		}
	}
	return chunks;
}

export function buildChunkPayload(record, index) {
	const payload = {
		Tag: CONTENT,
		V: PROTO,
		MV: MOD_VERSION,
		ID: record.id,
		I: index,
		N: record.count,
		Total: record.total,
		Mark: `${index + 1}/${record.count}`,
		D: record.chunks[index],
	};

	if (record.kind === "file") {
		payload.Kind = "file";
		payload.M = record.mime;
		payload.Name = record.name;
		payload.Size = record.size;
	} else if (record.kind === "voice") {
		payload.Kind = "voice";
		payload.M = record.mime;
		payload.Size = record.size;
		payload.Dur = record.duration;
	} else if (record.kind === "emoji") {
		payload.Kind = "emoji";
		payload.W = record.width;
		payload.H = record.height;
		payload.M = record.mime;
		payload.Size = record.size;
	} else {
		payload.Kind = "doodle";
		payload.W = record.width;
		payload.H = record.height;
		payload.M = "image/png";
	}

	return payload;
}

export async function sendChunkedTransfer(record, actionText) {
	ServerSend("ChatRoomChat", {
		Type: "Action",
		Content: ACTION_PLACEHOLDER,
		Dictionary: [{ Tag: ACTION_PLACEHOLDER, Text: actionText }],
	});

	for (let i = 0; i < record.chunks.length; i++) {
		ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: CONTENT,
			Dictionary: [buildChunkPayload(record, i)],
		});

		if (i + 1 < record.chunks.length) {
			await sleep(CHUNK_SEND_INTERVAL_MS);
		}
	}
}

export function sendSingleTransfer(record, actionText) {
	if (!record || record.count !== 1 || !Array.isArray(record.chunks) || record.chunks.length !== 1) {
		throw new Error("Invalid single-packet transfer");
	}

	ServerSend("ChatRoomChat", {
		Type: "Action",
		Content: ACTION_PLACEHOLDER,
		Dictionary: [{ Tag: ACTION_PLACEHOLDER, Text: actionText }],
	});

	ServerSend("ChatRoomChat", {
		Type: "Hidden",
		Content: CONTENT,
		Dictionary: [buildChunkPayload(record, 0)],
	});
}

export function isTransferId(value) {
	return typeof value === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(value);
}

export function expectedChunkLength(total, index, count) {
	if (count === 1) return total;
	if (index < count - 1) return CHUNK_B64_CHARS;
	return total - CHUNK_B64_CHARS * (count - 1);
}

export function isValidBoardSize(width, height) {
	return Number.isInteger(width) && Number.isInteger(height)
		&& width >= MIN_BOARD_W && width <= MAX_BOARD_W
		&& height >= MIN_BOARD_H && height <= MAX_BOARD_H;
}

function isValidEmojiSize(width, height) {
	return Number.isInteger(width) && Number.isInteger(height)
		&& width > 0 && height > 0
		&& width * height <= MAX_IMAGE_PIXELS;
}

export function parseIncomingChunk(entry) {
	if (!entry) return null;

	const kind = entry.Kind == null ? "doodle" : entry.Kind;
	if (kind !== "doodle" && kind !== "file" && kind !== "voice" && kind !== "emoji") return null;
	if (entry.V !== PROTO || !isTransferId(entry.ID)) return null;

	const index = entry.I;
	const count = entry.N;
	const total = entry.Total;
	const maxTotal = kind === "doodle" ? MAX_B64_CHARS
		: kind === "voice" ? MAX_VOICE_B64_CHARS
			: kind === "emoji" ? EMOJI_MAX_B64_CHARS
				: MAX_FILE_B64_CHARS;
	if (!Number.isSafeInteger(index) || index < 0) return null;
	// N is sender-controlled; allow a fixed ceiling for future protocol expansion,
	// but reject excessive declarations before the receiver allocates a parts array.
	if (!Number.isSafeInteger(count) || count < 1 || count > MAX_DECLARED_CHUNKS) return null;
	if (index >= count) return null;
	if (!Number.isSafeInteger(total) || total < 1 || total > maxTotal) return null;
	if (entry.Mark !== `${index + 1}/${count}`) return null;
	if (typeof entry.D !== "string") return null;
	if (entry.D.length % 4 !== 0 || !BASE64_RE.test(entry.D)) return null;

	let width = 0;
	let height = 0;
	let mime = "";
	let name = "";
	let size = 0;
	let duration = 0;

	if (kind === "file") {
		if (typeof entry.M !== "string" || entry.M.length < 1 || entry.M.length > 120) return null;
		if (typeof entry.Name !== "string") return null;
		if (entry.Name.length < 1 || entry.Name.length > 255) return null;
		if (!Number.isInteger(entry.Size) || entry.Size < 1 || entry.Size > MAX_FILE_BYTES) return null;
		mime = entry.M;
		name = entry.Name;
		size = entry.Size;
	} else if (kind === "voice") {
		if (typeof entry.M !== "string" || !entry.M.startsWith("audio/") || entry.M.length > 120) return null;
		if (!Number.isInteger(entry.Size) || entry.Size < 1 || entry.Size > MAX_VOICE_BYTES) return null;
		if (typeof entry.Dur !== "number" || !Number.isFinite(entry.Dur) || entry.Dur < 0.01 || entry.Dur > 3600) return null;
		mime = entry.M;
		size = entry.Size;
		duration = entry.Dur;
	} else if (kind === "emoji") {
		if (typeof entry.M !== "string" || !EMOJI_IMAGE_MIMES.includes(entry.M)) return null;
		if (!isValidEmojiSize(entry.W, entry.H)) return null;
		if (!Number.isInteger(entry.Size) || entry.Size < 1 || entry.Size > EMOJI_MAX_BYTES) return null;
		width = entry.W;
		height = entry.H;
		mime = entry.M;
		size = entry.Size;
	} else {
		if (!isValidBoardSize(entry.W, entry.H)) return null;
		if (entry.M !== "image/png") return null;
		width = entry.W;
		height = entry.H;
		mime = "image/png";
	}

	const expected = expectedChunkLength(total, index, count);
	if (expected <= 0 || entry.D.length !== expected) return null;

	return {
		id: entry.ID,
		kind,
		index,
		count,
		total,
		width,
		height,
		mime,
		name,
		size,
		duration,
		chunk: entry.D,
	};
}

export function isLegacySingleEntry(entry) {
	return !!entry
		&& entry.V === PROTO
		&& isValidBoardSize(entry.W, entry.H)
		&& entry.M === "image/png"
		&& typeof entry.D === "string"
		&& entry.ID == null
		&& entry.I == null
		&& entry.N == null
		&& entry.Total == null
		&& entry.Mark == null;
}
