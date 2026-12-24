import {
	MOD_VERSION,
	PROTO,
	ACTION_PLACEHOLDER,
	SCRATCH_CARD_CONTENT,
	SCRATCH_CARD_REQUEST_CONTENT,
	SCRATCH_CARD_RESULT_CONTENT,
	SCRATCH_CARD_REJECT_CONTENT,
	SCRATCH_CARD_PANEL_ID,
	SCRATCH_CARD_ROWS_ID,
	SCRATCH_CARD_MODE_ID,
	SCRATCH_CARD_SEND_ID,
	SCRATCH_CARD_STATUS_ID,
	MAX_SCRATCH_CARD_ROWS,
	MAX_SCRATCH_CARD_TEXT_LENGTH,
	MAX_SCRATCH_CARD_COUNT,
} from "../constants.js";
import { getNickname, getChatTime, appendChatCard } from "../core/utils.js";
import { makeTransferId, isTransferId } from "../protocol.js";

export function createScratchCardFeature(ctx) {
	let panel = null;
	const outgoingScratchCards = new Map();
	const incomingScratchCards = new Map();

	function createScratchCardRow() {
		const rows = panel?.querySelector(`#${SCRATCH_CARD_ROWS_ID}`);
		if (!rows || rows.children.length >= MAX_SCRATCH_CARD_ROWS) return null;

		const row = document.createElement("div");
		row.className = "fairy-post-scratchcard-row";
		row.innerHTML = `
	<span class="fairy-post-scratchcard-label">刮刮卡内容</span>
	<input type="text" class="fairy-post-scratchcard-text" maxlength="${MAX_SCRATCH_CARD_TEXT_LENGTH}" placeholder="文字内容" aria-label="文字内容" autocomplete="off">
	<span class="fairy-post-scratchcard-label">数量</span>
	<input type="number" class="fairy-post-scratchcard-count" min="1" max="${MAX_SCRATCH_CARD_COUNT}" step="1" inputmode="numeric" value="1" placeholder="同签数量" aria-label="同签数量">
	<button type="button" class="fairy-post-scratchcard-remove" data-scratchcard-action="remove" title="删除签种类" aria-label="删除签种类">×</button>`;
		rows.appendChild(row);
		updateScratchCardPanel();
		return row;
	}

	function createScratchCardPanel() {
		if (panel) return;
		ctx.ui.injectStyle();

		const panelElement = document.createElement("div");
		panelElement.id = SCRATCH_CARD_PANEL_ID;
		panelElement.hidden = true;
		panelElement.innerHTML = `
	<div class="fairy-post-scratchcard-header">
	<span>刮刮卡</span>
	<button type="button" class="fairy-post-scratchcard-close" data-scratchcard-action="close" title="关闭刮刮卡面板">×</button>
	</div>
	<div id="${SCRATCH_CARD_ROWS_ID}" class="fairy-post-scratchcard-rows"></div>
	<button type="button" class="fairy-post-scratchcard-add" data-scratchcard-action="add" title="添加签种类（最多${MAX_SCRATCH_CARD_ROWS}行）" aria-label="添加签种类">＋</button>
	<div class="fairy-post-scratchcard-footer">
	<span class="fairy-post-scratchcard-mode-label">发布模式</span>
	<select id="${SCRATCH_CARD_MODE_ID}" class="fairy-post-scratchcard-mode" aria-label="刮刮卡模式">
		<option value="blind">完全盲盒</option>
		<option value="public">公开内容</option>
	</select>
	<button type="button" class="fairy-post-scratchcard-send" id="${SCRATCH_CARD_SEND_ID}" data-scratchcard-action="send">发送</button>
	</div>
	<div id="${SCRATCH_CARD_STATUS_ID}" class="fairy-post-scratchcard-status" hidden></div>`;

		document.body.appendChild(panelElement);
		panel = panelElement;

		panelElement.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-scratchcard-action]");
			if (!button) return;
			const action = button.dataset.scratchcardAction;
			if (action === "close") {
				closeScratchCardPanel();
			} else if (action === "add") {
				createScratchCardRow();
			} else if (action === "remove") {
				button.closest(".fairy-post-scratchcard-row")?.remove();
				updateScratchCardPanel();
			} else if (action === "send") {
				void sendScratchCard();
			}
		});
		panelElement.addEventListener("input", () => updateScratchCardPanel());
		panelElement.addEventListener("change", () => updateScratchCardPanel());
		createScratchCardRow();
		updateScratchCardPanel();
	}

	function setScratchCardStatus(text) {
		if (!panel) return;
		const status = panel.querySelector(`#${SCRATCH_CARD_STATUS_ID}`);
		if (!status) return;
		status.textContent = String(text || "");
		status.hidden = !text;
		if (!panel.hidden) positionScratchCardPanel();
	}

	function scratchCardFormValue() {
		if (!panel) return { entries: [], total: 0, mode: "blind", valid: false };

		const rows = Array.from(panel.querySelectorAll(".fairy-post-scratchcard-row"));
		const entries = [];
		let total = 0;
		let valid = rows.length > 0 && rows.length <= MAX_SCRATCH_CARD_ROWS;

		for (const row of rows) {
			const text = String(row.querySelector(".fairy-post-scratchcard-text")?.value || "").trim();
			const count = Number(row.querySelector(".fairy-post-scratchcard-count")?.value);
			if (!text || text.length > MAX_SCRATCH_CARD_TEXT_LENGTH
				|| !Number.isInteger(count) || count < 1 || count > MAX_SCRATCH_CARD_COUNT) {
				valid = false;
			}
			entries.push({ text, count: Number.isInteger(count) ? count : 0 });
			if (Number.isInteger(count) && count >= 1 && count <= MAX_SCRATCH_CARD_COUNT) {
				total += count;
			}
		}

		const modeValue = panel.querySelector(`#${SCRATCH_CARD_MODE_ID}`)?.value;
		const mode = modeValue === "public" ? "public" : modeValue === "blind" ? "blind" : "";
		if (!mode) valid = false;
		return { entries, total, mode, valid };
	}

	function updateScratchCardPanel() {
		if (!panel) return;
		const rows = panel.querySelectorAll(".fairy-post-scratchcard-row");
		const add = panel.querySelector(".fairy-post-scratchcard-add");
		const send = panel.querySelector(`#${SCRATCH_CARD_SEND_ID}`);
		if (add) add.disabled = rows.length >= MAX_SCRATCH_CARD_ROWS;
		if (send) send.disabled = ctx.busy.isSending() || !scratchCardFormValue().valid;
	}

	function positionScratchCardPanel() {
		const anchor = ctx.ui.getPanelAnchor("scratchcard");
		if (!panel || panel.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = panel.offsetWidth || 460;
		const height = panel.offsetHeight || 300;
		let left = rect.left;
		left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

		let bottom = window.innerHeight - rect.top + 8;
		const maxBottom = window.innerHeight - height - 8;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(8, bottom);

		panel.style.left = `${Math.round(left)}px`;
		panel.style.top = "auto";
		panel.style.bottom = `${Math.round(bottom)}px`;
	}

	function openScratchCardPanel() {
		ctx.panels.closeAll("scratchcard");
		if (!panel) createScratchCardPanel();
		if (!panel) return;
		if (!panel.querySelector(".fairy-post-scratchcard-row")) {
			createScratchCardRow();
		}

		ctx.ui.closeMenus();
		setScratchCardStatus("");
		updateScratchCardPanel();
		panel.hidden = false;
		panel.style.visibility = "hidden";
		ctx.ui.getLauncher("scratchcard")?.setAttribute("aria-expanded", "true");
		ctx.ui.getV2Button("scratchcard")?.setAttribute("aria-expanded", "true");

		requestAnimationFrame(() => {
			if (!panel || panel.hidden) return;
			positionScratchCardPanel();
			panel.style.visibility = "";
		});
	}

	function closeScratchCardPanel() {
		if (!panel) return;
		panel.hidden = true;
		panel.style.visibility = "";
		ctx.ui.getLauncher("scratchcard")?.setAttribute("aria-expanded", "false");
		ctx.ui.getV2Button("scratchcard")?.setAttribute("aria-expanded", "false");
	}

	function toggleScratchCardPanel() {
		if (panel && !panel.hidden) {
			closeScratchCardPanel();
		} else {
			openScratchCardPanel();
		}
	}

	function resetScratchCardForm() {
		if (!panel) return;
		const rows = panel.querySelector(`#${SCRATCH_CARD_ROWS_ID}`);
		if (rows) rows.replaceChildren();
		const mode = panel.querySelector(`#${SCRATCH_CARD_MODE_ID}`);
		if (mode) mode.value = "blind";
		createScratchCardRow();
		updateScratchCardPanel();
	}

	async function sendScratchCard() {
		if (ctx.busy.isSending()) return;
		const { entries, total, mode, valid } = scratchCardFormValue();
		if (!valid) {
			setScratchCardStatus("请填写完整的文字内容和同签数量（1-99）");
			return;
		}
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			setScratchCardStatus("当前不在聊天室");
			return;
		}

		const id = makeTransferId();
		const senderName = getNickname(window.Player);
		const rows = entries.map(({ text, count }) => ({ text, count }));
		const record = {
			id,
			mode,
			rows,
			total,
			tickets: rows.flatMap((row) => Array(row.count).fill(row.text)),
			drawCount: 0,
			claimed: new Map(),
			createdAt: Date.now(),
			senderName,
		};
		const publicContent = rows
			.map(({ text, count }) => `${count}条“${text}”`)
			.join("，");
		const actionText = mode === "public"
			? `${senderName}发布了一张刮刮卡，其中有${publicContent}`
			: `${senderName}发布了一张刮刮卡，共有${total}条内容`;

		ctx.busy.setSending(true);
		updateScratchCardPanel();
		setScratchCardStatus("正在发送...");

		try {
			ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{
					Tag: ACTION_PLACEHOLDER,
					Text: actionText,
				}],
			});

			outgoingScratchCards.set(id, record);
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: SCRATCH_CARD_CONTENT,
				Dictionary: [{
					Tag: SCRATCH_CARD_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					N: total,
					M: mode,
				}],
			});

			const selfMember = Number(window.Player?.MemberNumber) || 0;
			const ownPacket = {
				id,
				total,
				mode,
				sender: window.Player,
				senderMemberNumber: selfMember,
				senderName,
				claimed: false,
				requesting: false,
				finished: false,
				timer: null,
			};
			incomingScratchCards.set(id, ownPacket);
			createScratchCardCard(ownPacket);

			resetScratchCardForm();
			closeScratchCardPanel();
		} catch (error) {
			console.error("[FairyPost] scratch card send failed", error);
			outgoingScratchCards.delete(id);
			setScratchCardStatus("刮刮卡发送失败");
		} finally {
			ctx.busy.setSending(false);
			updateScratchCardPanel();
			ctx.ui.refreshSendingState();
		}
	}

	function cleanupScratchCardPanel() {
		panel?.remove();
		panel = null;
	}

	function createScratchCardCard(entry) {
		const card = document.createElement("div");
		card.className = "ChatMessage ChatMessageAction";
		card.dataset.time = getChatTime();
		card.dataset.sender = String(entry.senderMemberNumber);
		card.dataset.fairyPost = "scratchcard";
		card.style.maxWidth = "100%";
		card.style.padding = "4px 0";
		card.style.setProperty("--label-color", entry.sender?.LabelColor || "#888888");

		const row = document.createElement("div");
		row.className = "fairy-post-scratchcard-card-row";

		const icon = document.createElement("div");
		icon.className = "fairy-post-scratchcard-icon";
		icon.textContent = "🎫";

		const info = document.createElement("div");
		info.className = "fairy-post-scratchcard-info";

		const title = document.createElement("div");
		title.className = "fairy-post-scratchcard-title";
		title.textContent = "刮刮卡";

		const meta = document.createElement("div");
		meta.className = "fairy-post-scratchcard-meta";
		meta.textContent = `${entry.mode === "public" ? "公开内容" : "完全盲盒"} · 共${entry.total}条`;

		const button = document.createElement("button");
		button.type = "button";
		button.className = "fairy-post-scratchcard-button";
		button.textContent = "刮开";

		const note = document.createElement("div");
		note.className = "fairy-post-scratchcard-note";
		note.hidden = true;

		info.append(title, meta);
		row.append(icon, info, button);
		card.append(row, note);

		try {
			appendChatCard(card);
		} catch (error) {
			console.warn("[FairyPost] append scratch card failed", error);
			document.getElementById("TextAreaChatLog")?.appendChild(card);
		}

		entry.card = card;
		entry.button = button;
		entry.note = note;
		entry.claimed = Boolean(entry.claimed);
		entry.finished = Boolean(entry.finished);
		entry.requesting = Boolean(entry.requesting);

		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			drawScratchCard(entry);
		});
	}

	function clearScratchCardTimer(packet) {
		if (packet?.timer) {
			clearTimeout(packet.timer);
			packet.timer = null;
		}
	}

	function sendScratchCardRequest(packet) {
		ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: SCRATCH_CARD_REQUEST_CONTENT,
			Target: packet.senderMemberNumber,
			Dictionary: [{
				Tag: SCRATCH_CARD_REQUEST_CONTENT,
				V: PROTO,
				MV: MOD_VERSION,
				ID: packet.id,
				To: packet.senderMemberNumber,
			}],
		});
	}

	function scheduleScratchCardRetry(packet, attempt) {
		const delays = [500, 1000, 2000, 4000];
		const delay = delays[attempt];
		if (!Number.isFinite(delay)) {
			packet.timer = setTimeout(() => {
				if (!packet.requesting || packet.claimed || packet.finished) return;
				packet.requesting = false;
				if (packet.button) {
					packet.button.disabled = false;
					packet.button.textContent = "刮开";
				}
				if (packet.note) {
					packet.note.hidden = false;
					packet.note.textContent = "请求超时，请重试";
				}
			}, 4000);
			return;
		}

		packet.timer = setTimeout(() => {
			if (!packet.requesting || packet.claimed || packet.finished) return;
			try {
				sendScratchCardRequest(packet);
			} catch (error) {
				console.warn("[FairyPost] scratch card retry failed", error);
			}
			scheduleScratchCardRetry(packet, attempt + 1);
		}, delay);
	}

	function drawScratchCard(packet) {
		if (!packet || packet.finished || packet.claimed || packet.requesting) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") return;

		if (packet.senderMemberNumber === Number(window.Player?.MemberNumber)) {
			const outgoing = outgoingScratchCards.get(packet.id);
			if (!outgoing) {
				packet.finished = true;
				if (packet.button) {
					packet.button.disabled = true;
					packet.button.textContent = "已过期";
				}
				if (packet.note) {
					packet.note.hidden = false;
					packet.note.textContent = "刮刮卡记录已失效";
				}
				return;
			}
			const result = assignScratchCardDraw(outgoing, Number(window.Player?.MemberNumber));
			if (!result) {
				packet.finished = true;
				if (packet.button) {
					packet.button.disabled = true;
					packet.button.textContent = "已刮完";
				}
				if (packet.note) {
					packet.note.hidden = false;
					packet.note.textContent = "刮刮卡已经刮完";
				}
				return;
			}
			settleScratchCardDraw(packet, result);
			return;
		}

		packet.requesting = true;
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = "请求中...";
		}
		if (packet.note) {
			packet.note.hidden = true;
			packet.note.textContent = "";
		}

		try {
			sendScratchCardRequest(packet);
		} catch (error) {
			console.warn("[FairyPost] scratch card request failed, retrying", error);
			if (packet.note) {
				packet.note.hidden = false;
				packet.note.textContent = "请求发送失败，正在重试";
			}
		}
		scheduleScratchCardRetry(packet, 0);
	}

	function handleScratchCardEnvelope(data, sender) {
		if (!sender || !window.ChatRoomData) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member || member === Number(window.Player?.MemberNumber)) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;

		const total = Number(entry.N);
		if (!Number.isInteger(total) || total < 1 || total > MAX_SCRATCH_CARD_ROWS * MAX_SCRATCH_CARD_COUNT) return;
		const mode = entry.M === "public" ? "public" : "blind";

		if (incomingScratchCards.has(entry.ID)) return;
		const packet = {
			id: entry.ID,
			total,
			mode,
			sender,
			senderMemberNumber: member,
			senderName: getNickname(sender),
			claimed: false,
			requesting: false,
			finished: false,
			timer: null,
		};
		incomingScratchCards.set(packet.id, packet);
		createScratchCardCard(packet);
	}

	function assignScratchCardDraw(packet, memberNumber) {
		const member = Number(memberNumber) || 0;
		if (!packet || !member) return null;
		if (!(packet.claimed instanceof Map)) packet.claimed = new Map();
		const previous = packet.claimed.get(member);
		if (previous) return previous;
		if (!Array.isArray(packet.tickets) || packet.tickets.length === 0) return null;

		const index = packet.drawCount + 1;
		const ticketIndex = Math.floor(Math.random() * packet.tickets.length);
		const content = packet.tickets.splice(ticketIndex, 1)[0];
		const result = { index, total: packet.total, content };
		packet.drawCount = index;
		packet.claimed.set(member, result);
		return result;
	}

	function sendScratchCardResult(member, id, result) {
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: SCRATCH_CARD_RESULT_CONTENT,
				Target: member,
				Dictionary: [{
					Tag: SCRATCH_CARD_RESULT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					To: member,
					I: result.index,
					N: result.total,
					C: result.content,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] scratch card result failed", error);
		}
	}

	function sendScratchCardReject(member, id, reason) {
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: SCRATCH_CARD_REJECT_CONTENT,
				Target: member,
				Dictionary: [{
					Tag: SCRATCH_CARD_REJECT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					To: member,
					R: reason,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] scratch card reject failed", error);
		}
	}

	function handleScratchCardRequest(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member || member === Number(window.Player?.MemberNumber)) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_REQUEST_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = outgoingScratchCards.get(entry.ID);
		if (!packet) return;

		const result = assignScratchCardDraw(packet, member);
		if (!result) {
			sendScratchCardReject(member, entry.ID, "finished");
			return;
		}
		sendScratchCardResult(member, entry.ID, result);

		setTimeout(() => {
			if (outgoingScratchCards.get(entry.ID) === packet) {
				sendScratchCardResult(member, entry.ID, result);
			}
		}, 300);
	}

	function settleScratchCardDraw(packet, result) {
		if (!packet || !result) return;
		if (packet.claimed) return;

		clearScratchCardTimer(packet);
		packet.claimed = true;
		packet.requesting = false;
		const remaining = Math.max(0, packet.total - result.index);
		if (packet.note) {
			packet.note.hidden = false;
			packet.note.textContent = `发现：“${result.content}”`;
		}
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = "已刮开";
		}

		const claimant = getNickname(window.Player);
		try {
			ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{
					Tag: ACTION_PLACEHOLDER,
					Text: `${claimant} 刮开了 ${packet.senderName} 的刮刮卡，发现上面写着“${result.content}”；刮刮卡剩余${remaining}/${packet.total}条`,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] scratch card action failed", error);
		}
	}

	function handleScratchCardResult(data, sender) {
		if (!sender || !window.ChatRoomData) return;
		const member = Number(sender.MemberNumber) || 0;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_RESULT_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = incomingScratchCards.get(entry.ID);
		if (!packet || packet.senderMemberNumber !== member) return;
		if (packet.claimed || packet.finished) return;

		const index = Number(entry.I);
		const total = Number(entry.N);
		const content = String(entry.C || "");
		if (!Number.isInteger(index) || !Number.isInteger(total)) return;
		if (index < 1 || index > total || total !== packet.total) return;
		if (!content || content.length > MAX_SCRATCH_CARD_TEXT_LENGTH) return;

		settleScratchCardDraw(packet, { index, total, content });
	}

	function handleScratchCardReject(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_REJECT_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = incomingScratchCards.get(entry.ID);
		if (!packet || packet.senderMemberNumber !== member) return;
		if (packet.claimed || packet.finished) return;

		clearScratchCardTimer(packet);
		packet.requesting = false;
		packet.finished = true;
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = "已刮完";
		}
		if (packet.note) {
			packet.note.hidden = false;
			packet.note.textContent = "刮刮卡已经刮完";
		}
	}

	function cleanupScratchCards() {
		for (const entry of incomingScratchCards.values()) {
			clearScratchCardTimer(entry);
		}
		incomingScratchCards.clear();
		outgoingScratchCards.clear();
	}

	return {
		routes: [
			[SCRATCH_CARD_CONTENT, handleScratchCardEnvelope],
			[SCRATCH_CARD_REQUEST_CONTENT, handleScratchCardRequest],
			[SCRATCH_CARD_RESULT_CONTENT, handleScratchCardResult],
			[SCRATCH_CARD_REJECT_CONTENT, handleScratchCardReject],
		],
		panel: {
			isOpen: () => Boolean(panel && !panel.hidden),
			close: closeScratchCardPanel,
			position: positionScratchCardPanel,
			tick: updateScratchCardPanel,
			isTarget: (target) => Boolean(
				panel?.contains(target) || ctx.ui.getLauncher("scratchcard")?.contains(target)
			),
		},
		open: openScratchCardPanel,
		close: closeScratchCardPanel,
		toggle: toggleScratchCardPanel,
		isOpen: () => Boolean(panel && !panel.hidden),
		updatePanel: updateScratchCardPanel,
		cleanup() {
			closeScratchCardPanel();
			cleanupScratchCardPanel();
			cleanupScratchCards();
		},
	};
}
