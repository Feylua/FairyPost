import {
	FILE_CLEAR_ID,
	FILE_INPUT_ID,
	FILE_META_ID,
	FILE_NAME_ID,
	FILE_PANEL_ID,
	FILE_SELECT_ID,
	FILE_SEND_ID,
	FILE_SIZE_FILL_ID,
	FILE_SIZE_METER_ID,
	FILE_SIZE_TEXT_ID,
	FILE_STATUS_ID,
	MAX_FILE_BYTES,
	MAX_FILE_B64_CHARS,
	MAX_CHUNKS,
} from "../constants.js";
import {
	formatFileSize,
	formatKb,
	getFileExtension,
	getNickname,
	arrayBufferToBase64,
	uiPx,
} from "../core/utils.js";
import { makeTransferId, splitBase64, sendChunkedTransfer } from "../protocol.js";
import { rememberOutgoing } from "./transfer.js";

export function createFileFeature(ctx) {
	let panelRoot = null;
	let fileInput = null;
	let fileSelection = null;
	let fileLoading = false;

	function createFilePanel() {
		if (panelRoot) return;
		ctx.ui.injectStyle();

		const panel = document.createElement("div");
		panel.id = FILE_PANEL_ID;
		panel.hidden = true;
		panel.innerHTML = `
	<div class="fairy-post-file-header">
	<span>文件传输</span>
	<button type="button" class="fairy-post-file-close" data-file-action="close" title="关闭文件传输">×</button>
	</div>
	<div class="fairy-post-file-preview">
	<div id="${FILE_NAME_ID}" class="fairy-post-file-name">未选择文件</div>
	<div id="${FILE_META_ID}" class="fairy-post-file-meta">文件名 · 扩展名 · 大小</div>
	</div>
	<div class="fairy-post-file-actions">
	<button type="button" id="${FILE_SELECT_ID}" data-file-action="select">选择本地文件</button>
	<div id="${FILE_SIZE_METER_ID}" class="fairy-post-file-size-meter" title="当前选中文件大小" role="progressbar" aria-valuemin="0" aria-valuemax="${MAX_FILE_BYTES}" aria-valuenow="0">
		<div class="fairy-post-file-size-track"><div id="${FILE_SIZE_FILL_ID}" class="fairy-post-file-size-fill"></div></div>
		<div id="${FILE_SIZE_TEXT_ID}" class="fairy-post-file-size-text">0.0KB/${(MAX_FILE_BYTES / 1024).toFixed(1)}KB</div>
	</div>
	<button type="button" id="${FILE_SEND_ID}" data-file-action="send" disabled>发送</button>
	<button type="button" id="${FILE_CLEAR_ID}" data-file-action="clear">清除</button>
	</div>
	<div id="${FILE_STATUS_ID}" class="fairy-post-file-status" hidden></div>
	<input id="${FILE_INPUT_ID}" type="file" tabindex="-1">`;

		document.body.appendChild(panel);
		panelRoot = panel;
		fileInput = panel.querySelector(`#${FILE_INPUT_ID}`);

		fileInput?.addEventListener("change", () => {
			const file = fileInput?.files?.[0];
			if (fileInput) fileInput.value = "";
			if (file) selectFile(file);
		});

		panel.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-file-action]");
			if (!button) return;

			const action = button.dataset.fileAction;
			if (action === "close") {
				closeFilePanel();
			} else if (action === "select") {
				openFilePicker();
			} else if (action === "send") {
				void sendFile();
			} else if (action === "clear") {
				clearFileSelection();
			}
		});

		updateFilePanelState();
	}

	function updateFilePanelState() {
		if (!panelRoot) return;

		const name = panelRoot.querySelector(`#${FILE_NAME_ID}`);
		const meta = panelRoot.querySelector(`#${FILE_META_ID}`);
		const send = panelRoot.querySelector(`#${FILE_SEND_ID}`);
		const clear = panelRoot.querySelector(`#${FILE_CLEAR_ID}`);
		const select = panelRoot.querySelector(`#${FILE_SELECT_ID}`);
		const sizeMeter = panelRoot.querySelector(`#${FILE_SIZE_METER_ID}`);
		const sizeFill = panelRoot.querySelector(`#${FILE_SIZE_FILL_ID}`);
		const sizeText = panelRoot.querySelector(`#${FILE_SIZE_TEXT_ID}`);

		const selection = fileSelection;
		const busy = ctx.busy.isSending() || fileLoading;

		if (name) name.textContent = selection?.name || "未选择文件";
		if (meta) {
			meta.textContent = selection
				? `扩展名 ${selection.extension} · ${formatFileSize(selection.size)}`
				: "文件名 · 扩展名 · 大小";
		}
		const fileSize = selection ? Math.max(0, Number(selection.size) || 0) : 0;
		const ratio = MAX_FILE_BYTES > 0 ? fileSize / MAX_FILE_BYTES : 0;
		const width = Math.max(0, Math.min(1, ratio)) * 100;
		let color = "#43a047";
		if (ratio >= 2 / 3) {
			color = "#e53935";
		} else if (ratio >= 1 / 3) {
			color = "#fdd835";
		}
		if (sizeFill) {
			sizeFill.style.width = `${width.toFixed(1)}%`;
			sizeFill.style.background = color;
		}
		if (sizeText) {
			sizeText.textContent = `${formatKb(fileSize)}/${formatKb(MAX_FILE_BYTES)}`;
		}
		if (sizeMeter) {
			sizeMeter.setAttribute("aria-valuenow", String(fileSize));
			sizeMeter.setAttribute("aria-valuetext", sizeText?.textContent || "");
		}
		if (send) {
			send.disabled = !selection || busy;
			send.textContent = busy ? "发送中..." : "发送";
		}
		if (clear) clear.disabled = busy;
		if (select) select.disabled = busy;
	}

	function setFileStatus(text) {
		if (!panelRoot) return;
		const status = panelRoot.querySelector(`#${FILE_STATUS_ID}`);
		if (!status) return;
		status.textContent = String(text || "");
		status.hidden = !text;
		if (panelRoot && !panelRoot.hidden) positionFilePanel();
	}

	function selectFile(file) {
		if (!file) return;

		if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
			clearFileSelection();
			setFileStatus("文件大小必须在 1 字节到 1MB 之间");
			return;
		}

		const name = file.name || "未命名文件";
		if (name.length > 255) {
			clearFileSelection();
			setFileStatus("文件名太长，最多 255 个字符");
			return;
		}

		fileSelection = {
			file,
			name,
			mime: (file.type || "application/octet-stream").slice(0, 120),
			size: file.size,
			extension: getFileExtension(name),
		};
		setFileStatus("");
		updateFilePanelState();
	}

	function clearFileSelection() {
		fileSelection = null;
		if (fileInput) fileInput.value = "";
		setFileStatus("");
		updateFilePanelState();
	}

	function openFilePicker() {
		if (ctx.busy.isSending() || fileLoading || !fileInput) return;
		fileInput.value = "";
		fileInput.click();
	}

	function positionFilePanel() {
		const anchor = ctx.ui.getPanelAnchor("file");
		if (!panelRoot || panelRoot.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = panelRoot.offsetWidth || uiPx(460);
		const height = panelRoot.offsetHeight || uiPx(180);
		const edge = uiPx(8);

		let left = rect.left;
		left = Math.max(edge, Math.min(left, window.innerWidth - width - edge));

		let bottom = window.innerHeight - rect.top + edge;
		const maxBottom = window.innerHeight - height - edge;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(edge, bottom);

		panelRoot.style.left = `${Math.round(left)}px`;
		panelRoot.style.top = "auto";
		panelRoot.style.bottom = `${Math.round(bottom)}px`;
	}

	function openFilePanel() {
		ctx.panels.closeAll("file");
		if (!panelRoot) createFilePanel();
		if (!panelRoot) return;

		ctx.ui.closeMenus();
		panelRoot.hidden = false;
		panelRoot.style.visibility = "hidden";
		ctx.ui.getLauncher("file")?.setAttribute("aria-expanded", "true");
		updateFilePanelState();

		requestAnimationFrame(() => {
			if (!panelRoot || panelRoot.hidden) return;
			positionFilePanel();
			panelRoot.style.visibility = "";
		});
	}

	function closeFilePanel() {
		if (!panelRoot) return;
		panelRoot.hidden = true;
		panelRoot.style.visibility = "";
		ctx.ui.getLauncher("file")?.setAttribute("aria-expanded", "false");
	}

	function toggleFilePanel() {
		if (panelRoot && !panelRoot.hidden) {
			closeFilePanel();
		} else {
			openFilePanel();
		}
	}


	async function sendFile() {
		const selection = fileSelection;
		if (!selection || ctx.busy.isSending() || fileLoading) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			setFileStatus("当前不在聊天室");
			return;
		}
		if (!selection.file || selection.size > MAX_FILE_BYTES || selection.size <= 0) {
			setFileStatus("文件大小必须在 1 字节到 1MB 之间");
			return;
		}

		ctx.busy.setSending(true);
		fileLoading = true;
		updateFilePanelState();
		setFileStatus("正在读取文件...");

		try {
			const buffer = await selection.file.arrayBuffer();
			if (!buffer || buffer.byteLength <= 0 || buffer.byteLength > MAX_FILE_BYTES) {
				setFileStatus("文件大小无效");
				return;
			}

			const base64 = arrayBufferToBase64(buffer);
			if (base64.length > MAX_FILE_B64_CHARS) {
				setFileStatus("文件太大，无法发送");
				return;
			}

			const chunks = splitBase64(base64);
			if (chunks.length > MAX_CHUNKS) {
				setFileStatus("文件太大，无法发送");
				return;
			}

			const record = {
				id: makeTransferId(),
				kind: "file",
				chunks,
				total: base64.length,
				count: chunks.length,
				mime: selection.mime,
				name: selection.name,
				size: buffer.byteLength,
				createdAt: Date.now(),
				lastResendAt: 0,
			};
			rememberOutgoing(record);

			const nickname = getNickname(Player);
			setFileStatus("正在发送...");
			await sendChunkedTransfer(record, `${nickname}分享了一个文件`);

			fileLoading = false;
			ctx.busy.setSending(false);
			closeFilePanel();
			clearFileSelection();
		} catch (error) {
			console.error("[FairyPost] file send failed", error);
			setFileStatus("文件发送失败");
		} finally {
			ctx.busy.setSending(false);
			fileLoading = false;
			updateFilePanelState();
		}
	}

	return {
		panel: {
			isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
			close: closeFilePanel,
			position: positionFilePanel,
			isTarget: (target) => Boolean(
				panelRoot?.contains(target) || ctx.ui.getLauncher("file")?.contains(target)
			),
		},
		open: openFilePanel,
		close: closeFilePanel,
		toggle: toggleFilePanel,
		isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
		hasSelection: () => Boolean(fileSelection),
		getSelectedSize: () => fileSelection?.size ?? 0,
		updatePanel: updateFilePanelState,
		cleanup() {
			closeFilePanel();
			clearFileSelection();
			panelRoot?.remove();
			panelRoot = null;
			fileInput = null;
			fileLoading = false;
		},
	};
}
