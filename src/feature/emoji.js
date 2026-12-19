import {
	EMOJI_GRID_ID,
	EMOJI_IMAGE_MIMES,
	EMOJI_LOCAL_BUTTON_ID,
	EMOJI_LOCAL_INPUT_ID,
	EMOJI_LOCAL_STATUS_ID,
	EMOJI_MAX_B64_CHARS,
	EMOJI_MAX_BYTES,
	EMOJI_PANEL_ID,
	EMOJI_STATUS_ID,
	EMOJI_TOO_LARGE_NOTICE,
	IMAGE_FILE_ACCEPT,
	MAX_IMAGE_PIXELS,
} from "../constants.js";
import { decodeImageSource, guessImageMime } from "../core/image.js";
import { arrayBufferToBase64, base64ToBytes, getNickname } from "../core/utils.js";
import { makeTransferId, sendSingleTransfer } from "../protocol.js";
import { rememberOutgoing } from "./transfer.js";

const EMOJI_REPO = "Feylua/FairyPost";
const EMOJI_BRANCH = "main";
const EMOJI_DIRECTORY = "emoji";
const EMOJI_IMAGE_RE = /\.(?:png|jpe?g|gif|webp|bmp|svg)$/i;
const EMOJI_FALLBACK_NAMES = ["Sleepy.png", "Welcome.png"];
const EMOJI_COMPRESS_MAX_DIMENSION = 2048;
const EMOJI_COMPRESS_QUALITIES = [0.9, 0.75, 0.6, 0.45, 0.3, 0.2, 0.1];

export function createEmojiFeature(app) {
	let panelRoot = null;
	let items = [];
	let catalogRevision = "";
	let catalogLoaded = false;
	let loading = false;
	let loadPromise = null;
	let emojiSending = false;

	function emojiCdnUrl(name, revision = EMOJI_BRANCH) {
		return `https://cdn.jsdelivr.net/gh/${EMOJI_REPO}@${revision}/${EMOJI_DIRECTORY}/${encodeURIComponent(name)}`;
	}

	function emojiRawUrl(name, revision = EMOJI_BRANCH) {
		return `https://raw.githubusercontent.com/${EMOJI_REPO}/${revision}/${EMOJI_DIRECTORY}/${encodeURIComponent(name)}`;
	}

	function emojiEntry(name, revision) {
		return {
			name,
			url: emojiCdnUrl(name, revision),
			fallbackUrl: emojiRawUrl(name, revision),
		};
	}

	async function fetchJsonWithTimeout(url, timeout = 8000) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), timeout);
		try {
			const response = await fetch(url, { cache: "no-store", signal: controller.signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return await response.json();
		} finally {
			clearTimeout(timer);
		}
	}

	async function fetchEmojiRevision() {

		const data = await fetchJsonWithTimeout(
			`https://api.github.com/repos/${EMOJI_REPO}/commits?sha=${EMOJI_BRANCH}&path=${encodeURIComponent(EMOJI_DIRECTORY)}&per_page=1`
		);
		const sha = Array.isArray(data) ? data[0]?.sha : "";
		if (typeof sha !== "string" || !/^[0-9a-f]{40}$/i.test(sha)) {
			throw new Error("GitHub 未返回有效的提交版本");
		}
		return sha;
	}

	async function fetchEmojiNamesFromGitHub() {
		const data = await fetchJsonWithTimeout(
			`https://api.github.com/repos/${EMOJI_REPO}/contents/${EMOJI_DIRECTORY}?ref=${EMOJI_BRANCH}`
		);
		if (!Array.isArray(data)) throw new Error("GitHub 返回格式不正确");
		return data
			.filter((entry) => entry?.type === "file" && EMOJI_IMAGE_RE.test(entry.name || ""))
			.map((entry) => entry.name);
	}

	async function fetchEmojiNamesFromJsDelivr() {
		const data = await fetchJsonWithTimeout(
			`https://data.jsdelivr.com/v1/package/gh/${EMOJI_REPO}@${EMOJI_BRANCH}/flat`
		);
		const prefix = `/${EMOJI_DIRECTORY}/`;
		if (!Array.isArray(data?.files)) throw new Error("jsDelivr 返回格式不正确");
		return data.files
			.map((entry) => entry?.name)
			.filter((name) => typeof name === "string"
				&& name.startsWith(prefix)
				&& !name.slice(prefix.length).includes("/")
				&& EMOJI_IMAGE_RE.test(name))
			.map((name) => name.slice(prefix.length));
	}

	async function loadEmojiItems() {
		if (catalogLoaded) return items;
		if (loadPromise) return loadPromise;
		loading = true;
		setEmojiStatus("加载中...");
		loadPromise = (async () => {
			const revisionPromise = fetchEmojiRevision().catch((error) => {
				console.warn("[FairyPost] emoji revision failed", error);
				return EMOJI_BRANCH;
			});
			let names = [];
			try {
				names = await fetchEmojiNamesFromGitHub();
			} catch (error) {
				console.warn("[FairyPost] emoji GitHub list failed", error);
			}
			if (!names.length) {
				try {
					names = await fetchEmojiNamesFromJsDelivr();
				} catch (error) {
					console.warn("[FairyPost] emoji jsDelivr list failed", error);
				}
			}
			if (!names.length) names = EMOJI_FALLBACK_NAMES.slice();
			names = [...new Set(names)].sort((a, b) => a.localeCompare(b));
			const revision = await revisionPromise;
			catalogRevision = revision;
			items = names.map((name) => emojiEntry(name, revision));
			catalogLoaded = true;
			return items;
		})().finally(() => {
			loading = false;
			loadPromise = null;
			if (panelRoot && !panelRoot.hidden) renderEmojiGrid();
		});
		return loadPromise;
	}

	function setEmojiStatus(text) {
		if (!panelRoot) return;
		const status = panelRoot.querySelector(`#${EMOJI_STATUS_ID}`);
		if (!status) return;
		status.textContent = text || "";
		status.hidden = !text;
	}

	function setEmojiLocalStatus(text) {
		if (!panelRoot) return;
		const status = panelRoot.querySelector(`#${EMOJI_LOCAL_STATUS_ID}`);
		if (!status) return;
		status.textContent = text || "";
		status.hidden = !text;
	}

	function setEmojiTooLargeStatus() {
		if (panelRoot && !panelRoot.hidden) {
			setEmojiLocalStatus(EMOJI_TOO_LARGE_NOTICE);
		}
	}

	function renderEmojiGrid() {
		const panel = panelRoot;
		if (!panel) return;
		const grid = panel.querySelector(`#${EMOJI_GRID_ID}`);
		if (!grid) return;
		if (loading) {
			grid.replaceChildren();
			setEmojiStatus("加载中...");
			return;
		}
		if (!items.length) {
			grid.replaceChildren();
			setEmojiStatus("暂无表情包");
			return;
		}
		setEmojiStatus("");
		grid.replaceChildren();
		items.forEach((entry, index) => {
			const button = document.createElement("button");
			button.type = "button";
			button.className = "fairy-post-emoji-cell";
			button.dataset.emojiIndex = String(index);
			button.title = entry.name;
			button.setAttribute("aria-label", entry.name);
			const image = document.createElement("img");
			image.alt = entry.name;
			image.loading = "lazy";
			image.decoding = "async";
			image.src = entry.url;
			image.addEventListener("error", () => {
				if (!button.dataset.fallback && entry.fallbackUrl) {
					button.dataset.fallback = "1";
					image.src = entry.fallbackUrl;
				} else {
					button.classList.add("is-error");
					image.remove();
					button.textContent = entry.name;
				}
			});
			button.appendChild(image);
			grid.appendChild(button);
		});
	}

	function ensureEmojiPanel() {
		if (panelRoot) return panelRoot;
		app.ui.injectStyle();
		const panel = document.createElement("div");
		panel.id = EMOJI_PANEL_ID;
		panel.className = "fairy-post-emoji-panel";
		panel.hidden = true;
		panel.innerHTML = `
	<div class="fairy-post-emoji-header">
	<span>表情包</span>
	<span class="fairy-post-emoji-status" id="${EMOJI_STATUS_ID}" hidden></span>
	<button type="button" data-emoji-close title="关闭">×</button>
	</div>
	<div class="fairy-post-emoji-grid" id="${EMOJI_GRID_ID}"></div>
	<div class="fairy-post-emoji-footer">
	<button type="button" id="${EMOJI_LOCAL_BUTTON_ID}" data-emoji-local title="发送本地文件为表情包">发送本地文件</button>
	<span class="fairy-post-emoji-hint">大于120KB的图片会自动压缩</span>
	<span class="fairy-post-emoji-local-status" id="${EMOJI_LOCAL_STATUS_ID}" hidden></span>
	</div>
	<input id="${EMOJI_LOCAL_INPUT_ID}" type="file" accept="${IMAGE_FILE_ACCEPT}" tabindex="-1" hidden>`;
		panel.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			if (!target) return;
			if (target.closest("[data-emoji-close]")) {
				closeEmojiPanel();
				return;
			}
			if (target.closest("[data-emoji-local]")) {
				panel.querySelector(`#${EMOJI_LOCAL_INPUT_ID}`)?.click();
				return;
			}
			const cell = target.closest("[data-emoji-index]");
			if (!cell) return;
			const index = Number(cell.dataset.emojiIndex);
			if (Number.isInteger(index)) void sendEmoji(index);
		});
		const localInput = panel.querySelector(`#${EMOJI_LOCAL_INPUT_ID}`);
		localInput?.addEventListener("change", () => {
			const file = localInput.files?.[0] || null;
			localInput.value = "";
			if (file) void sendLocalEmojiFile(file);
		});
		document.body.appendChild(panel);
		panelRoot = panel;
		return panel;
	}

	function getEmojiAnchor() {
			return app.ui.getPanelAnchor("emoji");
		}

		function positionEmojiPanel() {
		const panel = panelRoot;
		if (!panel || panel.hidden) return;
		const anchor = getEmojiAnchor();
		if (!anchor) return;
		const rect = anchor.getBoundingClientRect();
		const panelWidth = panel.offsetWidth || 544;
		panel.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8))}px`;
		panel.style.top = "auto";
		panel.style.bottom = `${Math.max(8, window.innerHeight - rect.top + 8)}px`;
		panel.style.maxHeight = `${Math.max(180, rect.top - 16)}px`;
	}

	function openEmojiPanel() {
		app.panels.closeAll("emoji");
		const panel = ensureEmojiPanel();
		panel.hidden = false;
		setEmojiLocalStatus("");
		if (!catalogLoaded) void loadEmojiItems();
		renderEmojiGrid();
		positionEmojiPanel();
		requestAnimationFrame(() => {
			if (!panel.hidden) {
				positionEmojiPanel();
			}
		});
		app.ui.updateV2ToolbarState();
	}

	function closeEmojiPanel() {
		if (panelRoot) panelRoot.hidden = true;
		app.ui.getLauncher("emoji")?.setAttribute("aria-expanded", "false");
		app.ui.updateV2ToolbarState();
	}

	function toggleEmojiPanel() {
		if (panelRoot && !panelRoot.hidden) closeEmojiPanel();
		else openEmojiPanel();
	}

	function cleanupEmojiPanel() {
		closeEmojiPanel();
		panelRoot?.remove();
		panelRoot = null;
		items = [];
		catalogRevision = "";
		catalogLoaded = false;
		loading = false;
		loadPromise = null;
		emojiSending = false;
	}

	function normalizeEmojiMime(value) {
		const mime = String(value || "").split(";")[0].trim().toLowerCase();
		return mime === "image/jpg" ? "image/jpeg" : mime;
	}

	function resolveEmojiMime(blob, name) {
		const declared = normalizeEmojiMime(blob?.type);
		if (EMOJI_IMAGE_MIMES.includes(declared)) return declared;
		const guessed = normalizeEmojiMime(guessImageMime(name));
		return EMOJI_IMAGE_MIMES.includes(guessed) ? guessed : "";
	}

	function getEmojiImageSize(source) {
		return {
			width: Number(source?.width || source?.naturalWidth) || 0,
			height: Number(source?.height || source?.naturalHeight) || 0,
		};
	}

	function isValidEmojiDimensions(width, height) {
		return Number.isInteger(width) && Number.isInteger(height)
			&& width > 0 && height > 0
			&& width * height <= MAX_IMAGE_PIXELS;
	}

	async function fetchEmojiSource(entry) {
		const urls = [entry.url, entry.fallbackUrl].filter(Boolean);
		for (const url of urls) {
			try {
				const response = await fetch(url, { cache: "no-store" });
				if (!response.ok) continue;
				const blob = await response.blob();
				const decoded = await decodeImageSource(blob);
				return { ...decoded, blob };
			} catch {

			}
		}
		throw new Error("表情包图片加载失败");
	}

	function emojiDataUrlPayload(dataUrl, width, height) {
		const match = /^data:([^;,]+);base64,(.*)$/s.exec(String(dataUrl || ""));
		if (!match) return null;
		const mime = normalizeEmojiMime(match[1]);
		if (!EMOJI_IMAGE_MIMES.includes(mime)) return null;
		const base64 = match[2];
		if (!base64) return null;
		let bytes;
		try {
			bytes = base64ToBytes(base64);
		} catch {
			return null;
		}
		return { base64, mime, width, height, size: bytes.length };
	}

	function createEmojiCompressedPayload(source) {
		const sourceWidth = Number(source?.width || source?.naturalWidth) || 0;
		const sourceHeight = Number(source?.height || source?.naturalHeight) || 0;
		if (!sourceWidth || !sourceHeight) return null;

		const initialScale = Math.min(
			1,
			EMOJI_COMPRESS_MAX_DIMENSION / sourceWidth,
			EMOJI_COMPRESS_MAX_DIMENSION / sourceHeight,
		);
		let width = Math.max(1, Math.round(sourceWidth * initialScale));
		let height = Math.max(1, Math.round(sourceHeight * initialScale));

		for (let round = 0; round < 10; round++) {
			const canvas = document.createElement("canvas");
			canvas.width = width;
			canvas.height = height;
			const ctx = canvas.getContext("2d");
			if (!ctx) return null;
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			ctx.drawImage(source, 0, 0, width, height);

			let webpSupported = true;
			for (const quality of EMOJI_COMPRESS_QUALITIES) {
				let candidate = null;
				try {
					candidate = emojiDataUrlPayload(canvas.toDataURL("image/webp", quality), width, height);
				} catch {

				}
				if (!candidate) continue;
				if (candidate.mime !== "image/webp") {
					webpSupported = false;
					if (candidate.size <= EMOJI_MAX_BYTES) return candidate;
					break;
				}
				if (candidate.size <= EMOJI_MAX_BYTES) return candidate;
			}

			if (webpSupported) {
				try {
					const candidate = emojiDataUrlPayload(canvas.toDataURL("image/png"), width, height);
					if (candidate && candidate.size <= EMOJI_MAX_BYTES) return candidate;
				} catch {

				}
			}

			if (width === 1 && height === 1) break;
			width = Math.max(1, Math.floor(width * 0.75));
			height = Math.max(1, Math.floor(height * 0.75));
		}

		return null;
	}

	async function sendEmojiRecord(base64, mime, width, height, size) {
		if (!base64 || !mime || !EMOJI_IMAGE_MIMES.includes(mime)
			|| !isValidEmojiDimensions(width, height)
			|| !Number.isInteger(size) || size < 1 || size > EMOJI_MAX_BYTES
			|| base64.length > EMOJI_MAX_B64_CHARS) {
			throw new Error("表情包数据无效");
		}
		const record = {
			id: makeTransferId(),
			kind: "emoji",
			chunks: [base64],
			total: base64.length,
			count: 1,
			mime,
			width,
			height,
			size,
			createdAt: Date.now(),
			lastResendAt: 0,
		};
		rememberOutgoing(record);
		const nickname = getNickname(Player);
		await sendSingleTransfer(record, `${nickname}发送了一个表情包`);
	}

	async function sendEmoji(index) {
		if (app.busy.isSending() || emojiSending) return;
		const entry = items[index];
		if (!entry) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			app.ui.toast("当前不在聊天室");
			return;
		}

		app.busy.setSending(true);
		emojiSending = true;
		setEmojiStatus("发送中...");
		let loaded = null;
		try {
			loaded = await fetchEmojiSource(entry);
			const size = getEmojiImageSize(loaded.source);
			const mime = resolveEmojiMime(loaded.blob, entry.name);
			let sentRaw = false;
			if (mime && isValidEmojiDimensions(size.width, size.height)
				&& loaded.blob.size <= EMOJI_MAX_BYTES) {
				const buffer = await loaded.blob.arrayBuffer();
				if (buffer.byteLength <= EMOJI_MAX_BYTES) {
					const base64 = arrayBufferToBase64(buffer);
					await sendEmojiRecord(base64, mime, size.width, size.height, buffer.byteLength);
					sentRaw = true;
				}
			}
			if (!sentRaw) {
				const output = createEmojiCompressedPayload(loaded.source);
				if (!output) {
					setEmojiTooLargeStatus();
					setEmojiStatus("发送失败");
					return;
				}
				await sendEmojiRecord(output.base64, output.mime, output.width, output.height, output.size);
			}
			setEmojiStatus("已发送");
			closeEmojiPanel();
			setTimeout(() => {
				if (panelRoot && !panelRoot.hidden) setEmojiStatus("");
			}, 1200);
		} catch (error) {
			console.error("[FairyPost] emoji send failed", error);
			app.ui.toast("表情包发送失败");
			setEmojiStatus("发送失败");
		} finally {
			loaded?.cleanup?.();
			app.busy.setSending(false);
			emojiSending = false;
			app.ui.refreshSendingState();
		}
	}

	async function sendLocalEmojiFile(file) {
		if (!file) return;
		setEmojiLocalStatus("");
		if (app.busy.isSending() || emojiSending) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			app.ui.toast("当前不在聊天室");
			return;
		}
		const mime = resolveEmojiMime(file, file.name);
		if (!mime) {
			setEmojiLocalStatus("不支持的图片格式");
			return;
		}

		app.busy.setSending(true);
		emojiSending = true;
		setEmojiStatus("发送中...");
		let loaded = null;
		try {
			loaded = await decodeImageSource(file);
			const size = getEmojiImageSize(loaded.source);
			if (!isValidEmojiDimensions(size.width, size.height)) {
				setEmojiTooLargeStatus();
				setEmojiStatus("发送失败");
				return;
			}
			if (file.size > EMOJI_MAX_BYTES) {
				const output = createEmojiCompressedPayload(loaded.source);
				if (!output) {
					setEmojiTooLargeStatus();
					setEmojiStatus("发送失败");
					return;
				}
				await sendEmojiRecord(output.base64, output.mime, output.width, output.height, output.size);
			} else {
				const buffer = await file.arrayBuffer();
				if (buffer.byteLength < 1 || buffer.byteLength > EMOJI_MAX_BYTES) {
					setEmojiTooLargeStatus();
					setEmojiStatus("发送失败");
					return;
				}
				const base64 = arrayBufferToBase64(buffer);
				await sendEmojiRecord(base64, mime, size.width, size.height, buffer.byteLength);
			}
			setEmojiStatus("已发送");
			closeEmojiPanel();
		} catch (error) {
			console.error("[FairyPost] local emoji send failed", error);
			app.ui.toast("表情包发送失败");
			setEmojiStatus("发送失败");
		} finally {
			loaded?.cleanup?.();
			app.busy.setSending(false);
			emojiSending = false;
			app.ui.refreshSendingState();
		}
	}

	return {
		panel: {
			isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
			close: closeEmojiPanel,
			position: positionEmojiPanel,
			isTarget: (target) => Boolean(
				panelRoot?.contains(target) || app.ui.getLauncher("emoji")?.contains(target)
			),
		},
		open: openEmojiPanel,
		close: closeEmojiPanel,
		toggle: toggleEmojiPanel,
		isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
		cleanup: cleanupEmojiPanel,
	};
}
