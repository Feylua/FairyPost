import {
	MESSAGE_LIKE_CONTENT,
	MESSAGE_QUESTION_CONTENT,
	MESSAGE_STRIKE_CONTENT,
	MESSAGE_UNLIKE_CONTENT,
	MESSAGE_UNQUESTION_CONTENT,
	MOD_VERSION,
	PROTO,
} from "../constants.js";
import { getNickname, runWithChatScrollAtEnd } from "../core/utils.js";
import { FOLDER_ICON, FOLDER_MENU_ICON } from "../peer/icon.js";
import { isTransferId } from "../protocol.js";

export function createReactionsFeature({ continueDrawingFromCard }) {
	const messageLikes = new Map();
	const messageQuestions = new Map();
	const struckMessages = new Set();
	let contextualMenuApi = null;

	function findChatMessageElement(messageId) {
		if (!messageId) return null;
		const chatLog = document.getElementById("TextAreaChatLog");
		if (!chatLog) return null;
		for (const node of chatLog.querySelectorAll("[msgid]")) {
			if (node.getAttribute("msgid") !== messageId) continue;
			const messageElement = node.closest(".ChatMessage");
			if (messageElement) return messageElement;
		}
		return null;
	}

	function makeDoodleTargetId(authorMemberNumber, transferId) {
		const author = Number(authorMemberNumber) || 0;
		if (!author || !isTransferId(transferId)) return "";
		return `doodle:${author}:${transferId}`;
	}

	function parseDoodleTargetId(targetId) {
		const prefix = "doodle:";
		if (typeof targetId !== "string" || !targetId.startsWith(prefix)) return null;
		const rest = targetId.slice(prefix.length);
		const separator = rest.indexOf(":");
		if (separator <= 0) return null;
		const author = Number(rest.slice(0, separator)) || 0;
		const transferId = rest.slice(separator + 1);
		if (!author || !isTransferId(transferId)) return null;
		return { author, transferId };
	}

	function getDoodleTarget(messageElement) {
		if (!messageElement || messageElement.dataset?.fairyPost !== "image") return null;
		const author = Number(messageElement.dataset.sender) || 0;
		const transferId = messageElement.dataset.fairyPostTransferId || "";
		const targetId = makeDoodleTargetId(author, transferId);
		if (!targetId) return null;
		return { kind: "doodle", id: targetId, author, transferId };
	}

	function findDoodleElement(targetId) {
		const parsed = parseDoodleTargetId(targetId);
		if (!parsed) return null;
		const chatLog = document.getElementById("TextAreaChatLog");
		if (!chatLog) return null;
		for (const card of chatLog.querySelectorAll('.ChatMessage[data-fairy-post="image"]')) {
			if (Number(card.dataset.sender) !== parsed.author) continue;
			if (card.dataset.fairyPostTransferId === parsed.transferId) return card;
		}
		return null;
	}

	function findTargetElement(targetId, kind) {
		if (kind === "doodle") return findDoodleElement(targetId);
		return findChatMessageElement(targetId);
	}

	function getTargetKindFromEntry(entry) {
		if (!entry || entry.Kind == null || entry.Kind === "message") return "message";
		if (entry.Kind === "doodle") return "doodle";
		return null;
	}

	function messageLikeMembers(messageId) {
		let members = messageLikes.get(messageId);
		if (!members) {
			members = new Map();
			messageLikes.set(messageId, members);
		}
		return members;
	}

	function messageQuestionMembers(messageId) {
		let members = messageQuestions.get(messageId);
		if (!members) {
			members = new Map();
			messageQuestions.set(messageId, members);
		}
		return members;
	}

	function isMessageStruck(messageId, messageElement = null) {
		return struckMessages.has(messageId)
			|| Boolean(messageElement?.classList?.contains("fairy-post-message-struck"))
			|| Boolean(findMessageStrikeBox(messageElement, messageId));
	}

	function isMessageLikedBySelf(messageId) {
		const self = Number(window.Player?.MemberNumber) || 0;
		return Boolean(self && messageLikes.get(messageId)?.has(self));
	}

	function isMessageQuestionedBySelf(messageId) {
		const self = Number(window.Player?.MemberNumber) || 0;
		return Boolean(self && messageQuestions.get(messageId)?.has(self));
	}

	function addMessageLike(messageId, memberNumber, nickname) {
		const member = Number(memberNumber) || 0;
		if (!member) return false;
		const members = messageLikeMembers(messageId);
		if (members.has(member)) return false;
		members.set(member, nickname || `#${member}`);
		return true;
	}

	function removeMessageLike(messageId, memberNumber) {
		const member = Number(memberNumber) || 0;
		if (!member) return false;
		const members = messageLikes.get(messageId);
		if (!members?.delete(member)) return false;
		return true;
	}

	function addMessageQuestion(messageId, memberNumber, nickname) {
		const member = Number(memberNumber) || 0;
		if (!member) return false;
		const members = messageQuestionMembers(messageId);
		if (members.has(member)) return false;
		members.set(member, nickname || `#${member}`);
		return true;
	}

	function removeMessageQuestion(messageId, memberNumber) {
		const member = Number(memberNumber) || 0;
		if (!member) return false;
		const members = messageQuestions.get(messageId);
		if (!members?.delete(member)) return false;
		return true;
	}

	function findMessageReactionsBox(messageElement, messageId) {
		const parent = messageElement?.parentElement;
		if (!parent) return null;
		for (const child of parent.children) {
			if (child.classList?.contains("fairy-post-message-reactions")
				&& child.dataset.fairyPostReactionsFor === messageId) {
				return child;
			}
		}
		return null;
	}

	function ensureMessageReactionsBox(messageElement, messageId) {
		let box = findMessageReactionsBox(messageElement, messageId);
		if (box) return box;
		box = document.createElement("div");
		box.className = "fairy-post-message-reactions";
		box.dataset.fairyPostReactionsFor = messageId;
		messageElement.insertAdjacentElement("afterend", box);
		return box;
	}

	function findMessageLikeBox(messageElement, messageId) {
		const box = findMessageReactionsBox(messageElement, messageId);
		if (!box) return null;
		for (const child of box.children) {
			if (child.classList?.contains("fairy-post-message-likes")
				&& child.dataset.fairyPostLikeFor === messageId) {
				return child;
			}
		}
		return null;
	}

	function findMessageStrikeBox(messageElement, messageId) {
		const box = findMessageReactionsBox(messageElement, messageId);
		if (!box) return null;
		for (const child of box.children) {
			if (child.classList?.contains("fairy-post-message-strike")
				&& child.dataset.fairyPostStrikeFor === messageId) {
				return child;
			}
		}
		return null;
	}

	function findMessageQuestionBox(messageElement, messageId) {
		const box = findMessageReactionsBox(messageElement, messageId);
		if (!box) return null;
		for (const child of box.children) {
			if (child.classList?.contains("fairy-post-message-question")
				&& child.dataset.fairyPostQuestionFor === messageId) {
				return child;
			}
		}
		return null;
	}

	function renderMessageLikes(messageId, messageElement) {
		runWithChatScrollAtEnd(() => {
			if (!messageElement) return;
			const names = [...messageLikeMembers(messageId).values()];
			let box = findMessageLikeBox(messageElement, messageId);
			if (!names.length) {
				box?.remove();
				const wrapper = findMessageReactionsBox(messageElement, messageId);
				if (wrapper && !wrapper.children.length) wrapper.remove();
				return;
			}
			if (!box) {
				const wrapper = ensureMessageReactionsBox(messageElement, messageId);
				box = document.createElement("div");
				box.className = "fairy-post-message-likes";
				box.dataset.fairyPostLikeFor = messageId;
				const questionBox = findMessageQuestionBox(messageElement, messageId);
				if (questionBox) wrapper.insertBefore(box, questionBox);
				else wrapper.appendChild(box);
			}
			box.textContent = names.length > 5
				? `${names.slice(0, 5).join("，")}等${names.length}人点赞`
				: `${names.join("，")}点赞`;
		});
	}

	function renderMessageQuestions(messageId, messageElement) {
		runWithChatScrollAtEnd(() => {
			if (!messageElement) return;
			const names = [...messageQuestionMembers(messageId).values()];
			let box = findMessageQuestionBox(messageElement, messageId);
			if (!names.length) {
				box?.remove();
				const wrapper = findMessageReactionsBox(messageElement, messageId);
				if (wrapper && !wrapper.children.length) wrapper.remove();
				return;
			}
			if (!box) {
				const wrapper = ensureMessageReactionsBox(messageElement, messageId);
				box = document.createElement("div");
				box.className = "fairy-post-message-question";
				box.dataset.fairyPostQuestionFor = messageId;
				wrapper.appendChild(box);
			}
			box.textContent = names.length > 5
				? `${names.slice(0, 5).join("，")}等${names.length}人表示质疑`
				: `${names.join("，")}表示质疑`;
		});
	}

	function sendMessageReactionPacket(content, messageId, kind = "message") {
		if (!window.ChatRoomData || typeof ServerSend !== "function") return false;
		try {
			const packet = {
				Tag: content,
				V: PROTO,
				MV: MOD_VERSION,
				ID: messageId,
			};
			if (kind === "doodle") packet.Kind = "doodle";
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: content,
				Dictionary: [packet],
			});
			return true;
		} catch (error) {
			console.warn(`[FairyPost] ${content} send failed`, error);
			return false;
		}
	}

	function sendMessageLikePacket(messageId, kind = "message") {
		return sendMessageReactionPacket(MESSAGE_LIKE_CONTENT, messageId, kind);
	}

	function sendMessageUnlikePacket(messageId, kind = "message") {
		return sendMessageReactionPacket(MESSAGE_UNLIKE_CONTENT, messageId, kind);
	}

	function sendMessageQuestionPacket(messageId, kind = "message") {
		return sendMessageReactionPacket(MESSAGE_QUESTION_CONTENT, messageId, kind);
	}

	function sendMessageUnquestionPacket(messageId, kind = "message") {
		return sendMessageReactionPacket(MESSAGE_UNQUESTION_CONTENT, messageId, kind);
	}

	function likeMessage(messageElement, messageId, kind = "message") {
		if (!messageElement || !messageId) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		if (!self || isMessageLikedBySelf(messageId)) return;
		if (!sendMessageLikePacket(messageId, kind)) return;
		addMessageLike(messageId, self, getNickname(window.Player));
		renderMessageLikes(messageId, messageElement);
	}

	function unlikeMessage(messageElement, messageId, kind = "message") {
		if (!messageElement || !messageId) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		if (!self || !isMessageLikedBySelf(messageId)) return;
		if (!sendMessageUnlikePacket(messageId, kind)) return;
		removeMessageLike(messageId, self);
		renderMessageLikes(messageId, messageElement);
	}

	function questionMessage(messageElement, messageId, kind = "message") {
		if (!messageElement || !messageId) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		if (!self || isMessageQuestionedBySelf(messageId)) return;
		if (!sendMessageQuestionPacket(messageId, kind)) return;
		addMessageQuestion(messageId, self, getNickname(window.Player));
		renderMessageQuestions(messageId, messageElement);
	}

	function unquestionMessage(messageElement, messageId, kind = "message") {
		if (!messageElement || !messageId) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		if (!self || !isMessageQuestionedBySelf(messageId)) return;
		if (!sendMessageUnquestionPacket(messageId, kind)) return;
		removeMessageQuestion(messageId, self);
		renderMessageQuestions(messageId, messageElement);
	}

	function applyMessageStrike(messageElement, messageId, nickname) {
		runWithChatScrollAtEnd(() => {
			if (!messageElement || !messageId || isMessageStruck(messageId, messageElement)) return;
			messageElement.classList.add("fairy-post-message-struck");
			for (const content of messageElement.querySelectorAll(".chat-room-message-content, .chat-room-message-original")) {
				content.classList.add("fairy-post-message-struck-text");
			}
			const box = document.createElement("div");
			box.className = "fairy-post-message-strike";
			box.dataset.fairyPostStrikeFor = messageId;
			box.textContent = `${nickname}划掉了这条消息`;
			const wrapper = ensureMessageReactionsBox(messageElement, messageId);
			wrapper.insertBefore(box, wrapper.firstChild);
			struckMessages.add(messageId);
		});
	}

	function sendMessageStrikePacket(messageId) {
		if (!window.ChatRoomData || typeof ServerSend !== "function") return false;
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: MESSAGE_STRIKE_CONTENT,
				Dictionary: [{
					Tag: MESSAGE_STRIKE_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: messageId,
				}],
			});
			return true;
		} catch (error) {
			console.warn("[FairyPost] message strike send failed", error);
			return false;
		}
	}

	function strikeMessage(messageElement, messageId) {
		if (!messageElement || !messageId || isMessageStruck(messageId, messageElement)) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		const sender = Number(messageElement.getAttribute("data-sender")) || 0;
		if (!self || sender !== self) return;
		if (!sendMessageStrikePacket(messageId)) return;
		applyMessageStrike(messageElement, messageId, getNickname(window.Player));
	}

	function handleMessageLikePacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_LIKE_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (!kind) return;
		const messageElement = findTargetElement(messageId, kind);
		if (!messageElement) return;
		addMessageLike(messageId, member, getNickname(sender));
		renderMessageLikes(messageId, messageElement);
	}

	function handleMessageUnlikePacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_UNLIKE_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (!kind) return;
		const messageElement = findTargetElement(messageId, kind);
		if (!messageElement) return;
		removeMessageLike(messageId, member);
		renderMessageLikes(messageId, messageElement);
	}

	function handleMessageQuestionPacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_QUESTION_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (!kind) return;
		const messageElement = findTargetElement(messageId, kind);
		if (!messageElement) return;
		addMessageQuestion(messageId, member, getNickname(sender));
		renderMessageQuestions(messageId, messageElement);
	}

	function handleMessageUnquestionPacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_UNQUESTION_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (!kind) return;
		const messageElement = findTargetElement(messageId, kind);
		if (!messageElement) return;
		removeMessageQuestion(messageId, member);
		renderMessageQuestions(messageId, messageElement);
	}

	function handleMessageStrikePacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_STRIKE_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (kind !== "message") return;
		const messageElement = findChatMessageElement(messageId);
		if (!messageElement || isMessageStruck(messageId, messageElement)) return;
		const originalSender = Number(messageElement.getAttribute("data-sender")) || 0;
		if (!originalSender || originalSender !== member) return;
		applyMessageStrike(messageElement, messageId, getNickname(sender));
	}

	function createMessageLikeMenuItem(messageElement, targetId, kind) {
		return {
			type: "button",
			label: () => (isMessageLikedBySelf(targetId) ? "取消点赞" : "点赞"),
			icon: FOLDER_MENU_ICON || FOLDER_ICON,
			callback: () => {
				if (isMessageLikedBySelf(targetId)) unlikeMessage(messageElement, targetId, kind);
				else likeMessage(messageElement, targetId, kind);
			},
		};
	}

	function createMessageQuestionMenuItem(messageElement, targetId, kind) {
		return {
			type: "button",
			label: () => (isMessageQuestionedBySelf(targetId) ? "取消质疑" : "质疑"),
			icon: FOLDER_MENU_ICON || FOLDER_ICON,
			callback: () => {
				if (isMessageQuestionedBySelf(targetId)) unquestionMessage(messageElement, targetId, kind);
				else questionMessage(messageElement, targetId, kind);
			},
		};
	}

	function createMessageStrikeMenuItem(messageElement, messageId) {
		return {
			type: "button",
			label: "划掉",
			icon: FOLDER_MENU_ICON || FOLDER_ICON,
			callback: () => strikeMessage(messageElement, messageId),
		};
	}

	function buildChatMessageContextMenuItems({ messageElement, msgId }) {
		if (!messageElement) return [];

		const self = Number(window.Player?.MemberNumber) || 0;
		const sender = Number(messageElement.getAttribute("data-sender")) || 0;
		const doodle = getDoodleTarget(messageElement);
		if (doodle) {
			const items = [
				createMessageLikeMenuItem(messageElement, doodle.id, doodle.kind),
				createMessageQuestionMenuItem(messageElement, doodle.id, doodle.kind),
			];
			items.push({
				type: "button",
				label: "继续画",
				icon: FOLDER_MENU_ICON || FOLDER_ICON,
				disabled: () => !messageElement.querySelector("img"),
				callback: () => {
					void continueDrawingFromCard(messageElement);
				},
			});
			return items;
		}

		if (!msgId) return [];
		const items = [
			createMessageLikeMenuItem(messageElement, msgId, "message"),
			createMessageQuestionMenuItem(messageElement, msgId, "message"),
		];
		if (self && sender === self && !isMessageStruck(msgId, messageElement)) {
			items.push(createMessageStrikeMenuItem(messageElement, msgId));
		}
		return items;
	}

	function installMessageContextMenu() {
		if (!window.ContextualMenu || contextualMenuApi) return;
		try {
			const menuApi = window.ContextualMenu.registerPlugin("fairy-post", "FairyPost");
			if (!menuApi) return;
			menuApi.registerItems("chatMessage", buildChatMessageContextMenuItems);
			contextualMenuApi = menuApi;
		} catch (error) {
			console.warn("[FairyPost] contextual menu registration failed", error);
		}
	}

	function cleanupMessageActions() {
		messageLikes.clear();
		messageQuestions.clear();
		struckMessages.clear();
		for (const wrapper of document.querySelectorAll(".fairy-post-message-reactions")) {
			wrapper.remove();
		}
		for (const box of document.querySelectorAll(".fairy-post-message-likes")) {
			box.remove();
		}
		for (const box of document.querySelectorAll(".fairy-post-message-strike")) {
			box.remove();
		}
		for (const box of document.querySelectorAll(".fairy-post-message-question")) {
			box.remove();
		}
		for (const content of document.querySelectorAll(".fairy-post-message-struck-text")) {
			content.classList.remove("fairy-post-message-struck-text");
		}
		for (const message of document.querySelectorAll(".fairy-post-message-struck")) {
			message.classList.remove("fairy-post-message-struck");
		}
	}

	return {
		routes: [
			[MESSAGE_LIKE_CONTENT, handleMessageLikePacket],
			[MESSAGE_UNLIKE_CONTENT, handleMessageUnlikePacket],
			[MESSAGE_QUESTION_CONTENT, handleMessageQuestionPacket],
			[MESSAGE_UNQUESTION_CONTENT, handleMessageUnquestionPacket],
			[MESSAGE_STRIKE_CONTENT, handleMessageStrikePacket],
		],
		installMenu: installMessageContextMenu,
		clear() {
			cleanupMessageActions();
		},
		cleanup() {
			try {
				contextualMenuApi?.unload?.();
			} catch (error) {
				console.warn("[FairyPost] contextual menu unload failed", error);
			}
			contextualMenuApi = null;
			cleanupMessageActions();
		},
	};
}
