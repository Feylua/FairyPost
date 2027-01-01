// ==UserScript==
// @name         FairyPost
// @namespace    fairy-post
// @version      1.6.13
// @description  基于Bondage Club的消息系统，不依赖外部链接实现1MB以内涂鸦、语音与小文件传输的便捷工具。
// @author       Feylua
// @match        https://bondageprojects.com/*
// @match        https://*.bondageprojects.com/*
// @match        https://bondageprojects.elementfx.com/*
// @match        https://*.bondageprojects.elementfx.com/*
// @match        https://bondage-europe.com/*
// @match        https://*.bondage-europe.com/*
// @match        https://bondageeurope.com/*
// @match        https://*.bondageeurope.com/*
// @match        https://bondage-asia.com/*
// @match        https://*.bondage-asia.com/*
// @run-at       document-idle
// @grant        none
// @license      MIT
// ==/UserScript==

(() => {
  // src/constants.js
  var MOD_NAME = "FairyPost";
  var MOD_FULL_NAME = "Fairy Post";
  var MOD_VERSION = "1.6.13";
  var USE_V2_UI = true;
  var V2_TOOLBAR_ID = "fairy-post-v2-toolbar";
  var PROTO = 1;
  var CONTENT = "FairyPost";
  var REQUEST_CONTENT = "FairyPostRequest";
  var RED_PACKET_CONTENT = "FairyPostRedPacket";
  var RED_PACKET_CLAIM_CONTENT = "FairyPostRedPacketClaim";
  var RED_PACKET_RESULT_CONTENT = "FairyPostRedPacketResult";
  var RED_PACKET_REJECT_CONTENT = "FairyPostRedPacketReject";
  var SCRATCH_CARD_CONTENT = "FairyPostScratchCard";
  var SCRATCH_CARD_REQUEST_CONTENT = "FairyPostScratchCardRequest";
  var SCRATCH_CARD_RESULT_CONTENT = "FairyPostScratchCardResult";
  var SCRATCH_CARD_REJECT_CONTENT = "FairyPostScratchCardReject";
  var MESSAGE_LIKE_CONTENT = "FairyPostMessageLike";
  var MESSAGE_UNLIKE_CONTENT = "FairyPostMessageUnlike";
  var MESSAGE_QUESTION_CONTENT = "FairyPostMessageQuestion";
  var MESSAGE_UNQUESTION_CONTENT = "FairyPostMessageUnquestion";
  var MESSAGE_STRIKE_CONTENT = "FairyPostMessageStrike";
  var GIFT_CONTENT = "FairyPostGift";
  var GIFT_ACK_CONTENT = "FairyPostGiftAck";
  var GIFT_BEEP_TYPE = "FairyPostGiftBeep";
  var GIFT_ACK_BEEP_TYPE = "FairyPostGiftAckBeep";
  var GIFT_DELIVERY_TIMEOUT_MS = 1e4;
  var GIFT_BEEP_CHUNK_CHARS = 800;
  var GIFT_BEEP_MESSAGE_LIMIT = 1e3;
  var GIFT_BEEP_BURST = 20;
  var GIFT_BEEP_BURST_PAUSE_MS = 1100;
  var GIFT_BEEP_QUERY_TIMEOUT_MS = 5e3;
  var GIFT_BEEP_RECEIVE_TIMEOUT_MS = 12e4;
  var MAX_GIFT_BEEP_CHUNKS = 2e3;
  var ACTION_PLACEHOLDER = "Beep";
  var MAX_RED_PACKET_COUNT = 20;
  var MAX_SCRATCH_CARD_ROWS = 8;
  var MAX_SCRATCH_CARD_TEXT_LENGTH = 20;
  var MAX_SCRATCH_CARD_COUNT = 99;
  var GIFT_RETENTION_MS = 2 * 60 * 1e3;
  var MAX_GIFT_B64_CHARS = 900 * 1024;
  var MAX_RECEIVED_GIFTS = 50;
  var MAX_BOARD_W = 600;
  var MAX_BOARD_H = 360;
  var MIN_BOARD_W = 64;
  var MIN_BOARD_H = 64;
  var DEFAULT_BOARD_W = MAX_BOARD_W;
  var DEFAULT_BOARD_H = MAX_BOARD_H;
  var DEFAULT_BRUSH_WIDTH = 3;
  var DEFAULT_BRUSH_COLOR = "#000000";
  var BRUSH_SIZES = [1, 2, 3, 4, 5];
  var TEXT_SIZES = [8, 16, 24, 36, 48];
  var DEFAULT_TEXT_SIZE = 24;
  var TEXT_PAD = 6;
  var BRUSH_COLORS = [
    { name: "\u9ED1", value: "#000000" },
    { name: "\u767D", value: "#ffffff" },
    { name: "\u7EA2", value: "#e53935" },
    { name: "\u6A59", value: "#fb8c00" },
    { name: "\u9EC4", value: "#fdd835" },
    { name: "\u7EFF", value: "#43a047" },
    { name: "\u9752", value: "#00acc1" },
    { name: "\u84DD", value: "#1e88e5" },
    { name: "\u7D2B", value: "#8e24aa" },
    { name: "\u7C89", value: "#ec407a" },
    { name: "\u68D5", value: "#795548" },
    { name: "\u7070", value: "#757575" }
  ];
  var TOOL_DEFS = [
    { id: "brush", name: "\u753B\u7B14" },
    { id: "line", name: "\u76F4\u7EBF" },
    { id: "ellipse", name: "\u692D\u5706" },
    { id: "rect", name: "\u77E9\u5F62" },
    { id: "bucket", name: "\u6CB9\u6F06\u6876" },
    { id: "text", name: "\u6587\u5B57" }
  ];
  var MAX_B64_CHARS = 960 * 1024;
  var MAX_PNG_BYTES = Math.floor(MAX_B64_CHARS * 3 / 4);
  var MAX_FILE_BYTES = 1024 * 1024;
  var MAX_FILE_B64_CHARS = Math.ceil(MAX_FILE_BYTES / 3) * 4;
  var MAX_VOICE_BYTES = 1024 * 1024;
  var MAX_VOICE_B64_CHARS = Math.ceil(MAX_VOICE_BYTES / 3) * 4;
  var SINGLE_B64_LIMIT = 150 * 1024;
  var CHUNK_B64_CHARS = 120 * 1024;
  var MAX_CHUNKS = Math.ceil(MAX_FILE_B64_CHARS / CHUNK_B64_CHARS);
  var MAX_DECLARED_CHUNKS = 50;
  var MAX_INCOMING_TRANSFERS = 16;
  var TRANSFER_RETENTION_MS = 5 * 60 * 1e3;
  var CHUNK_SEND_INTERVAL_MS = 120;
  var BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
  var MAX_IMAGE_FILE_BYTES = 20 * 1024 * 1024;
  var MAX_IMAGE_PIXELS = 3e7;
  var EMOJI_IMAGE_MIMES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"];
  var EMOJI_MAX_BYTES = 120 * 1024;
  var EMOJI_MAX_B64_CHARS = Math.ceil(EMOJI_MAX_BYTES / 3) * 4;
  var EMOJI_TOO_LARGE_NOTICE = "\u56FE\u7247\u8FC7\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001";
  var IMAGE_FILE_ACCEPT = EMOJI_IMAGE_MIMES.join(",");
  var STAGE_PAD = 8;
  var HANDLE_RADIUS = 16;
  var CROP_MIN_SIZE = 20;
  var MAX_CROP_DIMENSION = 4096;
  var TOGGLE_LAUNCHER_ID = "fairy-post-toggle-launcher";
  var LAUNCHER_ID = "fairy-post-launcher";
  var EMOJI_LAUNCHER_ID = "fairy-post-emoji-launcher";
  var BUBBLE_LAUNCHER_ID = "fairy-post-bubble-launcher";
  var FILE_LAUNCHER_ID = "fairy-post-file-launcher";
  var VOICE_LAUNCHER_ID = "fairy-post-voice-launcher";
  var RED_PACKET_LAUNCHER_ID = "fairy-post-redpacket-launcher";
  var SCRATCH_CARD_LAUNCHER_ID = "fairy-post-scratchcard-launcher";
  var UI_SWITCH_LAUNCHER_ID = "fairy-post-ui-switch-launcher";
  var GIFT_LAUNCHER_ID = "fairy-post-gift-launcher";
  var RECEIVED_GIFT_LAUNCHER_ID = "fairy-post-received-gift-launcher";
  var SHARE_LAUNCHER_ID = "fairy-post-share-launcher";
  var SHARE_MENU_ID = "fairy-post-share-menu";
  var SHARE_GITHUB_TEXT = "https://github.com/Feylua/FairyPost";
  var SHARE_TAMPERMONKEY_TEXT = "FairyPost\u5B89\u88C5\u94FE\u63A5(Tampermonkey): https://www.tampermonkey.net/script_installation.php#url=https://raw.githubusercontent.com/Feylua/FairyPost/main/FairyPost-Loader.user.js";
  var SHARE_USERSCRIPTS_TEXT = "https://raw.githubusercontent.com/Feylua/FairyPost/main/FairyPost-Loader.user.js";
  var CACHE_LAUNCHER_ID = "fairy-post-cache-launcher";
  var MORE_BUTTON_ID = "fairy-post-more-button";
  var MORE_MENU_ID = "fairy-post-more-menu";
  var MORE_LAUNCHER_ID = "fairy-post-more-launcher";
  var RED_PACKET_PANEL_ID = "fairy-post-redpacket-panel";
  var RED_PACKET_TOTAL_ID = "fairy-post-redpacket-total";
  var RED_PACKET_COUNT_ID = "fairy-post-redpacket-count";
  var RED_PACKET_SEND_ID = "fairy-post-redpacket-send";
  var RED_PACKET_STATUS_ID = "fairy-post-redpacket-status";
  var SCRATCH_CARD_PANEL_ID = "fairy-post-scratchcard-panel";
  var SCRATCH_CARD_ROWS_ID = "fairy-post-scratchcard-rows";
  var SCRATCH_CARD_MODE_ID = "fairy-post-scratchcard-mode";
  var SCRATCH_CARD_SEND_ID = "fairy-post-scratchcard-send";
  var SCRATCH_CARD_STATUS_ID = "fairy-post-scratchcard-status";
  var CACHE_MODAL_ID = "fairy-post-cache-modal";
  var EMOJI_PANEL_ID = "fairy-post-emoji-panel";
  var EMOJI_LOCAL_BUTTON_ID = "fairy-post-emoji-local";
  var EMOJI_LOCAL_INPUT_ID = "fairy-post-emoji-local-input";
  var EMOJI_LOCAL_STATUS_ID = "fairy-post-emoji-local-status";
  var BUBBLE_PANEL_ID = "fairy-post-bubble-panel";
  var BUBBLE_SIZE_LIMIT = 120 * 1024;
  var BUBBLE_CONTENT = "FairyPostBubble";
  var BUBBLE_SETTINGS_CONTENT = "FairyPostBubbleSettings";
  var EMOJI_GRID_ID = "fairy-post-emoji-grid";
  var EMOJI_STATUS_ID = "fairy-post-emoji-status";
  var GIFT_PANEL_ID = "fairy-post-gift-panel";
  var RECEIVED_GIFT_PANEL_ID = "fairy-post-received-gift-panel";
  var GIFT_PICKER_ID = "fairy-post-gift-picker";
  var GIFT_CONFIRM_ID = "fairy-post-gift-confirm";
  var GIFT_BADGE_ID = "fairy-post-received-gift-badge";
  var GIFT_BADGE_FLOATING_ID = "fairy-post-received-gift-badge-floating";
  var VOICE_PANEL_ID = "fairy-post-voice-panel";
  var VOICE_AUDIO_ID = "fairy-post-voice-audio";
  var VOICE_TIME_ID = "fairy-post-voice-time";
  var VOICE_RECORD_ID = "fairy-post-voice-record";
  var VOICE_CLEAR_ID = "fairy-post-voice-clear";
  var VOICE_SEND_ID = "fairy-post-voice-send";
  var VOICE_STATUS_ID = "fairy-post-voice-status";
  var PANEL_ID = "fairy-post-panel";
  var FILE_PANEL_ID = "fairy-post-file-panel";
  var FILE_INPUT_ID = "fairy-post-file-input";
  var FILE_NAME_ID = "fairy-post-file-name";
  var FILE_META_ID = "fairy-post-file-meta";
  var FILE_STATUS_ID = "fairy-post-file-status";
  var FILE_SIZE_METER_ID = "fairy-post-file-size-meter";
  var FILE_SIZE_FILL_ID = "fairy-post-file-size-fill";
  var FILE_SIZE_TEXT_ID = "fairy-post-file-size-text";
  var FILE_SEND_ID = "fairy-post-file-send";
  var FILE_CLEAR_ID = "fairy-post-file-clear";
  var FILE_SELECT_ID = "fairy-post-file-select";
  var STYLE_ID = "fairy-post-style";
  var BOARD_ID = "fairy-post-board";
  var CANVAS_ID = "fairy-post-canvas";
  var STAGE_ID = "fairy-post-stage";
  var RESIZE_HANDLE_ID = "fairy-post-resize-handle";
  var TEXT_OVERLAY_ID = "fairy-post-text-overlay";
  var TEXT_CONTENT_ID = "fairy-post-text-content";
  var TEXT_DRAG_ID = "fairy-post-text-drag";
  var TEXT_ROTATE_ID = "fairy-post-text-rotate";
  var TOOLBAR_ID = "fairy-post-toolbar";
  var PLACEMENT_BAR_ID = "fairy-post-placement-bar";
  var IMAGE_INPUT_ID = "fairy-post-image-input";
  var IMAGE_URL_ID = "fairy-post-image-url";
  var IMAGE_URL_LOAD_ID = "fairy-post-image-url-load";
  var SIZE_METER_ID = "fairy-post-size-meter";
  var SIZE_TRACK_ID = "fairy-post-size-track";
  var SIZE_FILL_ID = "fairy-post-size-fill";
  var SIZE_TEXT_ID = "fairy-post-size-text";
  var STATUS_ID = "fairy-post-status";
  var UNDO_ID = "fairy-post-undo";
  var SEND_ID = "fairy-post-send";

  // src/core/state.js
  var state = {
    active: true,
    mod: null,
    api: null,
    sending: false,
    lastTick: 0,
    docPointerHandler: null,
    keyHandler: null,
    focusHandler: null,
    resizeHandler: null
  };

  // src/core/utils.js
  var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  function getUiScale() {
    try {
      const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      if (Number.isFinite(rootFontSize) && rootFontSize > 0) return rootFontSize / 32;
    } catch {
    }
    return 1.25;
  }
  function uiRem(value) {
    const px = Number(value);
    return `${(Number.isFinite(px) ? px : 0) / 32}rem`;
  }
  function uiPx(value) {
    const px = Number(value);
    return (Number.isFinite(px) ? px : 0) * getUiScale();
  }
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }
  function getNickname(C) {
    try {
      if (typeof CharacterNickname === "function") return CharacterNickname(C);
    } catch {
    }
    return C?.Nickname || C?.Name || "\u73A9\u5BB6";
  }
  function getChatTime() {
    try {
      if (typeof ChatRoomCurrentTime === "function") return ChatRoomCurrentTime();
    } catch {
    }
    return (/* @__PURE__ */ new Date()).toTimeString().slice(0, 5);
  }
  function isChatLogScrolledToEnd(log = document.getElementById("TextAreaChatLog")) {
    if (!log) return false;
    if (typeof ElementIsScrolledToEnd === "function") {
      try {
        return ElementIsScrolledToEnd("TextAreaChatLog");
      } catch {
      }
    }
    return log.scrollHeight - log.scrollTop - log.clientHeight <= 1;
  }
  function scrollChatLogToEnd(log = document.getElementById("TextAreaChatLog")) {
    if (!log) return;
    if (typeof ElementScrollToEnd === "function") {
      try {
        ElementScrollToEnd("TextAreaChatLog");
      } catch {
      }
    }
    log.scrollTop = log.scrollHeight;
  }
  function runWithChatScrollAtEnd(callback) {
    const log = document.getElementById("TextAreaChatLog");
    if (!log) return callback();
    const isScrolledToEnd = isChatLogScrolledToEnd(log);
    try {
      return callback();
    } finally {
      if (isScrolledToEnd) scrollChatLogToEnd(log);
    }
  }
  function appendChatCard(card) {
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
  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
  }
  function formatKb(value) {
    return `${(value / 1024).toFixed(1)}KB`;
  }
  function getFileExtension(name) {
    const match = /\.([^.\\/]+)$/.exec(String(name || ""));
    return match ? `.${match[1]}` : "\u65E0\u6269\u5C55\u540D";
  }
  function sanitizeDownloadName(name) {
    return String(name || "file").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 180) || "file";
  }
  function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const parts = [];
    const block = 32768;
    for (let i = 0; i < bytes.length; i += block) {
      parts.push(String.fromCharCode(...bytes.subarray(i, i + block)));
    }
    return btoa(parts.join(""));
  }
  function getPngSize(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 33) return null;
    const signature = [137, 80, 78, 71, 13, 10, 26, 10];
    for (let i = 0; i < signature.length; i++) {
      if (bytes[i] !== signature[i]) return null;
    }
    if (String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]) !== "IHDR") {
      return null;
    }
    const width = (bytes[16] << 24 | bytes[17] << 16 | bytes[18] << 8 | bytes[19]) >>> 0;
    const height = (bytes[20] << 24 | bytes[21] << 16 | bytes[22] << 8 | bytes[23]) >>> 0;
    return { width, height };
  }

  // src/protocol.js
  function makeTransferId() {
    return (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).replace(/-/g, "").slice(0, 24);
  }
  function splitBase64(base64) {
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
  function buildChunkPayload(record, index) {
    const payload = {
      Tag: CONTENT,
      V: PROTO,
      MV: MOD_VERSION,
      ID: record.id,
      I: index,
      N: record.count,
      Total: record.total,
      Mark: `${index + 1}/${record.count}`,
      D: record.chunks[index]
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
  async function sendChunkedTransfer(record, actionText) {
    ServerSend("ChatRoomChat", {
      Type: "Action",
      Content: ACTION_PLACEHOLDER,
      Dictionary: [{ Tag: ACTION_PLACEHOLDER, Text: actionText }]
    });
    for (let i = 0; i < record.chunks.length; i++) {
      ServerSend("ChatRoomChat", {
        Type: "Hidden",
        Content: CONTENT,
        Dictionary: [buildChunkPayload(record, i)]
      });
      if (i + 1 < record.chunks.length) {
        await sleep(CHUNK_SEND_INTERVAL_MS);
      }
    }
  }
  function sendSingleTransfer(record, actionText) {
    if (!record || record.count !== 1 || !Array.isArray(record.chunks) || record.chunks.length !== 1) {
      throw new Error("Invalid single-packet transfer");
    }
    ServerSend("ChatRoomChat", {
      Type: "Action",
      Content: ACTION_PLACEHOLDER,
      Dictionary: [{ Tag: ACTION_PLACEHOLDER, Text: actionText }]
    });
    ServerSend("ChatRoomChat", {
      Type: "Hidden",
      Content: CONTENT,
      Dictionary: [buildChunkPayload(record, 0)]
    });
  }
  function isTransferId(value) {
    return typeof value === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(value);
  }
  function expectedChunkLength(total, index, count) {
    if (count === 1) return total;
    if (index < count - 1) return CHUNK_B64_CHARS;
    return total - CHUNK_B64_CHARS * (count - 1);
  }
  function isValidBoardSize(width, height) {
    return Number.isInteger(width) && Number.isInteger(height) && width >= MIN_BOARD_W && width <= MAX_BOARD_W && height >= MIN_BOARD_H && height <= MAX_BOARD_H;
  }
  function isValidEmojiSize(width, height) {
    return Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0 && width * height <= MAX_IMAGE_PIXELS;
  }
  function parseIncomingChunk(entry) {
    if (!entry) return null;
    const kind = entry.Kind == null ? "doodle" : entry.Kind;
    if (kind !== "doodle" && kind !== "file" && kind !== "voice" && kind !== "emoji") return null;
    if (entry.V !== PROTO || !isTransferId(entry.ID)) return null;
    const index = entry.I;
    const count = entry.N;
    const total = entry.Total;
    const maxTotal = kind === "doodle" ? MAX_B64_CHARS : kind === "voice" ? MAX_VOICE_B64_CHARS : kind === "emoji" ? EMOJI_MAX_B64_CHARS : MAX_FILE_B64_CHARS;
    if (!Number.isSafeInteger(index) || index < 0) return null;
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
      chunk: entry.D
    };
  }
  function isLegacySingleEntry(entry) {
    return !!entry && entry.V === PROTO && isValidBoardSize(entry.W, entry.H) && entry.M === "image/png" && typeof entry.D === "string" && entry.ID == null && entry.I == null && entry.N == null && entry.Total == null && entry.Mark == null;
  }

  // src/core/transfer-store.js
  var incomingTransfers = /* @__PURE__ */ new Map();
  var outgoingTransfers = /* @__PURE__ */ new Map();
  var completedTransfers = /* @__PURE__ */ new Set();
  function forgetOutgoingTransfer(transferId) {
    if (transferId) outgoingTransfers.delete(transferId);
  }
  function getTransferStats() {
    return {
      incoming: incomingTransfers.size,
      outgoing: outgoingTransfers.size
    };
  }

  // src/core/function-icons.js
  var FUNCTION_ICONS = Object.freeze([
    Object.freeze({ key: "emoji", label: "\u8868\u60C5\u5305" }),
    Object.freeze({ key: "bubble", label: "\u6C14\u6CE1" }),
    Object.freeze({ key: "doodle", label: "\u6D82\u9E26\u677F" }),
    Object.freeze({ key: "file", label: "\u6587\u4EF6\u4F20\u8F93" }),
    Object.freeze({ key: "voice", label: "\u8BED\u97F3" }),
    Object.freeze({ key: "redpacket", label: "\u7EA2\u5305" }),
    Object.freeze({ key: "scratchcard", label: "\u522E\u522E\u5361" }),
    Object.freeze({ key: "gift", label: "\u8D60\u9001\u793C\u7269" }),
    Object.freeze({ key: "receivedGift", label: "\u63A5\u6536\u793C\u7269" }),
    Object.freeze({ key: "share", label: "\u5206\u4EAB\u94FE\u63A5" })
  ]);
  var FUNCTION_ICON_KEYS = Object.freeze(FUNCTION_ICONS.map((item) => item.key));
  var FUNCTION_ICON_LABELS = Object.freeze(
    Object.fromEntries(FUNCTION_ICONS.map((item) => [item.key, item.label]))
  );
  var DEFAULT_FUNCTION_ICON_VISIBILITY = Object.freeze(
    Object.fromEntries(FUNCTION_ICONS.map((item) => [item.key, true]))
  );

  // src/core/settings.js
  var EXTENSION_SETTINGS_KEY = "FairyPost";
  var EMOJI_MAX_HEIGHT_MODES = Object.freeze({
    unlimited: 0,
    small: 64,
    medium: 128,
    large: 256
  });
  var DEFAULT_EMOJI_MAX_HEIGHT_MODE = "large";
  var DEFAULT_EMOJI_MAX_HEIGHT = EMOJI_MAX_HEIGHT_MODES[DEFAULT_EMOJI_MAX_HEIGHT_MODE];
  var DOODLE_SCALE_MODES = Object.freeze({
    original: 100,
    half: 50
  });
  var DEFAULT_DOODLE_SCALE_MODE = "original";
  var DEFAULT_DOODLE_SCALE_PERCENT = DOODLE_SCALE_MODES[DEFAULT_DOODLE_SCALE_MODE];
  var DEFAULT_CLEAR_HISTORY_ON_CLEAR = true;
  var SIZE_CONTROL_MODES = Object.freeze({
    simple: "simple",
    advanced: "advanced"
  });
  var DEFAULT_SIZE_CONTROL_MODE = SIZE_CONTROL_MODES.simple;
  var HISTORY_LIMIT_MODES = Object.freeze({
    unlimited: "unlimited",
    ten: "10",
    three: "3"
  });
  var DEFAULT_HISTORY_LIMIT_MODE = HISTORY_LIMIT_MODES.three;
  var PALETTE_MODES = Object.freeze({
    simple: "simple",
    advanced: "advanced"
  });
  var DEFAULT_PALETTE_MODE = PALETTE_MODES.simple;
  var UI_MODES = Object.freeze({
    embedded: "embedded",
    floating: "floating"
  });
  var DEFAULT_UI_MODE = USE_V2_UI ? UI_MODES.embedded : UI_MODES.floating;
  var settingsListeners = /* @__PURE__ */ new Set();
  function normalizePositiveHeight(value) {
    const height = Number(value);
    if (!Number.isSafeInteger(height) || height < 1) return null;
    return height;
  }
  function normalizePositivePercent(value) {
    const percent = Number(value);
    if (!Number.isSafeInteger(percent) || percent < 1) return null;
    return percent;
  }
  function deriveEmojiSetting(value) {
    if (value === 0 || value === "0") return { mode: "unlimited", value: 0 };
    const height = normalizePositiveHeight(value);
    if (height == null) {
      return { mode: DEFAULT_EMOJI_MAX_HEIGHT_MODE, value: DEFAULT_EMOJI_MAX_HEIGHT };
    }
    if (height === EMOJI_MAX_HEIGHT_MODES.small) return { mode: "small", value: height };
    if (height === EMOJI_MAX_HEIGHT_MODES.medium) return { mode: "medium", value: height };
    if (height === EMOJI_MAX_HEIGHT_MODES.large) return { mode: "large", value: height };
    return { mode: "custom", value: height };
  }
  function normalizeEmojiSetting(raw) {
    const source = raw && typeof raw === "object" ? raw : null;
    const mode = source?.emojiMaxHeightMode;
    if (mode === "custom") {
      const height = normalizePositiveHeight(source.emojiMaxHeight);
      if (height != null) return { mode: "custom", value: height };
    }
    if (mode === "unlimited") return { mode: "unlimited", value: 0 };
    if (mode === "small") return { mode: "small", value: EMOJI_MAX_HEIGHT_MODES.small };
    if (mode === "medium") return { mode: "medium", value: EMOJI_MAX_HEIGHT_MODES.medium };
    if (mode === "large") return { mode: "large", value: EMOJI_MAX_HEIGHT_MODES.large };
    return deriveEmojiSetting(source?.emojiMaxHeight);
  }
  function deriveDoodleSetting(value) {
    const percent = normalizePositivePercent(value);
    if (percent == null) {
      return { mode: DEFAULT_DOODLE_SCALE_MODE, value: DEFAULT_DOODLE_SCALE_PERCENT };
    }
    if (percent === DOODLE_SCALE_MODES.original) return { mode: "original", value: percent };
    if (percent === DOODLE_SCALE_MODES.half) return { mode: "half", value: percent };
    return { mode: "custom", value: percent };
  }
  function normalizeDoodleSetting(raw) {
    const source = raw && typeof raw === "object" ? raw : null;
    const mode = source?.doodleScaleMode;
    if (mode === "custom") {
      const percent = normalizePositivePercent(source.doodleScalePercent);
      if (percent != null) return { mode: "custom", value: percent };
    }
    if (mode === "original") return { mode: "original", value: DOODLE_SCALE_MODES.original };
    if (mode === "half") return { mode: "half", value: DOODLE_SCALE_MODES.half };
    return deriveDoodleSetting(source?.doodleScalePercent);
  }
  function normalizeFunctionIcons(value) {
    const source = value && typeof value === "object" ? value : null;
    const result = {};
    for (const key of FUNCTION_ICON_KEYS) {
      result[key] = typeof source?.[key] === "boolean" ? source[key] : DEFAULT_FUNCTION_ICON_VISIBILITY[key];
    }
    return result;
  }
  function normalizeClearHistoryOnClear(value) {
    return typeof value === "boolean" ? value : DEFAULT_CLEAR_HISTORY_ON_CLEAR;
  }
  function normalizeSizeControlMode(value) {
    return value === SIZE_CONTROL_MODES.advanced ? SIZE_CONTROL_MODES.advanced : DEFAULT_SIZE_CONTROL_MODE;
  }
  function normalizeHistoryLimitMode(value) {
    if (value === HISTORY_LIMIT_MODES.unlimited || value === HISTORY_LIMIT_MODES.ten || value === HISTORY_LIMIT_MODES.three) {
      return value;
    }
    return DEFAULT_HISTORY_LIMIT_MODE;
  }
  function normalizeUiMode(value) {
    if (value === UI_MODES.embedded || value === UI_MODES.floating) return value;
    return DEFAULT_UI_MODE;
  }
  function normalizePaletteMode(value) {
    if (value === PALETTE_MODES.simple || value === PALETTE_MODES.advanced) return value;
    return DEFAULT_PALETTE_MODE;
  }
  function getRawSettings() {
    const raw = window.Player?.ExtensionSettings?.[EXTENSION_SETTINGS_KEY];
    return raw && typeof raw === "object" ? raw : null;
  }
  function notifySettings(settings) {
    for (const listener of settingsListeners) {
      try {
        listener(settings);
      } catch (error) {
        console.warn("[FairyPost] settings listener failed", error);
      }
    }
  }
  function writeSettings(next) {
    const player = window.Player;
    if (!player) return null;
    if (!player.ExtensionSettings || typeof player.ExtensionSettings !== "object") {
      player.ExtensionSettings = {};
    }
    player.ExtensionSettings[EXTENSION_SETTINGS_KEY] = next;
    try {
      if (typeof window.ServerPlayerExtensionSettingsSync === "function") {
        window.ServerPlayerExtensionSettingsSync(EXTENSION_SETTINGS_KEY);
      }
    } catch (error) {
      console.warn("[FairyPost] extension settings sync failed", error);
    }
    const result = getFairyPostSettings();
    notifySettings(result);
    return result;
  }
  function getFairyPostSettings() {
    const raw = getRawSettings();
    const emoji = normalizeEmojiSetting(raw);
    const doodle = normalizeDoodleSetting(raw);
    return {
      emojiMaxHeightMode: emoji.mode,
      emojiMaxHeight: emoji.value,
      doodleScaleMode: doodle.mode,
      doodleScalePercent: doodle.value,
      functionIcons: normalizeFunctionIcons(raw?.functionIcons),
      clearHistoryOnClear: normalizeClearHistoryOnClear(raw?.clearHistoryOnClear),
      sizeControlMode: normalizeSizeControlMode(raw?.sizeControlMode),
      historyLimitMode: normalizeHistoryLimitMode(raw?.historyLimitMode),
      paletteMode: normalizePaletteMode(raw?.paletteMode),
      defaultUiMode: normalizeUiMode(raw?.defaultUiMode)
    };
  }
  function getEmojiMaxHeight() {
    return getFairyPostSettings().emojiMaxHeight;
  }
  function getDoodleScalePercent() {
    return getFairyPostSettings().doodleScalePercent;
  }
  function getClearHistoryOnClear() {
    return getFairyPostSettings().clearHistoryOnClear;
  }
  function getSizeControlMode() {
    return getFairyPostSettings().sizeControlMode;
  }
  function getHistoryLimitMode() {
    return getFairyPostSettings().historyLimitMode;
  }
  function getHistoryStepLimit() {
    const mode = getHistoryLimitMode();
    return mode === HISTORY_LIMIT_MODES.unlimited ? null : Number(mode);
  }
  function getDefaultUiMode() {
    return getFairyPostSettings().defaultUiMode;
  }
  function getPaletteMode() {
    return getFairyPostSettings().paletteMode;
  }
  function updateFairyPostEmojiMaxHeight(mode, customValue) {
    const normalized = normalizeEmojiSetting({
      emojiMaxHeightMode: mode,
      emojiMaxHeight: customValue
    });
    if (mode === "custom" ? normalized.mode !== "custom" : normalized.mode !== mode) return null;
    return writeSettings({
      ...getRawSettings(),
      emojiMaxHeightMode: normalized.mode,
      emojiMaxHeight: normalized.value
    });
  }
  function updateFairyPostDoodleScale(mode, customValue) {
    const normalized = normalizeDoodleSetting({
      doodleScaleMode: mode,
      doodleScalePercent: customValue
    });
    if (mode === "custom" ? normalized.mode !== "custom" : normalized.mode !== mode) return null;
    return writeSettings({
      ...getRawSettings(),
      doodleScaleMode: normalized.mode,
      doodleScalePercent: normalized.value
    });
  }
  function updateFairyPostFunctionIcon(key, visible) {
    if (!FUNCTION_ICON_KEYS.includes(key) || typeof visible !== "boolean") return null;
    const raw = getRawSettings();
    const current = normalizeFunctionIcons(raw?.functionIcons);
    const source = raw?.functionIcons && typeof raw.functionIcons === "object" ? raw.functionIcons : {};
    return writeSettings({
      ...raw,
      functionIcons: {
        ...source,
        ...current,
        [key]: visible
      }
    });
  }
  function updateFairyPostClearHistoryOnClear(value) {
    if (typeof value !== "boolean") return null;
    return writeSettings({
      ...getRawSettings(),
      clearHistoryOnClear: value
    });
  }
  function updateFairyPostSizeControlMode(mode) {
    if (mode !== SIZE_CONTROL_MODES.simple && mode !== SIZE_CONTROL_MODES.advanced) return null;
    return writeSettings({
      ...getRawSettings(),
      sizeControlMode: mode
    });
  }
  function updateFairyPostHistoryLimitMode(mode) {
    if (mode !== HISTORY_LIMIT_MODES.unlimited && mode !== HISTORY_LIMIT_MODES.ten && mode !== HISTORY_LIMIT_MODES.three) {
      return null;
    }
    return writeSettings({
      ...getRawSettings(),
      historyLimitMode: mode
    });
  }
  function updateFairyPostDefaultUiMode(mode) {
    if (mode !== UI_MODES.embedded && mode !== UI_MODES.floating) return null;
    return writeSettings({
      ...getRawSettings(),
      defaultUiMode: mode
    });
  }
  function updateFairyPostPaletteMode(mode) {
    if (mode !== PALETTE_MODES.simple && mode !== PALETTE_MODES.advanced) return null;
    return writeSettings({
      ...getRawSettings(),
      paletteMode: mode
    });
  }
  function resetFairyPostSettings() {
    return writeSettings({});
  }
  function subscribeFairyPostSettings(listener) {
    if (typeof listener !== "function") return () => {
    };
    settingsListeners.add(listener);
    return () => settingsListeners.delete(listener);
  }

  // src/ui/media.js
  var mediaCards = /* @__PURE__ */ new Set();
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
  function registerMediaEntry(entry) {
    entry.createdAt = Date.now();
    entry.cleared = false;
    mediaCards.add(entry);
    return entry;
  }
  function clearMediaEntry(entry) {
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
  function clearOldMedia(maxAgeMs) {
    const now = Date.now();
    for (const entry of [...mediaCards]) {
      if (!entry.card?.isConnected) {
        clearMediaEntry(entry);
      } else if (now - entry.createdAt > maxAgeMs) {
        clearMediaEntry(entry);
      }
    }
  }
  function getMediaCardCount() {
    return mediaCards.size;
  }
  function clearMediaCardRegistry() {
    mediaCards.clear();
  }
  function renderDoodleImage(base64, sender, width, height, transferId = null, options = {}) {
    const log = document.getElementById("TextAreaChatLog");
    if (!log) return;
    const isEmoji = options.kind === "emoji";
    const imageWidth = isEmoji ? Number(width) > 0 ? Number(width) : DEFAULT_BOARD_W : isValidBoardSize(width, height) ? width : DEFAULT_BOARD_W;
    const imageHeight = isEmoji ? Number(height) > 0 ? Number(height) : DEFAULT_BOARD_H : isValidBoardSize(width, height) ? height : DEFAULT_BOARD_H;
    const mime = isEmoji ? options.mime || "image/png" : "image/png";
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
    image.alt = `${getNickname(sender)}${isEmoji ? "\u7684\u8868\u60C5\u5305" : "\u7684\u6D82\u9E26"}`;
    image.decoding = "async";
    image.loading = "eager";
    image.style.cssText = isEmoji ? "display:block;width:auto;max-width:100%;height:auto;object-fit:contain;background:#fff;border-radius:0.0625rem;" : "display:block;height:auto;background:#fff;border-radius:0.0625rem;";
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
    clearButton.textContent = "\u6E05\u9664";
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
        placeholder.textContent = isEmoji ? "\u8BE5\u8868\u60C5\u5305\u5DF2\u88AB\u6E05\u9664" : "\u8BE5\u56FE\u7247\u5DF2\u88AB\u6E05\u9664";
        card.append(placeholder);
      }
    });
    clearButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      clearMediaEntry(entry);
    });
  }
  function renderEmojiImage(base64, sender, mime, width, height, transferId = null) {
    renderDoodleImage(base64, sender, width, height, transferId, { kind: "emoji", mime });
  }
  function renderFileCard(base64, transfer) {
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
    icon.textContent = "\u{1F4C4}";
    const info = document.createElement("div");
    info.className = "fairy-post-file-info";
    const name = document.createElement("div");
    name.className = "fairy-post-file-card-name";
    name.textContent = transfer.name || "\u672A\u547D\u540D\u6587\u4EF6";
    const meta = document.createElement("div");
    meta.className = "fairy-post-file-card-meta";
    meta.textContent = `\u6269\u5C55\u540D ${getFileExtension(transfer.name)} \xB7 ${formatFileSize(bytes.length)}`;
    const download = document.createElement("button");
    download.type = "button";
    download.className = "fairy-post-file-download";
    download.textContent = "\u4E0B\u8F7D";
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
        setTimeout(() => URL.revokeObjectURL(url), 5e3);
      } catch (error) {
        console.warn("[FairyPost] download failed", error);
      }
    });
    const clearButton = document.createElement("button");
    clearButton.type = "button";
    clearButton.className = "fairy-post-media-clear fairy-post-file-clear";
    clearButton.textContent = "\u6E05\u9664";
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
        placeholder.textContent = "\u8BE5\u6587\u4EF6\u5DF2\u88AB\u6E05\u9664";
        card.append(placeholder);
      }
    });
    clearButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      clearMediaEntry(entry);
    });
  }

  // src/gift/base.js
  var GIFT_CLOSE_SELECTOR = "[data-gift-close]";
  var GIFT_ACTION_SELECTOR = "[data-gift-action]";
  var GIFT_REJECT_SELECTOR = "[data-gift-reject]";
  var GIFT_ACCEPT_SELECTOR = "[data-gift-accept]";
  var GIFT_ROW_ATTR = "data-gift-id";
  var giftState = {
    giftPanelCloseOthers: null,
    pendingGiftDeliveries: /* @__PURE__ */ new Map(),
    pendingBeepGiftReceives: /* @__PURE__ */ new Map(),
    onlineFriendWaiters: [],
    onlineFriendRequestInFlight: false,
    onlineFriendRequestTimer: null,
    giftSending: false,
    assetByNameCache: null,
    assetByNameSignature: "",
    giftPanel: null,
    receivedGiftPanel: null,
    giftPicker: null,
    giftConfirm: null,
    receivedGifts: [],
    giftDraft: {
      target: null,
      item: null,
      status: "",
      targetSource: null
    },
    giftPanelHiddenByPicker: false,
    giftPickerAnchor: "send",
    giftPickerLayout: "list",
    giftPickerContext: null,
    giftConfirmContext: null,
    giftPickerMode: null
  };
  function setGiftPanelCloseOthers(callback) {
    giftState.giftPanelCloseOthers = typeof callback === "function" ? callback : null;
  }
  function closeOtherPanelsForGift() {
    try {
      giftState.giftPanelCloseOthers?.();
    } catch {
    }
  }
  function selfMemberNumber() {
    return Number(window.Player?.MemberNumber) || 0;
  }
  function makeGiftId() {
    return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
  function positiveCapacity(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0) return 0;
    return Math.floor(number);
  }
  function getWardrobeCapacity() {
    const sizes = [];
    try {
      if (typeof WardrobeSize !== "undefined") sizes.push(positiveCapacity(WardrobeSize));
    } catch {
    }
    try {
      if (typeof window.WardrobeSize !== "undefined") {
        sizes.push(positiveCapacity(window.WardrobeSize));
      }
    } catch {
    }
    if (Array.isArray(window.Player?.Wardrobe)) {
      sizes.push(positiveCapacity(window.Player.Wardrobe.length));
    }
    return Math.max(24, ...sizes);
  }
  function getCraftingCapacity() {
    const sizes = [];
    try {
      if (typeof CraftingSlotMax !== "undefined") sizes.push(positiveCapacity(CraftingSlotMax));
    } catch {
    }
    try {
      if (typeof window.CraftingSlotMax !== "undefined") {
        sizes.push(positiveCapacity(window.CraftingSlotMax));
      }
    } catch {
    }
    if (Array.isArray(window.Player?.Crafting)) {
      sizes.push(positiveCapacity(window.Player.Crafting.length));
    }
    return Math.max(200, ...sizes);
  }
  function cloneJson(value) {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return null;
    }
  }

  // src/gift/transport.js
  function sendGiftChatNotice(text) {
    try {
      if (typeof window.ChatRoomSendLocal === "function") {
        window.ChatRoomSendLocal(String(text));
      }
    } catch (error) {
      console.warn("[FairyPost] gift delivery notice failed", error);
    }
  }
  function completeGiftDelivery(giftId, member) {
    const id = typeof giftId === "string" ? giftId.trim() : "";
    const targetMember = Number(member) || 0;
    if (!id || !targetMember) return false;
    const pending = giftState.pendingGiftDeliveries.get(id);
    if (!pending || pending.targetMemberNumber !== targetMember) return false;
    clearTimeout(pending.timer);
    giftState.pendingGiftDeliveries.delete(id);
    sendGiftChatNotice(`${pending.targetName}#${pending.targetMemberNumber} \u5DF2\u6536\u5230\u4F60\u7684\u793C\u7269`);
    return true;
  }
  function trackGiftDelivery(giftId, target) {
    const member = Number(target?.MemberNumber) || 0;
    if (!giftId || !member) return;
    const previous = giftState.pendingGiftDeliveries.get(giftId);
    if (previous) clearTimeout(previous.timer);
    const targetName = getNickname(target);
    const timer = window.setTimeout(() => {
      const pending = giftState.pendingGiftDeliveries.get(giftId);
      if (!pending) return;
      giftState.pendingGiftDeliveries.delete(giftId);
      sendGiftChatNotice(
        `${pending.targetName}#${pending.targetMemberNumber} \u672A\u6536\u5230\u4F60\u7684\u793C\u7269\uFF0C\u53EF\u80FD\u662F\u63D2\u4EF6\u7248\u672C\u4E0D\u517C\u5BB9\u6216\u7F51\u7EDC\u6CE2\u52A8`
      );
    }, GIFT_DELIVERY_TIMEOUT_MS);
    giftState.pendingGiftDeliveries.set(giftId, {
      targetName,
      targetMemberNumber: member,
      timer
    });
  }
  function parseGiftBeepMessage(message) {
    if (typeof message !== "string" || !message) return null;
    try {
      const value = JSON.parse(message);
      return value && typeof value === "object" && !Array.isArray(value) ? value : null;
    } catch {
      return null;
    }
  }
  function isGiftBeepVersionCompatible(value) {
    const current = /^(\d+)\.(\d+)\.(\d+)/.exec(String(MOD_VERSION || ""));
    const version = /^(\d+)\.(\d+)\.(\d+)/.exec(String(value || ""));
    return Boolean(current && version && current[1] === version[1] && current[2] === version[2]);
  }
  function sendGiftAck(member, giftId, transport = "chat") {
    const target = Number(member) || 0;
    const id = typeof giftId === "string" ? giftId.trim() : "";
    if (!target || !id) return;
    if (transport === "beep") {
      try {
        window.ServerSend("AccountBeep", {
          MemberNumber: target,
          BeepType: GIFT_ACK_BEEP_TYPE,
          IsSecret: true,
          Message: JSON.stringify({
            V: PROTO,
            MV: MOD_VERSION,
            ID: id,
            K: "delivered"
          })
        });
      } catch (error) {
        console.warn("[FairyPost] gift beep ack failed", error);
      }
      return;
    }
    try {
      window.ServerSend("ChatRoomChat", {
        Type: "Hidden",
        Content: GIFT_ACK_CONTENT,
        Target: target,
        Dictionary: [{
          Tag: GIFT_ACK_CONTENT,
          V: PROTO,
          MV: MOD_VERSION,
          ID: id,
          To: target,
          K: "delivered"
        }]
      });
    } catch (error) {
      console.warn("[FairyPost] gift ack failed", error);
    }
  }
  function handleGiftAckPacket(data, sender) {
    if (!data || data.Content !== GIFT_ACK_CONTENT) return false;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === GIFT_ACK_CONTENT) : null;
    if (!entry || entry.V !== PROTO) return true;
    const member = Number(sender?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber()) return true;
    if (entry.To != null && Number(entry.To) !== selfMemberNumber()) return true;
    const giftId = typeof entry.ID === "string" ? entry.ID.trim() : "";
    if (!giftId) return true;
    completeGiftDelivery(giftId, member);
    return true;
  }
  function handleGiftBeepAck(data) {
    const member = Number(data?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber()) return;
    const message = parseGiftBeepMessage(data.Message);
    if (!message || Number(message.V) !== PROTO || !isGiftBeepVersionCompatible(message.MV)) return;
    if (message.K != null && message.K !== "delivered") return;
    const giftId = typeof message.ID === "string" ? message.ID.trim() : "";
    if (!giftId) return;
    completeGiftDelivery(giftId, member);
  }
  function normalizeOnlineFriends(result) {
    if (!Array.isArray(result)) return [];
    const self = selfMemberNumber();
    const friendNames = window.Player?.FriendNames;
    const friends = /* @__PURE__ */ new Map();
    for (const entry of result) {
      const member = Number(entry?.MemberNumber) || 0;
      if (!member || member === self) continue;
      const fallback = typeof friendNames?.get === "function" ? friendNames.get(member) : "";
      const name = String(entry?.MemberName || fallback || `#${member}`);
      friends.set(member, {
        MemberNumber: member,
        Nickname: name,
        Name: name,
        IsOnline: true
      });
    }
    return [...friends.values()].sort((a, b) => a.Nickname.localeCompare(b.Nickname));
  }
  function finishOnlineFriendRequest(friends, error = null) {
    if (giftState.onlineFriendRequestTimer) {
      clearTimeout(giftState.onlineFriendRequestTimer);
      giftState.onlineFriendRequestTimer = null;
    }
    giftState.onlineFriendRequestInFlight = false;
    const waiters = giftState.onlineFriendWaiters.splice(0);
    for (const waiter of waiters) {
      if (error) waiter.reject(error);
      else waiter.resolve(friends);
    }
  }
  function handleGiftAccountQueryResult(data) {
    if (!data || data.Query !== "OnlineFriends") return false;
    if (!giftState.onlineFriendRequestInFlight) return true;
    if (!Array.isArray(data.Result)) {
      finishOnlineFriendRequest([], new Error("Invalid online friend result"));
      return true;
    }
    finishOnlineFriendRequest(normalizeOnlineFriends(data.Result));
    return true;
  }
  function requestOnlineFriends() {
    return new Promise((resolve, reject) => {
      giftState.onlineFriendWaiters.push({ resolve, reject });
      if (giftState.onlineFriendRequestInFlight) return;
      giftState.onlineFriendRequestInFlight = true;
      giftState.onlineFriendRequestTimer = window.setTimeout(() => {
        finishOnlineFriendRequest([], new Error("Online friend query timed out"));
      }, GIFT_BEEP_QUERY_TIMEOUT_MS);
      try {
        if (typeof window.ServerSend !== "function") {
          throw new Error("ServerSend is unavailable");
        }
        window.ServerSend("AccountQuery", { Query: "OnlineFriends" });
      } catch (error) {
        finishOnlineFriendRequest([], error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  // src/gift/payload.js
  function compressGiftPayload(payload) {
    const json = JSON.stringify(payload);
    try {
      if (window.LZString && typeof window.LZString.compressToBase64 === "function") {
        return window.LZString.compressToBase64(json);
      }
    } catch {
    }
    return btoa(unescape(encodeURIComponent(json)));
  }
  function decompressGiftPayload(value) {
    if (typeof value !== "string" || !value || value.length > MAX_GIFT_B64_CHARS) return null;
    try {
      const json = window.LZString && typeof window.LZString.decompressFromBase64 === "function" ? window.LZString.decompressFromBase64(value) : decodeURIComponent(escape(atob(value)));
      if (typeof json !== "string" || !json) return null;
      return JSON.parse(json);
    } catch {
      return null;
    }
  }
  function validGiftPayload(payload) {
    if (!payload || typeof payload !== "object") return false;
    if (payload.Kind !== "outfit" && payload.Kind !== "craft") return false;
    if (typeof payload.Name !== "string" || !payload.Name.trim() || payload.Name.length > 80) return false;
    if (payload.Kind === "outfit") {
      if (!Array.isArray(payload.Data) || payload.Data.length < 1 || payload.Data.length > 100) return false;
      for (const item of payload.Data) {
        if (!item || typeof item !== "object") return false;
        if (typeof item.Group !== "string" || typeof item.Name !== "string") return false;
        if (item.Group.length > 40 || item.Name.length > 80) return false;
      }
      return true;
    }
    return Boolean(
      payload.Data && typeof payload.Data === "object" && typeof payload.Data.Item === "string" && typeof payload.Data.Name === "string" && payload.Data.Item.length <= 80 && payload.Data.Name.length <= 80
    );
  }

  // src/gift/preview.js
  function previewPathsForAsset(asset, fallbackGroup, fallbackName) {
    const paths = [];
    if (!asset) {
      paths.push(`Assets/Female3DCG/${fallbackGroup}/Preview/${fallbackName}.png`);
      return paths;
    }
    let base = "";
    try {
      base = typeof window.AssetGetPreviewPath === "function" ? window.AssetGetPreviewPath(asset) : `Assets/Female3DCG/${asset.DynamicGroupName || fallbackGroup}/Preview`;
    } catch {
      base = `Assets/Female3DCG/${asset.DynamicGroupName || fallbackGroup}/Preview`;
    }
    let dynamic = "";
    try {
      dynamic = typeof asset.DynamicPreviewImage === "function" ? asset.DynamicPreviewImage(window.Player) || "" : "";
    } catch {
    }
    if (dynamic) paths.push(`${base}/${asset.Name}${dynamic}.png`);
    paths.push(`${base}/${asset.Name}.png`);
    return [...new Set(paths)];
  }
  function findAssetByName(name) {
    try {
      const groups = window.AssetGroup || [];
      const assetMapSize = window.AssetMap?.size || 0;
      const signature = `${groups.length}:${groups.reduce((sum, group) => sum + (group?.Asset?.length || 0), 0)}:${assetMapSize}`;
      if (!giftState.assetByNameCache || signature !== giftState.assetByNameSignature) {
        giftState.assetByNameCache = /* @__PURE__ */ new Map();
        giftState.assetByNameSignature = signature;
        for (const group of groups) {
          for (const asset of group.Asset || []) {
            if (asset?.Name && !giftState.assetByNameCache.has(asset.Name)) {
              giftState.assetByNameCache.set(asset.Name, asset);
            }
          }
        }
        if (window.AssetMap) {
          for (const asset of window.AssetMap.values()) {
            if (asset?.Name && !giftState.assetByNameCache.has(asset.Name)) {
              giftState.assetByNameCache.set(asset.Name, asset);
            }
          }
        }
      }
      return giftState.assetByNameCache.get(name) || null;
    } catch {
    }
    return null;
  }
  function getCraftPreviewPaths(craft) {
    const name = String(craft?.Item || "");
    const asset = findAssetByName(name);
    return previewPathsForAsset(asset, "ItemMisc", name || "Unknown");
  }
  function loadImage(src) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }
  async function loadImageFromCandidates(paths) {
    for (const path of paths) {
      const image = await loadImage(path);
      if (image) return image;
    }
    return null;
  }
  async function drawOutfitPreview(canvas, outfit) {
    const width = 144;
    const height = 144;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      const icon = canvas.closest(".fairy-post-gift-preview-icon");
      canvas.remove();
      if (icon) showGiftNoPreview(icon);
      return;
    }
    ctx.clearRect(0, 0, width, height);
    const cloth = Array.isArray(outfit) ? outfit.filter((entry) => entry && entry.Name && String(entry.Group || "").startsWith("Cloth")) : [];
    const sources = cloth.slice(0, 2).map((entry) => {
      const asset = window.AssetGet?.("Female3DCG", "Cloth", entry.Name) || findAssetByName(entry.Name);
      return previewPathsForAsset(asset, "Cloth", entry.Name);
    });
    const images = (await Promise.all(sources.map(loadImageFromCandidates))).filter(Boolean);
    if (!images.length) {
      const icon = canvas.closest(".fairy-post-gift-preview-icon");
      canvas.remove();
      if (icon) showGiftNoPreview(icon);
      return;
    }
    const columns = images.length;
    const cell = images.length === 1 ? 126 : Math.floor((144 - 12 - (columns - 1) * 4) / columns);
    const gap = 4;
    const rows = Math.ceil(images.length / columns);
    const totalWidth = columns * cell + (columns - 1) * gap;
    const totalHeight = rows * cell + (rows - 1) * gap;
    const startX = (width - totalWidth) / 2;
    const startY = (height - totalHeight) / 2;
    for (let i = 0; i < images.length; i++) {
      const image = images[i];
      const x = startX + i % columns * (cell + gap);
      const y = startY + Math.floor(i / columns) * (cell + gap);
      const ratio = Math.min(cell / image.width, cell / image.height);
      const drawW = image.width * ratio;
      const drawH = image.height * ratio;
      ctx.drawImage(image, x + (cell - drawW) / 2, y + (cell - drawH) / 2, drawW, drawH);
    }
  }
  function renderTargetPreview(container, character) {
    if (!container) return;
    container.replaceChildren();
    const card = document.createElement("div");
    card.className = "fairy-post-gift-preview";
    const icon = document.createElement("div");
    icon.className = "fairy-post-gift-preview-icon fairy-post-gift-target-icon";
    icon.innerHTML = `<svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true">
		<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/>
		<path d="M4.5 20c.8-4 3.3-6 7.5-6s6.7 2 7.5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
	</svg>`;
    const name = document.createElement("div");
    name.className = "fairy-post-gift-preview-name";
    name.textContent = character ? getNickname(character) : "\u672A\u9009\u62E9";
    card.append(icon, name);
    container.appendChild(card);
  }
  function renderItemPreview(container, item) {
    if (!container) return;
    container.replaceChildren();
    const card = document.createElement("div");
    card.className = "fairy-post-gift-preview";
    const icon = document.createElement("div");
    icon.className = "fairy-post-gift-preview-icon";
    const name = document.createElement("div");
    name.className = "fairy-post-gift-preview-name";
    if (!item) {
      showGiftNoPreview(icon);
      name.textContent = "\u672A\u9009\u62E9";
    } else if (item.kind === "none") {
      showGiftNoPreview(icon);
      name.textContent = item.name || "";
    } else {
      name.textContent = item.name || (item.kind === "outfit" ? "\u672A\u547D\u540D\u5957\u88C5" : "\u672A\u547D\u540D\u7269\u54C1");
      if (item.kind === "outfit") {
        const canvas = document.createElement("canvas");
        canvas.className = "fairy-post-gift-outfit-canvas";
        icon.appendChild(canvas);
        drawOutfitPreview(canvas, item.data);
      } else {
        const img = document.createElement("img");
        img.className = "fairy-post-gift-item-image";
        img.alt = "";
        const paths = getCraftPreviewPaths(item.data);
        let pathIndex = 0;
        const tryNext = () => {
          if (pathIndex >= paths.length) {
            showGiftNoPreview(icon);
            return;
          }
          img.src = paths[pathIndex++];
        };
        img.addEventListener("error", tryNext);
        tryNext();
        icon.appendChild(img);
      }
    }
    card.append(icon, name);
    container.appendChild(card);
  }
  function showGiftNoPreview(icon) {
    icon.replaceChildren();
    icon.classList.add("is-empty");
    icon.textContent = "\u6682\u65E0\u9884\u89C8";
  }

  // src/peer/icon.js
  function makeFolderIcon(incompatible, scale = 1) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext("2d");
      if (!ctx) return "";
      ctx.clearRect(0, 0, 64, 64);
      if (scale !== 1) {
        ctx.translate(32, 32);
        ctx.scale(scale, scale);
        ctx.translate(-32, -32);
      }
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(6, 18);
      ctx.lineTo(22, 18);
      ctx.lineTo(28, 24);
      ctx.lineTo(58, 24);
      ctx.lineTo(58, 52);
      ctx.lineTo(6, 52);
      ctx.closePath();
      const accent = incompatible ? "#ff6b6b" : "#e6ecff";
      const divider = incompatible ? "rgba(255, 107, 107, 0.55)" : "rgba(230, 236, 255, 0.55)";
      const plus = incompatible ? "#ff4d4d" : "#5b9dff";
      ctx.fillStyle = incompatible ? "rgba(64, 18, 24, 0.94)" : "rgba(28, 28, 36, 0.94)";
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, 29);
      ctx.lineTo(58, 29);
      ctx.strokeStyle = divider;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(32, 34);
      ctx.lineTo(32, 46);
      ctx.moveTo(26, 40);
      ctx.lineTo(38, 40);
      ctx.strokeStyle = plus;
      ctx.lineWidth = 3;
      ctx.stroke();
      return canvas.toDataURL("image/png");
    } catch {
      return "";
    }
  }
  var FOLDER_ICON = typeof document !== "undefined" ? makeFolderIcon(false) : "";
  var FOLDER_ICON_INCOMPATIBLE = typeof document !== "undefined" ? makeFolderIcon(true) : "";
  var FOLDER_MENU_ICON = typeof document !== "undefined" ? makeFolderIcon(false, 0.72) : "";

  // src/peer/presence.js
  var PRESENCE_CONTENT = "FairyPostPresence";
  var presenceState = {
    presence: /* @__PURE__ */ new Map(),
    iconRects: [],
    lastIconAt: /* @__PURE__ */ new Map(),
    drawnPeers: /* @__PURE__ */ new Set(),
    peerTooltip: null,
    peerStatusDraws: 0,
    peerDrawStats: { status: 0, errors: 0 }
  };
  var FOLDER_X = 260;
  var FOLDER_Y = 5;
  var FOLDER_SIZE = 35;
  var initialPresenceTimer = null;
  function selfMemberNumber2() {
    return Number(window.Player?.MemberNumber) || 0;
  }
  function isInRoom() {
    return Boolean(window.ChatRoomData);
  }
  function isChatRoom() {
    return Boolean(window.ChatRoomData) && Boolean(document.getElementById("TextAreaChatLog"));
  }
  function iconsVisible() {
    const value = typeof window.ChatRoomHideIconState !== "undefined" ? window.ChatRoomHideIconState : 0;
    return typeof value !== "number" || value === 0;
  }
  function cleanVersion(value) {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, 20);
  }
  function parseVersion(value) {
    const match = /^(\d+)\.(\d+)\.(\d+)/.exec(String(value || ""));
    if (!match) return null;
    return {
      major: Number(match[1]),
      minor: Number(match[2]),
      patch: Number(match[3])
    };
  }
  var SELF_VERSION = parseVersion(MOD_VERSION);
  function isCompatibleVersion(value) {
    const peer = parseVersion(value);
    if (!peer || !SELF_VERSION) return false;
    return peer.major === SELF_VERSION.major && peer.minor === SELF_VERSION.minor;
  }
  function markPeer(memberNumber, version) {
    const member = Number(memberNumber) || 0;
    if (!member || member === selfMemberNumber2()) return;
    const previous = presenceState.presence.get(member);
    presenceState.presence.set(member, {
      version: cleanVersion(version) || previous?.version || ""
    });
  }
  function sendPresence(target = 0) {
    if (!isInRoom() || typeof window.ServerSend !== "function") return;
    const entry = {
      Tag: PRESENCE_CONTENT,
      K: "hello",
      V: MOD_VERSION,
      MV: MOD_VERSION
    };
    const message = {
      Type: "Hidden",
      Content: PRESENCE_CONTENT,
      Dictionary: [entry]
    };
    if (target) {
      entry.To = target;
      message.Target = target;
    }
    try {
      window.ServerSend("ChatRoomChat", message);
    } catch (error) {
      console.warn("[FairyPost] presence send failed", error);
    }
  }
  function announcePresence() {
    if (!isInRoom()) return;
    sendPresence();
  }
  function handlePresence(data, sender) {
    if (!data || data.Content !== PRESENCE_CONTENT) return false;
    const member = Number(sender?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber2()) return true;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === PRESENCE_CONTENT) : null;
    if (!entry || entry.K !== "hello") return true;
    markPeer(member, entry.V);
    return true;
  }
  function ensureTooltip() {
    let element = document.getElementById("fairy-post-peer-tooltip");
    if (!element) {
      element = document.createElement("div");
      element.id = "fairy-post-peer-tooltip";
      element.className = "fairy-post-peer-tooltip";
      element.hidden = true;
      document.body.appendChild(element);
    }
    presenceState.peerTooltip = element;
    return element;
  }
  function hidePeerTooltip() {
    const element = presenceState.peerTooltip || document.getElementById("fairy-post-peer-tooltip");
    if (element) element.hidden = true;
  }
  function updatePeerTooltip() {
    const element = ensureTooltip();
    const canvas = (typeof window.MainCanvas !== "undefined" ? window.MainCanvas : null)?.canvas ?? document.getElementById("MainCanvas");
    if (!presenceState.iconRects.length || !isChatRoom() || !canvas) {
      element.hidden = true;
      return;
    }
    const mouseX = Number(window.MouseX);
    const mouseY = Number(window.MouseY);
    if (!Number.isFinite(mouseX) || !Number.isFinite(mouseY)) {
      element.hidden = true;
      return;
    }
    const hit = presenceState.iconRects.find((rect) => mouseX >= rect.x && mouseX <= rect.x + rect.size && mouseY >= rect.y && mouseY <= rect.y + rect.size);
    if (!hit) {
      element.hidden = true;
      return;
    }
    element.replaceChildren();
    const label = document.createElement("div");
    label.textContent = hit.version ? `FairyPost v${hit.version}` : "FairyPost";
    element.appendChild(label);
    if (hit.incompatible) {
      const warning = document.createElement("div");
      warning.className = "fairy-post-peer-tooltip-warning";
      warning.textContent = "\u4E0E\u4F60\u7684\u7248\u672C\u4E0D\u517C\u5BB9";
      element.appendChild(warning);
    }
    element.hidden = false;
    const bounds = canvas.getBoundingClientRect();
    const scaleX = bounds.width / (canvas.width || 2e3);
    const scaleY = bounds.height / (canvas.height || 1e3);
    const pageX = bounds.left + mouseX * scaleX;
    const pageY = bounds.top + mouseY * scaleY;
    const edge = uiPx(8);
    const left = Math.min(pageX + uiPx(12), window.innerWidth - element.offsetWidth - edge);
    const top = Math.min(pageY + uiPx(16), window.innerHeight - element.offsetHeight - edge);
    element.style.left = `${Math.max(uiPx(4), left)}px`;
    element.style.top = `${Math.max(uiPx(4), top)}px`;
  }
  function drawPeerFolder(C, charX, charY, zoom) {
    const stats = presenceState.peerDrawStats;
    try {
      const member = Number(C?.MemberNumber) || 0;
      if (!member) return;
      const isSelf = member === selfMemberNumber2();
      if (!isSelf && !presenceState.presence.has(member)) return;
      if (!iconsVisible()) return;
      const x0 = Number(charX);
      const y0 = Number(charY);
      const z = Number(zoom);
      if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(z)) return;
      const peer = isSelf ? null : presenceState.presence.get(member);
      const version = isSelf ? MOD_VERSION : peer?.version || "";
      if (!isSelf && !parseVersion(version)) return;
      const incompatible = !isSelf && !isCompatibleVersion(version);
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const last = presenceState.lastIconAt.get(member) || 0;
      if (now - last < 4) return;
      presenceState.lastIconAt.set(member, now);
      const size = FOLDER_SIZE * z;
      const x = x0 + (FOLDER_X - FOLDER_SIZE) * z;
      const y = y0 + FOLDER_Y * z;
      presenceState.iconRects.push({ x, y, size, version, incompatible });
      presenceState.drawnPeers.add(member);
      const icon = incompatible && FOLDER_ICON_INCOMPATIBLE || FOLDER_ICON;
      if (icon && typeof window.DrawImageResize === "function") {
        window.DrawImageResize(icon, x, y, size, size);
      }
    } catch (error) {
      stats.errors++;
      console.warn("[FairyPost] peer icon draw failed", error);
    }
  }
  function onStatusIcons(args, next) {
    presenceState.peerDrawStats.status++;
    presenceState.peerStatusDraws++;
    try {
      drawPeerFolder(args[0], args[1], args[2], args[3]);
    } catch {
    }
    return next(args);
  }
  function onDrawCharacter(args, next) {
    const result = next(args);
    try {
      if (window.CurrentScreen !== "ChatRoom") return result;
      if (typeof window.ChatRoomCharacterViewIsActive === "function" && !window.ChatRoomCharacterViewIsActive()) return result;
      if (presenceState.peerStatusDraws > 0) return result;
      const C = args[0];
      const list = window.ChatRoomCharacterDrawlist;
      if (!Array.isArray(list) || !list.includes(C)) return result;
      if (iconsVisible()) drawPeerFolder(C, args[1], args[2], args[3]);
    } catch {
    }
    return result;
  }
  function resetPresence() {
    presenceState.presence.clear();
    presenceState.iconRects.length = 0;
    presenceState.drawnPeers.clear();
    presenceState.lastIconAt.clear();
    presenceState.peerStatusDraws = 0;
    hidePeerTooltip();
  }
  function cleanupPeerPresence() {
    if (initialPresenceTimer) {
      clearTimeout(initialPresenceTimer);
      initialPresenceTimer = null;
    }
    resetPresence();
    presenceState.peerTooltip?.remove();
    presenceState.peerTooltip = null;
  }
  function installPeerHooks(api) {
    const hook = (name, priority, handler) => {
      try {
        api.hookFunction(name, priority, handler);
        return true;
      } catch (error) {
        console.warn(`[FairyPost] peer hook ${name} failed`, error);
        return false;
      }
    };
    const statusInstalled = hook("ChatRoomDrawCharacterStatusIcons", 10, onStatusIcons);
    if (!statusInstalled) {
      hook("ChatRoomCharacterViewDrawOverlay", 10, (args, next) => {
        const result = next(args);
        try {
          drawPeerFolder(args[0], args[1], args[2], args[3]);
        } catch {
        }
        return result;
      });
    }
    hook("DrawCharacter", 10, onDrawCharacter);
    hook("ChatRoomCharacterViewDraw", 10, (args, next) => {
      presenceState.iconRects.length = 0;
      const result = next(args);
      try {
        updatePeerTooltip();
      } catch {
      }
      return result;
    });
    hook("ChatRoomRun", 10, (args, next) => {
      const result = next(args);
      try {
        if (typeof window.ChatRoomMapViewIsActive === "function" && window.ChatRoomMapViewIsActive()) {
          hidePeerTooltip();
        }
      } catch {
      }
      return result;
    });
    hook("ChatRoomSync", 5, (args, next) => {
      if (initialPresenceTimer) {
        clearTimeout(initialPresenceTimer);
        initialPresenceTimer = null;
      }
      const result = next(args);
      Promise.resolve(result).then(() => {
        announcePresence();
      }).catch(() => {
      });
      return result;
    });
    hook("ChatRoomSyncMemberJoin", 10, (args, next) => {
      const result = next(args);
      try {
        const C = args?.[0];
        const member = Number(C?.MemberNumber || C?.SourceMemberNumber || C) || 0;
        if (member && member !== selfMemberNumber2()) sendPresence(member);
      } catch {
      }
      return result;
    });
    hook("ChatRoomSyncMemberLeave", 10, (args, next) => {
      try {
        const member = Number(args?.[0]?.SourceMemberNumber) || 0;
        if (member) {
          presenceState.presence.delete(member);
          presenceState.drawnPeers.delete(member);
          presenceState.lastIconAt.delete(member);
        }
      } catch {
      }
      return next(args);
    });
    hook("ChatRoomLeave", 5, (args, next) => {
      if (initialPresenceTimer) {
        clearTimeout(initialPresenceTimer);
        initialPresenceTimer = null;
      }
      resetPresence();
      return next(args);
    });
    hook("ChatRoomUnload", 10, (args, next) => {
      if (!isInRoom()) {
        if (initialPresenceTimer) {
          clearTimeout(initialPresenceTimer);
          initialPresenceTimer = null;
        }
        resetPresence();
      } else {
        presenceState.iconRects.length = 0;
        hidePeerTooltip();
      }
      return next(args);
    });
    initialPresenceTimer = window.setTimeout(() => {
      initialPresenceTimer = null;
      if (isInRoom()) announcePresence();
    }, 1200);
  }
  function hasPeer(memberNumber) {
    const member = Number(memberNumber) || 0;
    return Boolean(member && presenceState.presence.has(member));
  }
  function getPeerCount() {
    return presenceState.presence.size;
  }
  function getPeerIconCount() {
    return presenceState.iconRects.length;
  }

  // src/gift/send.js
  async function sendGiftBeep(target, giftId, data, senderName) {
    const member = Number(target?.MemberNumber) || 0;
    if (!member || !giftId || typeof data !== "string" || !data) {
      throw new Error("Invalid gift beep payload");
    }
    const count = Math.ceil(data.length / GIFT_BEEP_CHUNK_CHARS);
    if (count < 1 || count > MAX_GIFT_BEEP_CHUNKS) {
      throw new Error("Gift data is too large for beep transport");
    }
    for (let index = 0; index < count; index++) {
      const chunk = data.slice(index * GIFT_BEEP_CHUNK_CHARS, (index + 1) * GIFT_BEEP_CHUNK_CHARS);
      const message = JSON.stringify({
        V: PROTO,
        MV: MOD_VERSION,
        ID: giftId,
        I: index,
        N: count,
        L: data.length,
        S: senderName,
        D: chunk
      });
      if (message.length > GIFT_BEEP_MESSAGE_LIMIT) {
        throw new Error("Gift beep chunk exceeds the message limit");
      }
      window.ServerSend("AccountBeep", {
        MemberNumber: member,
        BeepType: GIFT_BEEP_TYPE,
        IsSecret: true,
        Message: message
      });
      const sent = index + 1;
      if (sent < count && sent % GIFT_BEEP_BURST === 0) {
        await new Promise((resolve) => window.setTimeout(resolve, GIFT_BEEP_BURST_PAUSE_MS));
      }
    }
  }
  async function sendGift() {
    if (giftState.giftSending) return;
    const target = giftState.giftDraft.target;
    const item = giftState.giftDraft.item;
    if (!target) {
      setGiftStatus("\u8BF7\u5148\u9009\u62E9\u8D60\u9001\u5BF9\u8C61", true);
      return;
    }
    if (!item) {
      setGiftStatus("\u8BF7\u5148\u9009\u62E9\u8D60\u9001\u7269\u54C1", true);
      return;
    }
    const targetSource = giftState.giftDraft.targetSource === "online" ? "online" : "room";
    if (typeof window.ServerSend !== "function" || targetSource === "room" && !window.ChatRoomData) {
      setGiftStatus("\u5F53\u524D\u4E0D\u5728\u623F\u95F4\u4E2D", true);
      return;
    }
    if (!window.Player) {
      setGiftStatus("\u73A9\u5BB6\u6570\u636E\u5C1A\u672A\u52A0\u8F7D", true);
      return;
    }
    const payload = {
      Kind: item.kind,
      Name: item.name || (item.kind === "outfit" ? "\u5957\u88C5" : "\u5236\u4F5C\u7269\u54C1"),
      Data: item.data
    };
    const data = compressGiftPayload(payload);
    if (!data || data.length > MAX_GIFT_B64_CHARS) {
      setGiftStatus("\u793C\u7269\u6570\u636E\u8FC7\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001", true);
      return;
    }
    const giftId = makeGiftId();
    giftState.giftSending = true;
    const sendButton = giftState.giftPanel?.querySelector('[data-gift-action="send"]');
    if (sendButton) sendButton.disabled = true;
    setGiftStatus(targetSource === "online" ? "\u6B63\u5728\u901A\u8FC7 beep \u53D1\u9001..." : "\u6B63\u5728\u53D1\u9001...");
    try {
      if (targetSource === "online") {
        await sendGiftBeep(target, giftId, data, getNickname(window.Player));
      } else {
        const senderName = getNickname(window.Player);
        const targetName = getNickname(target);
        const actionText = `${senderName} \u5411 ${targetName} \u8D60\u9001\u4E86${item.kind === "outfit" ? "\u4E00\u5957\u8863\u670D" : "\u4E00\u4EF6\u7269\u54C1"}`;
        window.ServerSend("ChatRoomChat", {
          Type: "Action",
          Content: ACTION_PLACEHOLDER,
          Dictionary: [{ Tag: ACTION_PLACEHOLDER, Text: actionText }]
        });
        window.ServerSend("ChatRoomChat", {
          Type: "Hidden",
          Content: GIFT_CONTENT,
          Target: target.MemberNumber,
          Dictionary: [{
            Tag: GIFT_CONTENT,
            V: PROTO,
            MV: MOD_VERSION,
            ID: giftId,
            Kind: item.kind,
            Name: payload.Name,
            D: data
          }]
        });
      }
      trackGiftDelivery(giftId, target);
      giftState.giftDraft.target = null;
      giftState.giftDraft.item = null;
      giftState.giftDraft.targetSource = null;
      giftState.giftDraft.status = "";
      renderGiftPanel();
      setGiftStatus("");
      closeGiftPanel();
    } catch (error) {
      console.warn("[FairyPost] gift send failed", error);
      setGiftStatus("\u53D1\u9001\u5931\u8D25", true);
    } finally {
      giftState.giftSending = false;
      if (sendButton) sendButton.disabled = false;
    }
  }

  // src/gift/pickers.js
  function pluginCharacters() {
    const list = Array.isArray(window.ChatRoomCharacter) ? window.ChatRoomCharacter : [];
    const self = selfMemberNumber();
    return list.filter((character) => {
      const member = Number(character?.MemberNumber) || 0;
      return member && member !== self && hasPeer(member);
    });
  }
  function onGiftPanelClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest(GIFT_CLOSE_SELECTOR)) {
      closeGiftPanel();
      return;
    }
    if (giftState.giftSending) return;
    const action = target.closest(GIFT_ACTION_SELECTOR);
    if (!action) return;
    const value = action.getAttribute("data-gift-action");
    if (value === "target") openTargetPicker();
    else if (value === "online-friend") void openOnlineFriendPicker();
    else if (value === "outfit") openOutfitPicker("send");
    else if (value === "craft") openCraftPicker("send");
    else if (value === "send") sendGift();
  }
  function openTargetPicker() {
    const characters = pluginCharacters();
    const items = characters.map((character) => {
      const name = getNickname(character);
      return {
        key: String(character.MemberNumber),
        label: name,
        detail: `#${character.MemberNumber}`,
        onSelect: () => {
          giftState.giftDraft.target = character;
          giftState.giftDraft.targetSource = "room";
          closeGiftPicker();
          renderGiftPanel();
          setGiftStatus("");
        }
      };
    });
    openPicker("\u9009\u62E9\u89D2\u8272", items, "\u6682\u65E0\u53EF\u9009\u62E9\u7684\u63D2\u4EF6\u89D2\u8272", "character", "send");
  }
  async function openOnlineFriendPicker() {
    setGiftStatus("\u6B63\u5728\u83B7\u53D6\u5728\u7EBF\u597D\u53CB...");
    let friends;
    try {
      friends = await requestOnlineFriends();
    } catch (error) {
      console.warn("[FairyPost] online friend query failed", error);
      setGiftStatus("\u5728\u7EBF\u597D\u53CB\u5217\u8868\u83B7\u53D6\u5931\u8D25", true);
      return;
    }
    if (!giftState.giftPanel || giftState.giftPanel.hidden) return;
    setGiftStatus("");
    const items = friends.map((friend) => ({
      key: `online-${friend.MemberNumber}`,
      label: friend.Nickname,
      detail: `#${friend.MemberNumber}`,
      onSelect: () => {
        giftState.giftDraft.target = friend;
        giftState.giftDraft.targetSource = "online";
        renderGiftPanel();
        setGiftStatus("");
      }
    }));
    openPicker("\u5728\u7EBF\u597D\u53CB", items, "\u6682\u65E0\u5728\u7EBF\u597D\u53CB", "list", "send");
  }
  function openOutfitPicker(mode, gift = null) {
    if (mode === "send") {
      const wardrobe2 = Array.isArray(window.Player?.Wardrobe) ? window.Player.Wardrobe : [];
      const names2 = Array.isArray(window.Player?.WardrobeCharacterNames) ? window.Player.WardrobeCharacterNames : [];
      const items2 = [];
      const capacity = getWardrobeCapacity();
      for (let slot = 0; slot < capacity; slot++) {
        const outfit = wardrobe2[slot];
        if (!outfit) continue;
        const name = names2[slot] || `\u5957\u88C5 ${slot + 1}`;
        const displayName = `${slot + 1}.${name}`;
        items2.push({
          key: String(slot),
          label: displayName,
          detail: `\u8863\u67DC\u4F4D\u7F6E ${slot + 1}`,
          preview: { kind: "outfit", data: outfit, name: displayName },
          onSelect: () => {
            giftState.giftDraft.item = {
              kind: "outfit",
              data: cloneJson(outfit),
              name
            };
            closeGiftPicker();
            renderGiftPanel();
            setGiftStatus("");
          }
        });
      }
      openPicker("\u9009\u62E9\u8863\u67DC\u5957\u88C5", items2, "\u8863\u67DC\u4E2D\u6CA1\u6709\u5957\u88C5", "grid", "send");
      return;
    }
    const wardrobe = Array.isArray(window.Player?.Wardrobe) ? window.Player.Wardrobe : [];
    const names = Array.isArray(window.Player?.WardrobeCharacterNames) ? window.Player.WardrobeCharacterNames : [];
    const size = getWardrobeCapacity();
    const items = [];
    for (let slot = 0; slot < size; slot++) {
      const occupied = Boolean(wardrobe[slot]);
      const name = names[slot] || "";
      const displayName = occupied ? `${slot + 1}.${name || "\u5957\u88C5"}` : `${slot + 1}.\u7A7A\u4F4D\u7F6E`;
      items.push({
        key: String(slot),
        label: displayName,
        detail: occupied ? name || "\u5DF2\u6709\u5957\u88C5" : "\u7A7A\u4F4D\u7F6E",
        preview: occupied ? { kind: "outfit", data: wardrobe[slot], name: displayName } : { kind: "none", name: displayName },
        onSelect: () => {
          closeGiftPicker();
          acceptGiftAt(gift, "outfit", slot, occupied, name || `\u5957\u88C5 ${slot + 1}`);
        }
      });
    }
    openPicker("\u9009\u62E9\u653E\u5165\u7684\u8863\u67DC\u4F4D\u7F6E", items, "\u6CA1\u6709\u53EF\u7528\u7684\u8863\u67DC\u4F4D\u7F6E", "grid", "received");
  }
  function openCraftPicker(mode, gift = null) {
    const crafting = Array.isArray(window.Player?.Crafting) ? window.Player.Crafting : [];
    if (mode === "send") {
      const items2 = [];
      const capacity = getCraftingCapacity();
      for (let slot = 0; slot < capacity; slot++) {
        const craft = crafting[slot];
        if (!craft) continue;
        const name = craft.Name || craft.Item || `\u5236\u4F5C\u7269\u54C1 ${slot + 1}`;
        const displayName = `${slot + 1}.${name}`;
        items2.push({
          key: String(slot),
          label: displayName,
          detail: `\u5236\u4F5C\u680F\u4F4D\u7F6E ${slot + 1}`,
          preview: { kind: "craft", data: craft, name: displayName },
          onSelect: () => {
            giftState.giftDraft.item = {
              kind: "craft",
              data: cloneJson(craft),
              name
            };
            closeGiftPicker();
            renderGiftPanel();
            setGiftStatus("");
          }
        });
      }
      openPicker("\u9009\u62E9\u5236\u4F5C\u7269\u54C1", items2, "\u5236\u4F5C\u680F\u4E2D\u6CA1\u6709\u7269\u54C1", "grid", "send");
      return;
    }
    const items = [];
    const size = getCraftingCapacity();
    for (let slot = 0; slot < size; slot++) {
      const craft = crafting[slot];
      const name = craft ? craft.Name || craft.Item || `\u5236\u4F5C\u7269\u54C1 ${slot + 1}` : "";
      const displayName = craft ? `${slot + 1}.${name}` : `${slot + 1}.\u7A7A\u4F4D\u7F6E`;
      items.push({
        key: String(slot),
        label: displayName,
        detail: craft ? name : "\u7A7A\u4F4D\u7F6E",
        preview: craft ? { kind: "craft", data: craft, name: displayName } : { kind: "none", name: displayName },
        onSelect: () => {
          closeGiftPicker();
          acceptGiftAt(gift, "craft", slot, Boolean(craft), name || `\u5236\u4F5C\u7269\u54C1 ${slot + 1}`);
        }
      });
    }
    openPicker("\u9009\u62E9\u653E\u5165\u7684\u5236\u4F5C\u680F\u4F4D\u7F6E", items, "\u6CA1\u6709\u53EF\u7528\u7684\u5236\u4F5C\u680F\u4F4D\u7F6E", "grid", "received");
  }
  function openPicker(title, items, emptyText, layout = "list", anchor = "send") {
    const picker = ensurePicker();
    applyGiftTheme(picker);
    giftState.giftPickerAnchor = anchor === "received" ? "received" : "send";
    giftState.giftPickerLayout = layout;
    picker.classList.toggle("is-character", layout === "character");
    picker.classList.toggle("is-list", layout === "list");
    picker.classList.toggle("is-grid", layout === "grid");
    if (giftState.giftPanel && !giftState.giftPanel.hidden) {
      giftState.giftPanel.hidden = true;
      giftState.giftPanelHiddenByPicker = true;
    }
    const titleElement = picker.querySelector("[data-gift-picker-title]");
    const list = picker.querySelector("[data-gift-picker-list]");
    if (titleElement) titleElement.textContent = title;
    if (list) {
      list.classList.toggle("is-grid", layout === "grid");
      list.replaceChildren();
      if (!items.length) {
        const empty = document.createElement("div");
        empty.className = "fairy-post-gift-picker-empty";
        empty.textContent = emptyText;
        list.appendChild(empty);
      } else {
        for (const item of items) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = layout === "grid" ? "fairy-post-gift-picker-cell" : "fairy-post-gift-picker-row";
          button.dataset.giftPickerKey = item.key;
          if (item.preview) {
            const preview = document.createElement("div");
            preview.className = "fairy-post-gift-picker-preview";
            renderItemPreview(preview, item.preview);
            button.appendChild(preview);
          }
          if (layout !== "grid") {
            const info = document.createElement("div");
            info.className = "fairy-post-gift-picker-info";
            const label = document.createElement("div");
            label.className = "fairy-post-gift-picker-label";
            label.textContent = item.label;
            const detail = document.createElement("div");
            detail.className = "fairy-post-gift-picker-detail";
            detail.textContent = item.detail || "";
            info.append(label, detail);
            button.appendChild(info);
          }
          button.addEventListener("click", () => {
            item.onSelect();
            closeGiftPicker();
          });
          list.appendChild(button);
        }
      }
    }
    picker.hidden = false;
    positionGiftPicker();
    requestAnimationFrame(() => {
      if (picker.hidden) return;
      picker.classList.add("is-open");
      positionGiftPicker();
    });
    giftState.giftPickerContext = { title, items, emptyText };
  }
  function onPickerClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest("[data-gift-picker-close]")) closeGiftPicker();
  }
  function showConfirm(message, onConfirm) {
    const modal = ensureConfirm();
    applyGiftTheme(modal);
    const messageElement = modal.querySelector("[data-gift-confirm-message]");
    if (messageElement) messageElement.textContent = message;
    modal.hidden = false;
    giftState.giftConfirmContext = { onConfirm };
  }
  function onConfirmClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest("[data-gift-confirm-cancel]")) {
      closeGiftConfirm();
      return;
    }
    if (target.closest("[data-gift-confirm-ok]")) {
      const callback = giftState.giftConfirmContext?.onConfirm;
      closeGiftConfirm();
      if (typeof callback === "function") callback();
    }
  }
  function onReceivedPanelClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest(GIFT_CLOSE_SELECTOR)) {
      closeReceivedGiftPanel();
      return;
    }
    const reject = target.closest(GIFT_REJECT_SELECTOR);
    if (reject) {
      const row = reject.closest(`[${GIFT_ROW_ATTR}]`);
      const id = row?.getAttribute(GIFT_ROW_ATTR);
      if (id) {
        removeReceivedGift(id);
        renderReceivedPanel();
        updateGiftBadge();
      }
      return;
    }
    const accept = target.closest(GIFT_ACCEPT_SELECTOR);
    if (accept) {
      const row = accept.closest(`[${GIFT_ROW_ATTR}]`);
      const id = row?.getAttribute(GIFT_ROW_ATTR);
      const gift = giftState.receivedGifts.find((entry) => entry.id === id);
      if (!gift) return;
      if (gift.kind === "outfit") openOutfitPicker("accept", gift);
      else openCraftPicker("accept", gift);
    }
  }
  function acceptGiftAt(gift, kind, slot, occupied, existingName) {
    if (!gift || !window.Player) return;
    const perform = () => {
      if (kind === "outfit") {
        if (!Array.isArray(window.Player.Wardrobe)) window.Player.Wardrobe = [];
        if (!Array.isArray(window.Player.WardrobeCharacterNames)) window.Player.WardrobeCharacterNames = [];
        if (typeof window.WardrobeFixLength === "function") window.WardrobeFixLength();
        while (window.Player.Wardrobe.length <= slot) window.Player.Wardrobe.push(null);
        while (window.Player.WardrobeCharacterNames.length <= slot) window.Player.WardrobeCharacterNames.push("");
        window.Player.Wardrobe[slot] = cloneJson(gift.data);
        window.Player.WardrobeCharacterNames[slot] = gift.name || `\u793C\u7269 ${slot + 1}`;
        try {
          if (window.ServerAccountUpdate && typeof window.CharacterCompressWardrobe === "function") {
            window.ServerAccountUpdate.QueueData({
              Wardrobe: window.CharacterCompressWardrobe(window.Player.Wardrobe),
              WardrobeCharacterNames: window.Player.WardrobeCharacterNames
            });
          }
        } catch {
        }
      } else {
        if (!Array.isArray(window.Player.Crafting)) window.Player.Crafting = [];
        while (window.Player.Crafting.length <= slot) window.Player.Crafting.push(null);
        window.Player.Crafting[slot] = cloneJson(gift.data);
        try {
          if (typeof window.CraftingSaveServer === "function") window.CraftingSaveServer();
        } catch {
        }
      }
      removeReceivedGift(gift.id);
      renderReceivedPanel();
      updateGiftBadge();
      setGiftStatus(kind === "outfit" ? `\u5DF2\u653E\u5165\u8863\u67DC\u4F4D\u7F6E ${slot + 1}` : `\u5DF2\u653E\u5165\u5236\u4F5C\u680F\u4F4D\u7F6E ${slot + 1}`);
    };
    if (occupied) {
      showConfirm(
        `\u4F4D\u7F6E ${slot + 1}${existingName ? `\uFF08${existingName}\uFF09` : ""}\u5DF2\u6709\u5185\u5BB9\uFF0C\u786E\u5B9A\u8986\u76D6\u5417\uFF1F`,
        perform
      );
    } else {
      perform();
    }
  }

  // src/gift/ui.js
  function giftIcon(kind) {
    if (kind === "received") {
      return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4 12h16v8H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M3 8.5h18V12H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M8 8.5 6 4.5h5l1.5 4M16 8.5l2-4h-5L12 8.5M12 8.5V20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4 9h16v11H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M3 5.5h18V9H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M12 5.5V20M8.5 5.5 7 2.5h5l1 3M15.5 5.5l1.5-3h-5l-1 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  }
  function badgeMarkup(id) {
    return `<span class="fairy-post-gift-badge" id="${id}" hidden>0</span>`;
  }
  function createGiftLauncher(kind) {
    const button = document.createElement("button");
    button.type = "button";
    button.id = kind === "received" ? RECEIVED_GIFT_LAUNCHER_ID : GIFT_LAUNCHER_ID;
    button.title = kind === "received" ? "\u63A5\u6536\u793C\u7269" : "\u8D60\u9001\u793C\u7269";
    button.setAttribute("aria-label", button.title);
    button.innerHTML = kind === "received" ? `${giftIcon("received")}${badgeMarkup(GIFT_BADGE_FLOATING_ID)}` : giftIcon("send");
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      closeGiftPicker(false);
      closeGiftConfirm();
      if (kind === "received") toggleReceivedGiftPanel();
      else toggleGiftPanel();
    });
    return button;
  }
  function updateGiftBadge() {
    const count = giftState.receivedGifts.length;
    for (const id of [GIFT_BADGE_ID, GIFT_BADGE_FLOATING_ID]) {
      const badge = document.getElementById(id);
      if (!badge) continue;
      badge.textContent = String(count);
      badge.hidden = count <= 0;
    }
  }
  function ensureGiftPanel() {
    if (giftState.giftPanel) return giftState.giftPanel;
    const panel = document.createElement("div");
    panel.id = GIFT_PANEL_ID;
    panel.className = "fairy-post-gift-panel";
    panel.hidden = true;
    panel.innerHTML = `
<div class="fairy-post-gift-header">
	<span>\u8D60\u9001\u793C\u7269</span>
	<button type="button" data-gift-close title="\u5173\u95ED">\xD7</button>
</div>
<div class="fairy-post-gift-columns">
	<div class="fairy-post-gift-column">
		<div class="fairy-post-gift-preview-block">
			<div class="fairy-post-gift-preview-title">\u8D60\u9001\u5BF9\u8C61</div>
			<div data-gift-target-preview></div>
		</div>
		<div class="fairy-post-gift-buttons">
			<button type="button" data-gift-action="target">\u623F\u95F4\u89D2\u8272</button>
			<button type="button" data-gift-action="online-friend">\u5728\u7EBF\u597D\u53CB</button>
		</div>
	</div>
	<div class="fairy-post-gift-column">
		<div class="fairy-post-gift-preview-block">
			<div class="fairy-post-gift-preview-title">\u8D60\u9001\u7269\u54C1</div>
			<div data-gift-item-preview></div>
		</div>
		<div class="fairy-post-gift-buttons">
			<button type="button" data-gift-action="outfit">\u8863\u67DC\u5957\u88C5</button>
			<button type="button" data-gift-action="craft">\u5236\u4F5C\u7269\u54C1</button>
		</div>
	</div>
</div>
<div class="fairy-post-gift-status" data-gift-status hidden></div>
<button type="button" class="fairy-post-gift-send" data-gift-action="send">\u53D1\u9001</button>`;
    panel.addEventListener("click", onGiftPanelClick);
    document.body.appendChild(panel);
    giftState.giftPanel = panel;
    return panel;
  }
  function ensureReceivedPanel() {
    if (giftState.receivedGiftPanel) return giftState.receivedGiftPanel;
    const panel = document.createElement("div");
    panel.id = RECEIVED_GIFT_PANEL_ID;
    panel.className = "fairy-post-received-gift-panel";
    panel.hidden = true;
    panel.innerHTML = `
<div class="fairy-post-gift-header">
	<span>\u63A5\u6536\u793C\u7269</span>
	<button type="button" data-gift-close title="\u5173\u95ED">\xD7</button>
</div>
<div class="fairy-post-gift-status" data-received-gift-status hidden></div>
<div class="fairy-post-received-gift-list" data-received-gift-list></div>
<div class="fairy-post-received-gift-empty" data-received-gift-empty>\u6682\u65E0\u793C\u7269</div>`;
    panel.addEventListener("click", onReceivedPanelClick);
    document.body.appendChild(panel);
    giftState.receivedGiftPanel = panel;
    return panel;
  }
  function ensurePicker() {
    if (giftState.giftPicker) return giftState.giftPicker;
    const picker = document.createElement("div");
    picker.id = GIFT_PICKER_ID;
    picker.className = "fairy-post-gift-picker";
    picker.hidden = true;
    picker.innerHTML = `
<div class="fairy-post-gift-picker-sheet">
	<div class="fairy-post-gift-picker-header">
		<span data-gift-picker-title></span>
		<button type="button" data-gift-picker-close title="\u5173\u95ED">\xD7</button>
	</div>
	<div class="fairy-post-gift-picker-list" data-gift-picker-list></div>
</div>`;
    picker.addEventListener("click", onPickerClick);
    document.body.appendChild(picker);
    giftState.giftPicker = picker;
    return picker;
  }
  function ensureConfirm() {
    if (giftState.giftConfirm) return giftState.giftConfirm;
    const modal = document.createElement("div");
    modal.id = GIFT_CONFIRM_ID;
    modal.className = "fairy-post-gift-confirm";
    modal.hidden = true;
    modal.innerHTML = `
<div class="fairy-post-gift-confirm-box">
	<div class="fairy-post-gift-confirm-title">\u8986\u76D6\u786E\u8BA4</div>
	<div class="fairy-post-gift-confirm-message" data-gift-confirm-message></div>
	<div class="fairy-post-gift-confirm-actions">
		<button type="button" data-gift-confirm-cancel>\u53D6\u6D88</button>
		<button type="button" data-gift-confirm-ok>\u8986\u76D6</button>
	</div>
</div>`;
    modal.addEventListener("click", onConfirmClick);
    document.body.appendChild(modal);
    giftState.giftConfirm = modal;
    return modal;
  }
  function applyGiftTheme(element) {
    if (element) element.classList.add("fairy-post-gift-floating");
  }
  function getGiftAnchor(kind) {
    const usable = (element) => {
      if (!element || element.hidden) return false;
      const style = window.getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    };
    const toolbar = document.getElementById(V2_TOOLBAR_ID);
    if (toolbar) {
      const button = toolbar.querySelector(`[data-v2-gift="${kind}"]`);
      if (usable(button)) return button;
      const moreButton = toolbar.querySelector("[data-v2-more]");
      if (usable(moreButton)) return moreButton;
      if (button) return button;
    }
    const launcher = document.getElementById(kind === "received" ? RECEIVED_GIFT_LAUNCHER_ID : GIFT_LAUNCHER_ID);
    if (usable(launcher)) return launcher;
    const moreLauncher = document.getElementById(MORE_LAUNCHER_ID);
    if (usable(moreLauncher)) return moreLauncher;
    return launcher;
  }
  function positionGiftPanel(panel, kind) {
    if (!panel || panel.hidden) return;
    const button = getGiftAnchor(kind);
    if (!button) {
      panel.style.left = `${uiPx(8)}px`;
      panel.style.top = "auto";
      panel.style.bottom = `${uiPx(150)}px`;
      panel.style.transform = "none";
      return;
    }
    const rect = button.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || uiPx(560);
    const left = rect.left + panelWidth > window.innerWidth ? window.innerWidth - panelWidth - uiPx(20) : rect.left;
    const edge = uiPx(8);
    const bottom = Math.max(edge, window.innerHeight - rect.top + edge);
    panel.style.left = `${left}px`;
    panel.style.top = "auto";
    panel.style.bottom = `${bottom}px`;
    panel.style.transform = "none";
    const maxHeight = Math.max(uiPx(180), rect.top - uiPx(16));
    panel.style.maxHeight = `${kind === "received" ? Math.min(uiPx(420), maxHeight) : maxHeight}px`;
  }
  function positionGiftPicker() {
    const picker = giftState.giftPicker;
    if (!picker || picker.hidden) return;
    const button = getGiftAnchor(giftState.giftPickerAnchor || "send");
    if (!button) {
      picker.style.left = `${uiPx(8)}px`;
      picker.style.top = "auto";
      picker.style.bottom = `${uiPx(150)}px`;
      return;
    }
    const rect = button.getBoundingClientRect();
    const pickerWidth = picker.offsetWidth || uiPx(620);
    const edge = uiPx(8);
    const left = Math.max(edge, Math.min(rect.left - pickerWidth / 3, window.innerWidth - pickerWidth - edge));
    const toolbar = document.getElementById("fairy-post-v2-toolbar");
    const toolbarTop = toolbar ? toolbar.getBoundingClientRect().top : rect.top;
    const bottom = Math.max(0, window.innerHeight - toolbarTop);
    const available = Math.max(uiPx(180), toolbarTop - edge);
    picker.style.left = `${left}px`;
    picker.style.top = "auto";
    picker.style.bottom = `${bottom}px`;
    if (giftState.giftPickerLayout === "grid") {
      const height = Math.min(uiPx(420), available);
      picker.style.height = `${height}px`;
      picker.style.maxHeight = `${height}px`;
    } else {
      picker.style.height = "auto";
      const cap = uiPx(giftState.giftPickerLayout === "character" ? 320 : 360);
      picker.style.maxHeight = `${Math.min(cap, available)}px`;
    }
  }
  function positionGiftPanels() {
    positionGiftPanel(giftState.giftPanel, "send");
    positionGiftPanel(giftState.receivedGiftPanel, "received");
    positionGiftPicker();
  }
  function openGiftPanel() {
    closeOtherPanelsForGift();
    closeReceivedGiftPanel();
    closeGiftPicker(false);
    closeGiftConfirm();
    const panel = ensureGiftPanel();
    applyGiftTheme(panel);
    panel.hidden = false;
    giftState.giftDraft.status = "";
    renderGiftPanel();
    setGiftStatus("");
    positionGiftPanel(panel, "send");
    requestAnimationFrame(() => positionGiftPanel(panel, "send"));
  }
  function closeGiftPanel() {
    if (giftState.giftPanel) giftState.giftPanel.hidden = true;
  }
  function toggleGiftPanel() {
    if (giftState.giftPanel && !giftState.giftPanel.hidden) closeGiftPanel();
    else openGiftPanel();
  }
  function openReceivedGiftPanel() {
    closeOtherPanelsForGift();
    closeGiftPanel();
    closeGiftPicker(false);
    closeGiftConfirm();
    const panel = ensureReceivedPanel();
    applyGiftTheme(panel);
    panel.hidden = false;
    renderReceivedPanel();
    setGiftStatus("");
    positionGiftPanel(panel, "received");
    requestAnimationFrame(() => positionGiftPanel(panel, "received"));
  }
  function closeReceivedGiftPanel() {
    if (giftState.receivedGiftPanel) giftState.receivedGiftPanel.hidden = true;
  }
  function toggleReceivedGiftPanel() {
    if (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden) closeReceivedGiftPanel();
    else openReceivedGiftPanel();
  }
  function closeGiftPicker(restoreGiftPanel = true) {
    const shouldRestore = restoreGiftPanel && giftState.giftPanelHiddenByPicker;
    if (giftState.giftPicker) {
      giftState.giftPicker.hidden = true;
      giftState.giftPicker.classList.remove("is-open");
    }
    giftState.giftPickerContext = null;
    giftState.giftPanelHiddenByPicker = false;
    if (shouldRestore && giftState.giftPanel) {
      giftState.giftPanel.hidden = false;
      renderGiftPanel();
      positionGiftPanel(giftState.giftPanel, "send");
    }
  }
  function closeGiftConfirm() {
    if (giftState.giftConfirm) giftState.giftConfirm.hidden = true;
    giftState.giftConfirmContext = null;
  }
  function closeGiftUi() {
    closeGiftPanel();
    closeReceivedGiftPanel();
    closeGiftPicker(false);
    closeGiftConfirm();
  }
  function isGiftUiTarget(target) {
    return Boolean(
      giftState.giftPanel?.contains(target) || giftState.receivedGiftPanel?.contains(target) || giftState.giftPicker?.contains(target) || giftState.giftConfirm?.contains(target)
    );
  }
  function setGiftStatus(message, error = false) {
    giftState.giftDraft.status = message;
    const element = giftState.giftPanel?.querySelector("[data-gift-status]");
    if (element) {
      element.textContent = message || "";
      element.hidden = !message;
      element.classList.toggle("is-error", Boolean(error));
    }
    const received = giftState.receivedGiftPanel?.querySelector("[data-received-gift-status]");
    if (received) {
      received.textContent = message || "";
      received.hidden = !message;
      received.classList.toggle("is-error", Boolean(error));
    }
  }
  function renderGiftPanel() {
    const panel = giftState.giftPanel;
    if (!panel) return;
    renderTargetPreview(panel.querySelector("[data-gift-target-preview]"), giftState.giftDraft.target);
    renderItemPreview(panel.querySelector("[data-gift-item-preview]"), giftState.giftDraft.item);
  }
  function renderReceivedPanel() {
    const panel = giftState.receivedGiftPanel;
    if (!panel) return;
    const list = panel.querySelector("[data-received-gift-list]");
    const empty = panel.querySelector("[data-received-gift-empty]");
    if (!list) return;
    list.replaceChildren();
    if (empty) empty.hidden = giftState.receivedGifts.length > 0;
    for (const gift of giftState.receivedGifts) {
      const row = document.createElement("div");
      row.className = "fairy-post-received-gift-row";
      row.setAttribute(GIFT_ROW_ATTR, gift.id);
      const giftMain = document.createElement("div");
      giftMain.className = "fairy-post-received-gift-main";
      const sender = document.createElement("div");
      sender.className = "fairy-post-received-gift-sender";
      const senderText = `\u6765\u81EA ${gift.senderName}#${gift.senderNumber} \u7684\u793C\u7269`;
      sender.textContent = senderText;
      sender.title = senderText;
      const preview = document.createElement("div");
      preview.className = "fairy-post-received-gift-preview";
      renderItemPreview(preview, gift);
      giftMain.append(sender, preview);
      const actions = document.createElement("div");
      actions.className = "fairy-post-received-gift-actions";
      const accept = document.createElement("button");
      accept.type = "button";
      accept.setAttribute(GIFT_ACCEPT_SELECTOR.slice(1, -1), "");
      accept.textContent = "\u63A5\u53D7";
      const reject = document.createElement("button");
      reject.type = "button";
      reject.setAttribute(GIFT_REJECT_SELECTOR.slice(1, -1), "");
      reject.textContent = "\u62D2\u7EDD";
      actions.append(accept, reject);
      row.append(giftMain, actions);
      list.appendChild(row);
    }
  }
  function removeReceivedGift(id) {
    const index = giftState.receivedGifts.findIndex((gift) => gift.id === id);
    if (index >= 0) giftState.receivedGifts.splice(index, 1);
  }
  function isGiftSendPanelOpen() {
    return Boolean(giftState.giftPanel && !giftState.giftPanel.hidden);
  }
  function isGiftReceivedPanelOpen() {
    return Boolean(giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden);
  }
  function isGiftUiOpen() {
    return Boolean(
      giftState.giftPanel && !giftState.giftPanel.hidden || giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden || giftState.giftPicker && !giftState.giftPicker.hidden || giftState.giftConfirm && !giftState.giftConfirm.hidden
    );
  }
  function escapeGiftUi() {
    if (giftState.giftConfirm && !giftState.giftConfirm.hidden) {
      closeGiftConfirm();
      return true;
    }
    if (giftState.giftPicker && !giftState.giftPicker.hidden) {
      closeGiftPicker();
      return true;
    }
    if (giftState.giftPanel && !giftState.giftPanel.hidden) {
      closeGiftPanel();
      return true;
    }
    if (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden) {
      closeReceivedGiftPanel();
      return true;
    }
    return false;
  }

  // src/gift/receive.js
  function receiveGiftData(giftId, data, sender, transport) {
    const member = Number(sender?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber()) return true;
    const payload = decompressGiftPayload(data);
    if (!validGiftPayload(payload)) return true;
    const id = `${member}-${giftId || makeGiftId()}`;
    if (!giftState.receivedGifts.some((gift) => gift.id === id)) {
      giftState.receivedGifts.push({
        id,
        kind: payload.Kind,
        data: payload.Data,
        name: payload.Name.trim(),
        senderName: getNickname(sender),
        senderNumber: member,
        receivedAt: Date.now()
      });
      while (giftState.receivedGifts.length > MAX_RECEIVED_GIFTS) giftState.receivedGifts.shift();
      updateGiftBadge();
      if (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden) renderReceivedPanel();
    }
    sendGiftAck(member, giftId, transport);
    return true;
  }
  function handleGiftPacket(data, sender) {
    if (!data || data.Content !== GIFT_CONTENT) return false;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === GIFT_CONTENT) : null;
    if (!entry || entry.V !== PROTO) return true;
    const member = Number(sender?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber()) return true;
    return receiveGiftData(entry.ID, entry.D, sender, "chat");
  }
  function handleGiftBeepPacket(data) {
    if (!data || typeof data !== "object") return false;
    if (data.BeepType === GIFT_ACK_BEEP_TYPE) {
      handleGiftBeepAck(data);
      return true;
    }
    if (data.BeepType !== GIFT_BEEP_TYPE) return false;
    const senderMember = Number(data.MemberNumber) || 0;
    if (!senderMember || senderMember === selfMemberNumber()) return true;
    const message = parseGiftBeepMessage(data.Message);
    if (!message || Number(message.V) !== PROTO || !isGiftBeepVersionCompatible(message.MV)) return true;
    const giftId = typeof message.ID === "string" ? message.ID.trim() : "";
    const index = Number(message.I);
    const count = Number(message.N);
    const length = Number(message.L);
    const chunk = typeof message.D === "string" ? message.D : "";
    if (!giftId || !Number.isInteger(index) || !Number.isInteger(count) || !Number.isInteger(length)) {
      return true;
    }
    if (count < 1 || count > MAX_GIFT_BEEP_CHUNKS || index < 0 || index >= count) return true;
    if (length < 1 || length > MAX_GIFT_B64_CHARS) return true;
    if (count !== Math.ceil(length / GIFT_BEEP_CHUNK_CHARS)) return true;
    if (!chunk || chunk.length > GIFT_BEEP_CHUNK_CHARS) return true;
    const key = `${senderMember}:${giftId}`;
    let receive = giftState.pendingBeepGiftReceives.get(key);
    if (!receive) {
      receive = {
        senderMember,
        senderName: String(
          typeof message.S === "string" && message.S.trim() ? message.S.trim() : data.MemberName || window.Player?.FriendNames?.get?.(senderMember) || `#${senderMember}`
        ),
        giftId,
        count,
        length,
        chunks: new Array(count),
        received: 0,
        timer: null
      };
      receive.timer = window.setTimeout(() => {
        if (giftState.pendingBeepGiftReceives.get(key) === receive) giftState.pendingBeepGiftReceives.delete(key);
      }, GIFT_BEEP_RECEIVE_TIMEOUT_MS);
      giftState.pendingBeepGiftReceives.set(key, receive);
    }
    if (receive.count !== count || receive.length !== length) return true;
    if (receive.chunks[index] !== void 0) return true;
    receive.chunks[index] = chunk;
    receive.received++;
    if (receive.received < receive.count) return true;
    clearTimeout(receive.timer);
    giftState.pendingBeepGiftReceives.delete(key);
    const compressed = receive.chunks.join("");
    if (compressed.length !== receive.length) return true;
    const sender = {
      MemberNumber: receive.senderMember,
      Nickname: receive.senderName,
      Name: receive.senderName
    };
    receiveGiftData(receive.giftId, compressed, sender, "beep");
    return true;
  }
  function purgeOldGifts() {
    const cutoff = Date.now() - GIFT_RETENTION_MS;
    const before = giftState.receivedGifts.length;
    giftState.receivedGifts = giftState.receivedGifts.filter((gift) => gift.receivedAt >= cutoff);
    if (giftState.receivedGifts.length !== before) {
      updateGiftBadge();
      if (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden) renderReceivedPanel();
    }
  }
  function cleanupGiftUi({ preserveReceived = false } = {}) {
    closeGiftUi();
    for (const pending of giftState.pendingGiftDeliveries.values()) clearTimeout(pending.timer);
    giftState.pendingGiftDeliveries.clear();
    giftState.giftDraft.target = null;
    giftState.giftDraft.item = null;
    giftState.giftDraft.targetSource = null;
    if (!preserveReceived) {
      for (const receive of giftState.pendingBeepGiftReceives.values()) clearTimeout(receive.timer);
      giftState.pendingBeepGiftReceives.clear();
      giftState.receivedGifts = [];
    }
    giftState.giftPanel?.remove();
    giftState.receivedGiftPanel?.remove();
    giftState.giftPicker?.remove();
    giftState.giftConfirm?.remove();
    giftState.giftPanel = null;
    giftState.receivedGiftPanel = null;
    giftState.giftPicker = null;
    giftState.giftConfirm = null;
    updateGiftBadge();
  }

  // src/bubble/base.js
  var BUBBLE_ICON_REPO = "Feylua/FairyPost";
  var BUBBLE_ICON_BRANCH = "main";
  var BUBBLE_ICON_PATH = "icon/bubble.png";
  var BOARD_SIZE = 256;
  var BUBBLE_IMAGE_SIZE = BOARD_SIZE;
  var BASE_CHARACTER_CANVAS_WIDTH = 500;
  var BASE_CHARACTER_CENTER_X = BASE_CHARACTER_CANVAS_WIDTH / 2;
  var DEFAULT_HEAD_SETTINGS = {
    posX: 0,
    posY: -100,
    scaleX: 1,
    scaleY: 1
  };
  var MIN_HEAD_SCALE = 0.01;
  var MAX_HEAD_SCALE = 10;
  var HISTORY_LIMIT = 3;
  var TOOLBAR_ID2 = "fairy-post-bubble-toolbar";
  var CANVAS_ID2 = "fairy-post-bubble-canvas";
  var PREVIEW_ID = "fairy-post-bubble-preview";
  var IMAGE_INPUT_ID2 = "fairy-post-bubble-image-input";
  var SIZE_METER_ID2 = "fairy-post-bubble-size-meter";
  var SIZE_TRACK_ID2 = "fairy-post-bubble-size-track";
  var SIZE_FILL_ID2 = "fairy-post-bubble-size-fill";
  var SIZE_TEXT_ID2 = "fairy-post-bubble-size-text";
  var STATUS_ID2 = "fairy-post-bubble-status";
  var bubble = {
    panel: null,
    canvas: null,
    ctx: null,
    preview: null,
    previewCtx: null,
    toolbar: null,
    imageInput: null,
    tool: "brush",
    size: DEFAULT_BRUSH_WIDTH,
    color: DEFAULT_BRUSH_COLOR,
    textSize: DEFAULT_TEXT_SIZE,
    drawing: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    snapshot: null,
    history: [],
    dirty: false,
    visible: true,
    sizeTimer: null,
    statusTimer: null,
    textEditor: null,
    imageLoading: false,
    backgroundUrl: "",
    backgroundImage: null,
    backgroundLoadPromise: null,
    canvasOwners: /* @__PURE__ */ new WeakMap(),
    layerStatus: /* @__PURE__ */ new WeakMap(),
    savedContentBase64: "",
    savedContentImage: null,
    remoteBubbles: /* @__PURE__ */ new Map(),
    imageCache: /* @__PURE__ */ new Map(),
    imageSequence: 0,
    headConfirmed: { ...DEFAULT_HEAD_SETTINGS },
    headDraft: { ...DEFAULT_HEAD_SETTINGS },
    headSettingsDirty: false,
    cacheTimer: null,
    placement: null,
    placementDrag: null,
    closeOthers: null,
    documentPointerHandler: null,
    layerEnabled: false
  };
  function formatKb2(value) {
    return `${(Math.max(0, value) / 1024).toFixed(1)}KB`;
  }
  function selfMemberNumber3() {
    return Number(window.Player?.MemberNumber) || 0;
  }
  function isInRoom2() {
    return Boolean(window.ChatRoomData) && typeof window.ServerSend === "function";
  }
  function getBubbleLauncher() {
    return document.getElementById(BUBBLE_LAUNCHER_ID);
  }

  // src/bubble/protocol.js
  function sendBubbleState(target = 0) {
    if (!isInRoom2()) return false;
    const content = bubble.savedContentBase64 || "";
    const visible = bubble.visible !== false;
    const shown = Boolean(content) && visible;
    if (shown && content.length > BUBBLE_SIZE_LIMIT) return false;
    const member = Number(target) || 0;
    if (member && member === selfMemberNumber3()) return false;
    const entry = {
      Tag: BUBBLE_CONTENT,
      V: PROTO,
      MV: MOD_VERSION,
      Has: shown,
      D: shown ? content : "",
      PX: bubble.headConfirmed.posX,
      PY: bubble.headConfirmed.posY,
      SX: bubble.headConfirmed.scaleX,
      SY: bubble.headConfirmed.scaleY
    };
    const message = {
      Type: "Hidden",
      Content: BUBBLE_CONTENT,
      Dictionary: [entry]
    };
    if (member) {
      entry.To = member;
      message.Target = member;
    }
    try {
      window.ServerSend("ChatRoomChat", message);
      return true;
    } catch (error) {
      console.warn("[FairyPost] bubble packet send failed", error);
      return false;
    }
  }
  function announceBubble() {
    return sendBubbleState();
  }
  function sendBubbleHeadSettings(target = 0) {
    if (!isInRoom2()) return false;
    const member = Number(target) || 0;
    if (member && member === selfMemberNumber3()) return false;
    const entry = {
      Tag: BUBBLE_SETTINGS_CONTENT,
      V: PROTO,
      MV: MOD_VERSION,
      Has: Boolean(bubble.savedContentBase64) && bubble.visible !== false,
      PX: bubble.headConfirmed.posX,
      PY: bubble.headConfirmed.posY,
      SX: bubble.headConfirmed.scaleX,
      SY: bubble.headConfirmed.scaleY
    };
    const message = {
      Type: "Hidden",
      Content: BUBBLE_SETTINGS_CONTENT,
      Dictionary: [entry]
    };
    if (member) {
      entry.To = member;
      message.Target = member;
    }
    try {
      window.ServerSend("ChatRoomChat", message);
      return true;
    } catch (error) {
      console.warn("[FairyPost] bubble settings packet send failed", error);
      return false;
    }
  }
  function parseBubbleSetting(value, fallback, min = -Infinity, max = Infinity) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return clamp(number, min, max);
  }
  function readBubbleHeadSettings(entry) {
    return {
      posX: parseBubbleSetting(entry.PX, DEFAULT_HEAD_SETTINGS.posX),
      posY: parseBubbleSetting(entry.PY, DEFAULT_HEAD_SETTINGS.posY),
      scaleX: parseBubbleSetting(entry.SX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE),
      scaleY: parseBubbleSetting(entry.SY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE)
    };
  }

  // src/bubble/render.js
  function findBubbleCharacter(member) {
    const self = selfMemberNumber3();
    if (member === self) return window.Player || null;
    for (const list of [window.ChatRoomCharacter, window.ChatRoomCharacterDrawlist]) {
      if (!Array.isArray(list)) continue;
      const found = list.find((C) => Number(C?.MemberNumber) === member);
      if (found) return found;
    }
    return null;
  }
  function rebuildBubbleCharacter(member) {
    const C = findBubbleCharacter(member);
    if (!C) return;
    try {
      if (typeof window.CharacterLoadCanvas === "function") {
        window.CharacterLoadCanvas(C);
      } else {
        C.MustDraw = true;
      }
    } catch {
      C.MustDraw = true;
    }
  }
  function rebuildAllBubbleCharacters() {
    rebuildBubbleCharacter(selfMemberNumber3());
    for (const member of bubble.remoteBubbles.keys()) {
      rebuildBubbleCharacter(member);
    }
  }
  function getCharacterCanvasUpperOverflow() {
    try {
      if (typeof CanvasUpperOverflow === "number") return CanvasUpperOverflow;
    } catch {
    }
    return 700;
  }
  function getCharacterCanvasWidth(C) {
    const width = Number(C?.Canvas?.width);
    return Number.isFinite(width) && width > 0 ? width : BASE_CHARACTER_CANVAS_WIDTH;
  }
  function getBubbleLayerData(C) {
    const member = Number(C?.MemberNumber) || 0;
    if (!member || !bubble.backgroundImage) return null;
    const isSelf = member === selfMemberNumber3();
    if (isSelf && !bubble.visible) return null;
    const settings = isSelf ? bubble.headDraft : bubble.remoteBubbles.get(member);
    const content = isSelf ? bubble.savedContentImage : bubble.imageCache.get(settings?.imageKey)?.image;
    if (!settings || !content) return null;
    const background = bubble.backgroundImage;
    if (!background.complete || !background.naturalWidth) return null;
    if (!content.complete || !content.naturalWidth) return null;
    const headPosX = parseBubbleSetting(settings.posX, DEFAULT_HEAD_SETTINGS.posX);
    const headPosY = parseBubbleSetting(settings.posY, DEFAULT_HEAD_SETTINGS.posY);
    const headScaleX = parseBubbleSetting(settings.scaleX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
    const headScaleY = parseBubbleSetting(settings.scaleY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
    return {
      background,
      content,
      posX: headPosX,
      posY: headPosY,
      width: BUBBLE_IMAGE_SIZE * headScaleX,
      height: BUBBLE_IMAGE_SIZE * headScaleY
    };
  }
  function drawBubbleOnCharacterCanvas(C) {
    if (!C) return false;
    const data = getBubbleLayerData(C);
    if (!data) {
      bubble.layerStatus.set(C, false);
      return false;
    }
    const y = getCharacterCanvasUpperOverflow() + data.posY;
    let drawn = false;
    try {
      for (const canvas of [C.Canvas, C.CanvasBlink]) {
        const ctx = canvas?.getContext("2d");
        if (!ctx) continue;
        const canvasWidth = Number(canvas.width) || getCharacterCanvasWidth(C);
        const x = canvasWidth / 2 + data.posX;
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(data.background, x, y, data.width, data.height);
        ctx.drawImage(data.content, x, y, data.width, data.height);
        ctx.restore();
        drawn = true;
      }
    } catch {
      bubble.layerStatus.set(C, false);
      return false;
    }
    if (drawn) {
      if (C.Canvas) bubble.canvasOwners.set(C.Canvas, C);
      if (C.CanvasBlink) bubble.canvasOwners.set(C.CanvasBlink, C);
    }
    bubble.layerStatus.set(C, drawn);
    return drawn;
  }
  function onBubbleCharacterDraw(args, next) {
    try {
      const source = args[0];
      const options = args[4];
      if (source instanceof HTMLCanvasElement && window.CurrentScreen === "ChatRoom" && options && Array.isArray(options.SourcePos) && options.SourcePos.length >= 4 && !options.Invert && Number.isFinite(Number(options.SourcePos[3]))) {
        const C = bubble.canvasOwners.get(source);
        if (C) {
          const data = getBubbleLayerData(C);
          const yStart = Number(options.SourcePos[1]);
          if (data && Number.isFinite(yStart)) {
            const bubbleTop = getCharacterCanvasUpperOverflow() + data.posY;
            const extra = Math.max(0, yStart - Math.max(0, bubbleTop));
            const heightRatio = Number(C.HeightRatio) || 1;
            const zoom = Number(options.Width) / (getCharacterCanvasWidth(C) * heightRatio);
            if (extra > 0.01 && zoom > 0 && Number.isFinite(Number(options.Height))) {
              const shift = extra * heightRatio * zoom;
              args[3] = Number(args[3]) - shift;
              args[4] = {
                ...options,
                SourcePos: [
                  options.SourcePos[0],
                  yStart - extra,
                  options.SourcePos[2],
                  Number(options.SourcePos[3]) + extra
                ],
                Height: Number(options.Height) + shift
              };
            }
          }
        }
      }
    } catch {
    }
    return next(args);
  }
  function drawBubbleOverhead(C, x, y, zoom) {
    const member = Number(C?.MemberNumber) || 0;
    if (!member || !bubble.backgroundUrl) return;
    if (typeof window.DrawImageResize !== "function") return;
    const isSelf = member === selfMemberNumber3();
    if (isSelf && !bubble.visible) return;
    const settings = isSelf ? bubble.headDraft : bubble.remoteBubbles.get(member);
    const content = isSelf ? bubble.savedContentImage : bubble.imageCache.get(settings?.imageKey)?.image;
    if (!settings || !content) return;
    const heightRatio = Number(C?.HeightRatio) || 1;
    let xOffset = 500 * (1 - heightRatio) / 2;
    let yOffset = 1e3 * (1 - heightRatio) * Number(C?.HeightRatioProportion ?? 1) - (Number(C?.HeightModifier) || 0) * heightRatio;
    try {
      if (typeof window.CharacterAppearanceXOffset === "function") {
        xOffset = window.CharacterAppearanceXOffset(C, heightRatio);
      }
      if (typeof window.CharacterAppearanceYOffset === "function") {
        yOffset = window.CharacterAppearanceYOffset(C, heightRatio);
      }
    } catch {
    }
    const headPosX = parseBubbleSetting(settings.posX, DEFAULT_HEAD_SETTINGS.posX);
    const headPosY = parseBubbleSetting(settings.posY, DEFAULT_HEAD_SETTINGS.posY);
    const headScaleX = parseBubbleSetting(settings.scaleX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
    const headScaleY = parseBubbleSetting(settings.scaleY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
    const left = x + (xOffset + (BASE_CHARACTER_CENTER_X + headPosX) * heightRatio) * zoom;
    const top = y + (yOffset + headPosY * heightRatio) * zoom;
    const width = BUBBLE_IMAGE_SIZE * headScaleX * heightRatio * zoom;
    const height = BUBBLE_IMAGE_SIZE * headScaleY * heightRatio * zoom;
    window.DrawImageResize(bubble.backgroundUrl, left, top, width, height);
    window.DrawImageResize(content, left, top, width, height);
  }

  // src/bubble/background.js
  async function fetchBubbleIconRevision() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8e3);
    try {
      const response = await fetch(
        `https://api.github.com/repos/${BUBBLE_ICON_REPO}/commits?sha=${BUBBLE_ICON_BRANCH}&path=${encodeURIComponent(BUBBLE_ICON_PATH)}&per_page=1`,
        { cache: "no-store", signal: controller.signal }
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const sha = data?.[0]?.sha;
      if (typeof sha !== "string" || !/^[0-9a-f]{40}$/i.test(sha)) {
        throw new Error("GitHub \u672A\u8FD4\u56DE\u6709\u6548\u7248\u672C");
      }
      return sha;
    } finally {
      clearTimeout(timer);
    }
  }
  async function fetchBubbleBackground(url) {
    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    if (blob.type && !blob.type.startsWith("image/")) {
      throw new Error("\u6C14\u6CE1\u80CC\u666F\u4E0D\u662F\u56FE\u7247");
    }
    return URL.createObjectURL(blob);
  }
  function loadBubbleBackgroundImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("\u6C14\u6CE1\u80CC\u666F\u52A0\u8F7D\u5931\u8D25"));
      image.src = url;
    });
  }
  function applyBubbleBackground() {
    if (!bubble.preview || !bubble.backgroundUrl) return;
    bubble.preview.style.backgroundImage = `url("${bubble.backgroundUrl}")`;
    bubble.preview.style.backgroundSize = `${uiRem(BOARD_SIZE)} ${uiRem(BOARD_SIZE)}`;
    bubble.preview.style.backgroundPosition = "center";
    bubble.preview.style.backgroundRepeat = "no-repeat";
    bubble.preview.style.backgroundColor = "transparent";
  }
  async function loadBubbleBackground() {
    if (bubble.backgroundUrl) {
      if (!bubble.backgroundImage) {
        try {
          bubble.backgroundImage = await loadBubbleBackgroundImage(bubble.backgroundUrl);
          rebuildAllBubbleCharacters();
        } catch {
        }
      }
      applyBubbleBackground();
      return bubble.backgroundUrl;
    }
    if (bubble.backgroundLoadPromise) return bubble.backgroundLoadPromise;
    bubble.backgroundLoadPromise = (async () => {
      let revision = BUBBLE_ICON_BRANCH;
      try {
        revision = await fetchBubbleIconRevision();
      } catch (error) {
        console.warn("[FairyPost] bubble icon revision failed", error);
      }
      const candidates = [
        `https://cdn.jsdelivr.net/gh/${BUBBLE_ICON_REPO}@${revision}/${BUBBLE_ICON_PATH}`,
        `https://raw.githubusercontent.com/${BUBBLE_ICON_REPO}/${revision}/${BUBBLE_ICON_PATH}`
      ];
      for (const url of candidates) {
        let objectUrl = "";
        try {
          objectUrl = await fetchBubbleBackground(url);
          const image = await loadBubbleBackgroundImage(objectUrl);
          bubble.backgroundUrl = objectUrl;
          bubble.backgroundImage = image;
          applyBubbleBackground();
          rebuildAllBubbleCharacters();
          return objectUrl;
        } catch {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
        }
      }
      console.warn("[FairyPost] bubble background unavailable");
      return "";
    })().finally(() => {
      bubble.backgroundLoadPromise = null;
    });
    return bubble.backgroundLoadPromise;
  }

  // src/bubble/bubble-mask.js
  var BUBBLE_MASK_PATH = "M 103.0 12.0 C 107.5 11.2 113.5 11.7 117.0 12.0 C 120.5 12.3 121.3 12.8 124.0 14.0 C 126.7 15.2 130.0 16.3 133.0 19.0 C 136.0 21.7 139.7 28.2 142.0 30.0 C 144.3 31.8 145.2 30.7 147.0 30.0 C 148.8 29.3 150.8 27.0 153.0 26.0 C 155.2 25.0 156.7 24.3 160.0 24.0 C 163.3 23.7 168.7 23.2 173.0 24.0 C 177.3 24.8 182.7 27.2 186.0 29.0 C 189.3 30.8 191.8 33.7 193.0 35.0 C 194.2 36.3 192.5 36.3 193.0 37.0 C 193.5 37.7 195.0 37.7 196.0 39.0 C 197.0 40.3 198.2 42.7 199.0 45.0 C 199.8 47.3 200.7 49.3 201.0 53.0 C 201.3 56.7 198.2 63.7 201.0 67.0 C 203.8 70.3 214.8 71.5 218.0 73.0 C 221.2 74.5 219.0 75.2 220.0 76.0 C 221.0 76.8 223.3 77.3 224.0 78.0 C 224.7 78.7 223.3 79.2 224.0 80.0 C 224.7 80.8 226.8 81.5 228.0 83.0 C 229.2 84.5 230.0 85.0 231.0 89.0 C 232.0 93.0 233.8 102.3 234.0 107.0 C 234.2 111.7 233.0 114.0 232.0 117.0 C 231.0 120.0 230.2 122.2 228.0 125.0 C 225.8 127.8 221.5 132.0 219.0 134.0 C 216.5 136.0 214.7 136.5 213.0 137.0 C 211.3 137.5 210.3 136.5 209.0 137.0 C 207.7 137.5 205.7 137.2 205.0 140.0 C 204.3 142.8 205.5 150.3 205.0 154.0 C 204.5 157.7 203.7 159.2 202.0 162.0 C 200.3 164.8 196.5 169.5 195.0 171.0 C 193.5 172.5 193.7 170.5 193.0 171.0 C 192.3 171.5 192.8 172.7 191.0 174.0 C 189.2 175.3 184.7 177.8 182.0 179.0 C 179.3 180.2 178.5 180.7 175.0 181.0 C 171.5 181.3 165.5 181.8 161.0 181.0 C 156.5 180.2 150.5 177.3 148.0 176.0 C 145.5 174.7 147.2 173.5 146.0 173.0 C 144.8 172.5 142.5 172.2 141.0 173.0 C 139.5 173.8 139.7 176.2 137.0 178.0 C 134.3 179.8 130.8 182.8 125.0 184.0 C 119.2 185.2 108.2 185.8 102.0 185.0 C 95.8 184.2 91.7 181.5 88.0 179.0 C 84.3 176.5 81.8 172.8 80.0 170.0 C 78.2 167.2 78.7 163.5 77.0 162.0 C 75.3 160.5 72.8 160.8 70.0 161.0 C 67.2 161.2 64.0 163.2 60.0 163.0 C 56.0 162.8 49.8 161.3 46.0 160.0 C 42.2 158.7 39.7 157.0 37.0 155.0 C 34.3 153.0 31.8 150.3 30.0 148.0 C 28.2 145.7 27.0 143.3 26.0 141.0 C 25.0 138.7 24.3 137.3 24.0 134.0 C 23.7 130.7 23.2 125.2 24.0 121.0 C 24.8 116.8 27.0 112.0 29.0 109.0 C 31.0 106.0 34.8 105.0 36.0 103.0 C 37.2 101.0 36.7 98.7 36.0 97.0 C 35.3 95.3 33.2 95.5 32.0 93.0 C 30.8 90.5 29.3 86.2 29.0 82.0 C 28.7 77.8 29.2 71.8 30.0 68.0 C 30.8 64.2 32.0 62.0 34.0 59.0 C 36.0 56.0 39.2 52.3 42.0 50.0 C 44.8 47.7 48.0 46.2 51.0 45.0 C 54.0 43.8 56.2 43.2 60.0 43.0 C 63.8 42.8 71.3 44.3 74.0 44.0 C 76.7 43.7 75.3 43.3 76.0 41.0 C 76.7 38.7 77.3 32.0 78.0 30.0 C 78.7 28.0 79.3 30.0 80.0 29.0 C 80.7 28.0 80.3 26.0 82.0 24.0 C 83.7 22.0 86.5 19.0 90.0 17.0 C 93.5 15.0 98.5 12.8 103.0 12.0 Z";

  // src/core/image.js
  function guessImageMime(pathname) {
    const ext = String(pathname || "").split(".").pop()?.toLowerCase() || "";
    const types = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      gif: "image/gif",
      bmp: "image/bmp"
    };
    return types[ext] || "";
  }
  async function decodeImageSource(blob) {
    if (typeof createImageBitmap === "function") {
      try {
        const source = await createImageBitmap(blob, { imageOrientation: "from-image" });
        return {
          source,
          cleanup: () => {
            try {
              source.close?.();
            } catch {
            }
          }
        };
      } catch {
      }
      try {
        const source = await createImageBitmap(blob);
        return {
          source,
          cleanup: () => {
            try {
              source.close?.();
            } catch {
            }
          }
        };
      } catch {
      }
    }
    const objectUrl = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.decoding = "async";
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = objectUrl;
      });
      if (typeof image.decode === "function") {
        await image.decode().catch(() => {
        });
      }
      return {
        source: image,
        cleanup: () => URL.revokeObjectURL(objectUrl)
      };
    } catch (error) {
      URL.revokeObjectURL(objectUrl);
      throw error;
    }
  }
  var CANVAS_EXPORT_TYPES = [
    { description: "PNG \u56FE\u7247", accept: { "image/png": [".png"] } },
    { description: "JPEG \u56FE\u7247", accept: { "image/jpeg": [".jpg", ".jpeg"] } },
    { description: "WebP \u56FE\u7247", accept: { "image/webp": [".webp"] } }
  ];
  function getCanvasExportMime(fileName) {
    const lower = String(fileName || "").toLowerCase();
    if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
    if (lower.endsWith(".webp")) return "image/webp";
    return "image/png";
  }
  function canvasToBlob(canvas, mime) {
    return new Promise((resolve, reject) => {
      const output = mime === "image/jpeg" ? (() => {
        const flattened = document.createElement("canvas");
        flattened.width = canvas.width;
        flattened.height = canvas.height;
        const ctx = flattened.getContext("2d");
        if (!ctx) return canvas;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, flattened.width, flattened.height);
        ctx.drawImage(canvas, 0, 0);
        return flattened;
      })() : canvas;
      if (typeof output.toBlob !== "function") {
        reject(new Error("\u56FE\u7247\u7F16\u7801\u5931\u8D25"));
        return;
      }
      const quality = mime === "image/png" ? void 0 : 0.92;
      output.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("\u56FE\u7247\u7F16\u7801\u5931\u8D25"));
      }, mime, quality);
    });
  }
  async function copyCanvasToClipboard(canvas) {
    if (!canvas) throw new Error("\u753B\u677F\u4E0D\u53EF\u7528");
    if (!navigator.clipboard || typeof navigator.clipboard.write !== "function" || typeof ClipboardItem !== "function") {
      throw new Error("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u590D\u5236\u753B\u677F\u56FE\u7247");
    }
    const blob = await canvasToBlob(canvas, "image/png");
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
  }
  async function downloadCanvasFallback(canvas, baseName) {
    const blob = await canvasToBlob(canvas, "image/png");
    const objectUrl = typeof URL.createObjectURL === "function" ? URL.createObjectURL(blob) : "";
    const href = objectUrl || canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = href;
    link.download = `${baseName}.png`;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (objectUrl) {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1e3);
    }
  }
  async function saveCanvasImage(canvas, options = {}) {
    if (!canvas) throw new Error("\u753B\u677F\u4E0D\u53EF\u7528");
    const baseName = String(options.suggestedName || "FairyPost").replace(/\.(?:png|jpe?g|webp)$/i, "");
    if (typeof window.showSaveFilePicker === "function") {
      let handle;
      try {
        handle = await window.showSaveFilePicker({
          suggestedName: `${baseName}.png`,
          types: CANVAS_EXPORT_TYPES,
          excludeAcceptAllOption: true
        });
      } catch (error) {
        if (error?.name === "AbortError") return { cancelled: true };
        throw error;
      }
      const mime = getCanvasExportMime(handle.name);
      const blob = await canvasToBlob(canvas, mime);
      const writable = await handle.createWritable();
      try {
        await writable.write(blob);
        await writable.close();
      } catch (error) {
        try {
          await writable.abort?.();
        } catch {
        }
        throw error;
      }
      return { cancelled: false, fileName: handle.name, mime };
    }
    await downloadCanvasFallback(canvas, baseName);
    return { cancelled: false, fileName: `${baseName}.png`, mime: "image/png", fallback: true };
  }

  // src/core/history.js
  function trimHistory(history, limit) {
    if (!Array.isArray(history)) return history;
    if (limit == null || !Number.isFinite(Number(limit))) return history;
    const max = Math.max(0, Math.floor(Number(limit)));
    if (history.length > max) {
      history.splice(0, history.length - max);
    }
    return history;
  }
  function formatUndoButtonText(count, limit) {
    const steps = Math.max(0, Math.floor(Number(count) || 0));
    if (limit == null || !Number.isFinite(Number(limit))) {
      return `\u64A4\u9500 ${steps > 99 ? "99+" : steps}`;
    }
    return `\u64A4\u9500 ${steps}/${Number(limit)}`;
  }

  // src/ui/size-controls.js
  var SIZE_LEVEL_STEP = 1e-3;
  var BRUSH_SIZE_SPEC = Object.freeze({
    kind: "brush",
    label: "\u7B14\u5C16\u7C97\u7EC6",
    min: 1,
    max: 25,
    levelMax: 4
  });
  var TEXT_SIZE_SPEC = Object.freeze({
    kind: "text",
    label: "\u5B57\u53F7",
    min: 1,
    max: 100,
    levelMax: 9
  });
  function getSizeSpec(kind) {
    return kind === "text" ? TEXT_SIZE_SPEC : BRUSH_SIZE_SPEC;
  }
  function normalizeSizeValue(value, spec) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return spec.min;
    return clamp(Math.round(numeric), spec.min, spec.max);
  }
  function sizeLevelToPx(level, spec) {
    const numeric = Number(level);
    const clamped = clamp(Number.isFinite(numeric) ? numeric : 0, 0, spec.levelMax);
    return clamp(Math.round((1 + clamped) ** 2), spec.min, spec.max);
  }
  function sizePxToLevel(value, spec) {
    const px = normalizeSizeValue(value, spec);
    return clamp(Math.sqrt(px) - 1, 0, spec.levelMax);
  }
  function advancedSizeMenuMarkup(spec, value) {
    const px = normalizeSizeValue(value, spec);
    const level = sizePxToLevel(px, spec);
    return `<div class="fairy-post-size-advanced" data-size-kind="${spec.kind}">
		<div class="fairy-post-size-slider-wrap">
			<input type="range" class="fairy-post-size-range" data-size-range aria-label="${spec.label}" aria-orientation="vertical" aria-valuetext="${px}px" min="0" max="${spec.levelMax}" step="${SIZE_LEVEL_STEP}" value="${level.toFixed(3)}">
		</div>
		<label class="fairy-post-size-number">
			<input type="number" class="fairy-post-size-input" data-size-input aria-label="${spec.label}" min="${spec.min}" max="${spec.max}" step="1" inputmode="numeric" value="${px}">
		</label>
	</div>`;
  }
  function bindAdvancedSizeMenu(menu, spec, callbacks = {}) {
    const range = menu.querySelector("[data-size-range]");
    const input = menu.querySelector("[data-size-input]");
    if (!range || !input) return;
    const getValue = typeof callbacks.getValue === "function" ? callbacks.getValue : () => spec.min;
    const setValue = typeof callbacks.setValue === "function" ? callbacks.setValue : () => {
    };
    function readCurrent() {
      return normalizeSizeValue(getValue(), spec);
    }
    function syncControls(value, source) {
      const px = normalizeSizeValue(value, spec);
      if (source !== "range") range.value = String(sizePxToLevel(px, spec));
      if (source !== "input") input.value = String(px);
      range.setAttribute("aria-valuetext", `${px}px`);
      setValue(px);
    }
    range.addEventListener("input", () => {
      syncControls(sizeLevelToPx(Number(range.value), spec), "range");
    });
    range.addEventListener("change", () => {
      syncControls(sizeLevelToPx(Number(range.value), spec), "range");
    });
    input.addEventListener("input", () => {
      const raw = input.value.trim();
      if (!/^\d+$/.test(raw)) return;
      const px = Number(raw);
      if (px < spec.min || px > spec.max) return;
      syncControls(px, "input");
    });
    input.addEventListener("change", () => {
      const raw = input.value.trim();
      const parsed = raw === "" ? Number.NaN : Number(raw);
      syncControls(
        Number.isFinite(parsed) ? Math.round(parsed) : readCurrent(),
        ""
      );
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      event.stopPropagation();
      input.blur();
    });
    const initial = readCurrent();
    input.value = String(initial);
    range.value = String(sizePxToLevel(initial, spec));
    range.setAttribute("aria-valuetext", `${initial}px`);
  }

  // src/ui/color-palette.js
  var HUE_BOARD_SIZE = 132;
  var DEFAULT_PALETTE_STATE = Object.freeze({ x: 0.5, y: 0.5, brightness: 0 });
  var WHITE_PALETTE_STATE = Object.freeze({ x: 0.5, y: 0.5, brightness: 1 });
  function clampUnit(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 0;
    return clamp(numeric, 0, 1);
  }
  function normalizeHexColor(value) {
    const text = String(value ?? "").trim();
    const match = /^#?([0-9a-f]{6})$/i.exec(text);
    return match ? `#${match[1].toLowerCase()}` : null;
  }
  function hexToRgb(hex) {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return null;
    const value = Number.parseInt(normalized.slice(1), 16);
    return {
      r: value >> 16 & 255,
      g: value >> 8 & 255,
      b: value & 255
    };
  }
  function rgbToHex(rgb) {
    const toByte = (value) => Math.round(clamp(Number(value) || 0, 0, 255)).toString(16).padStart(2, "0");
    return `#${toByte(rgb?.r)}${toByte(rgb?.g)}${toByte(rgb?.b)}`;
  }
  function huePointToFullColor(x, y) {
    const px = clampUnit(x);
    const py = clampUnit(y);
    const max = Math.max(px, py);
    const denominator = px + py + 1 - max;
    const rawR = px / denominator;
    const rawG = py / denominator;
    const rawB = (1 - max) / denominator;
    const rawMax = Math.max(rawR, rawG, rawB);
    const scale = rawMax > 0 ? 255 / rawMax : 0;
    return {
      r: rawR * scale,
      g: rawG * scale,
      b: rawB * scale
    };
  }
  function huePointToColor(x, y, brightness) {
    const full = huePointToFullColor(x, y);
    const factor = clampUnit(brightness);
    return {
      r: full.r * factor,
      g: full.g * factor,
      b: full.b * factor
    };
  }
  function palettePositionFromColor(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    const maxChannel = Math.max(rgb.r, rgb.g, rgb.b);
    if (maxChannel <= 0) return null;
    const r = rgb.r / maxChannel;
    const g = rgb.g / maxChannel;
    const b = rgb.b / maxChannel;
    const sum = r + g + b;
    const redShare = r / sum;
    const greenShare = g / sum;
    const minRedGreen = Math.min(redShare, greenShare);
    const denominator = 1 - minRedGreen;
    if (denominator <= 0) return null;
    return {
      x: clampUnit(redShare / denominator),
      y: clampUnit(greenShare / denominator),
      brightness: clampUnit(maxChannel / 255)
    };
  }
  function paletteStateFromColor(hex) {
    const normalized = normalizeHexColor(hex) || "#000000";
    const position = palettePositionFromColor(normalized);
    return {
      color: normalized,
      x: position?.x ?? DEFAULT_PALETTE_STATE.x,
      y: position?.y ?? DEFAULT_PALETTE_STATE.y,
      brightness: position?.brightness ?? DEFAULT_PALETTE_STATE.brightness
    };
  }
  function rgbCss(rgb) {
    return `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`;
  }
  function brightnessGradient(x, y) {
    const full = huePointToFullColor(x, y);
    return `linear-gradient(to bottom, ${rgbCss(full)}, rgb(0, 0, 0))`;
  }
  function advancedPaletteMenuMarkup(color) {
    const state2 = paletteStateFromColor(color);
    const hex = state2.color.slice(1).toUpperCase();
    return `<div class="fairy-post-palette" data-palette-root>
		<div class="fairy-post-palette-hue-wrap">
			<canvas class="fairy-post-palette-hue" data-palette-hue width="${HUE_BOARD_SIZE}" height="${HUE_BOARD_SIZE}" role="img" aria-label="\u8272\u76F8\u677F"></canvas>
			<span class="fairy-post-palette-hue-marker" data-palette-hue-marker style="left:${(state2.x * 100).toFixed(2)}%;top:${(state2.y * 100).toFixed(2)}%"></span>
		</div>
		<div class="fairy-post-palette-brightness-wrap">
			<div class="fairy-post-palette-brightness-gradient" data-palette-brightness-gradient style="background:${brightnessGradient(state2.x, state2.y)}"></div>
			<input type="range" class="fairy-post-palette-brightness" data-palette-brightness min="0" max="1" step="0.001" value="${state2.brightness.toFixed(3)}" aria-label="\u4EAE\u5EA6" aria-orientation="vertical" aria-valuetext="${Math.round(state2.brightness * 100)}%">
		</div>
		<label class="fairy-post-palette-hex">
			<span>#</span>
			<input type="text" class="fairy-post-palette-hex-input" data-palette-hex maxlength="7" value="${hex}" spellcheck="false" autocomplete="off" autocapitalize="characters" aria-label="\u5341\u516D\u8FDB\u5236 RGB \u989C\u8272\u4EE3\u7801">
		</label>
		<button type="button" class="fairy-post-palette-white" data-palette-white title="\u767D\u8272" aria-label="\u767D\u8272"></button>
	</div>`;
  }
  function drawHueBoard(canvas) {
    const context = canvas?.getContext?.("2d");
    if (!context) return;
    const width = canvas.width;
    const height = canvas.height;
    const image = context.createImageData(width, height);
    const data = image.data;
    let offset = 0;
    for (let y = 0; y < height; y += 1) {
      const py = height > 1 ? y / (height - 1) : 0;
      for (let x = 0; x < width; x += 1) {
        const px = width > 1 ? x / (width - 1) : 0;
        const color = huePointToFullColor(px, py);
        data[offset] = Math.round(color.r);
        data[offset + 1] = Math.round(color.g);
        data[offset + 2] = Math.round(color.b);
        data[offset + 3] = 255;
        offset += 4;
      }
    }
    context.putImageData(image, 0, 0);
  }
  function bindAdvancedPaletteMenu(menu, callbacks = {}) {
    const hueCanvas = menu.querySelector("[data-palette-hue]");
    const hueMarker = menu.querySelector("[data-palette-hue-marker]");
    const brightnessInput = menu.querySelector("[data-palette-brightness]");
    const brightnessLayer = menu.querySelector("[data-palette-brightness-gradient]");
    const hexInput = menu.querySelector("[data-palette-hex]");
    const whiteButton = menu.querySelector("[data-palette-white]");
    if (!hueCanvas || !hueMarker || !brightnessInput || !brightnessLayer || !hexInput || !whiteButton) {
      return;
    }
    const getColor = typeof callbacks.getColor === "function" ? callbacks.getColor : () => "#000000";
    const setColor = typeof callbacks.setColor === "function" ? callbacks.setColor : () => {
    };
    let state2 = paletteStateFromColor(getColor());
    let currentHex = state2.color;
    let huePointerId = null;
    function syncVisuals({ updateHex = true } = {}) {
      hueMarker.style.left = `${(state2.x * 100).toFixed(2)}%`;
      hueMarker.style.top = `${(state2.y * 100).toFixed(2)}%`;
      brightnessLayer.style.background = brightnessGradient(state2.x, state2.y);
      brightnessInput.value = state2.brightness.toFixed(3);
      brightnessInput.setAttribute("aria-valuetext", `${Math.round(state2.brightness * 100)}%`);
      if (updateHex) {
        hexInput.value = currentHex.slice(1).toUpperCase();
      }
    }
    function applyState(nextState, options = {}) {
      state2 = {
        x: clampUnit(nextState.x),
        y: clampUnit(nextState.y),
        brightness: clampUnit(nextState.brightness)
      };
      currentHex = normalizeHexColor(options.color) || rgbToHex(huePointToColor(state2.x, state2.y, state2.brightness));
      syncVisuals({ updateHex: options.updateHex !== false });
      setColor(currentHex);
    }
    function updateHueFromPointer(event) {
      const rect = hueCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      applyState({
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.height,
        brightness: state2.brightness
      });
    }
    hueCanvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      huePointerId = event.pointerId;
      try {
        hueCanvas.setPointerCapture(event.pointerId);
      } catch {
      }
      event.preventDefault();
      updateHueFromPointer(event);
    });
    hueCanvas.addEventListener("pointermove", (event) => {
      if (huePointerId !== event.pointerId) return;
      event.preventDefault();
      updateHueFromPointer(event);
    });
    const endHuePointer = (event) => {
      if (huePointerId !== event.pointerId) return;
      huePointerId = null;
      try {
        hueCanvas.releasePointerCapture(event.pointerId);
      } catch {
      }
    };
    hueCanvas.addEventListener("pointerup", endHuePointer);
    hueCanvas.addEventListener("pointercancel", endHuePointer);
    const onBrightnessInput = () => {
      applyState({
        x: state2.x,
        y: state2.y,
        brightness: brightnessInput.value
      });
    };
    brightnessInput.addEventListener("input", onBrightnessInput);
    brightnessInput.addEventListener("change", onBrightnessInput);
    function applyHexInput(canonicalize) {
      const parsed = normalizeHexColor(hexInput.value);
      if (!parsed) {
        if (canonicalize) hexInput.value = currentHex.slice(1).toUpperCase();
        return;
      }
      if (parsed === "#000000") {
        applyState({
          x: state2.x,
          y: state2.y,
          brightness: 0
        }, {
          color: parsed,
          updateHex: false
        });
      } else {
        const position = palettePositionFromColor(parsed);
        if (!position) {
          if (canonicalize) hexInput.value = currentHex.slice(1).toUpperCase();
          return;
        }
        applyState(position, {
          color: parsed,
          updateHex: false
        });
      }
      if (canonicalize) hexInput.value = currentHex.slice(1).toUpperCase();
    }
    hexInput.addEventListener("input", () => applyHexInput(false));
    hexInput.addEventListener("change", () => applyHexInput(true));
    hexInput.addEventListener("blur", () => applyHexInput(true));
    hexInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      event.stopPropagation();
      hexInput.blur();
    });
    whiteButton.addEventListener("click", (event) => {
      event.preventDefault();
      applyState({ ...WHITE_PALETTE_STATE }, { color: "#ffffff" });
    });
    drawHueBoard(hueCanvas);
    syncVisuals();
  }

  // src/bubble/ui.js
  function getBubbleFontFamily() {
    try {
      const family = getComputedStyle(document.body).fontFamily;
      if (family) return family;
    } catch {
    }
    return "Arial, Helvetica, sans-serif";
  }
  function closeBubbleMenus() {
    if (!bubble.toolbar) return;
    for (const menu of bubble.toolbar.querySelectorAll(".fairy-post-menu")) {
      menu.hidden = true;
    }
    for (const button of bubble.toolbar.querySelectorAll("[data-bubble-menu]")) {
      button.setAttribute("aria-expanded", "false");
    }
  }
  function setBubbleStatus(text) {
    if (!bubble.panel) return;
    const status = bubble.panel.querySelector(`#${STATUS_ID2}`);
    if (!status) return;
    const content = status.querySelector("span");
    if (content) content.textContent = text || "";
    status.hidden = !text;
    if (bubble.statusTimer) {
      clearTimeout(bubble.statusTimer);
      bubble.statusTimer = null;
    }
    if (text) {
      bubble.statusTimer = setTimeout(() => {
        if (bubble.panel && !bubble.panel.hidden) setBubbleStatus("");
      }, 2200);
    }
  }
  function updateBubbleUndoButton() {
    const limit = getHistoryStepLimit();
    trimHistory(bubble.history, limit);
    if (!bubble.toolbar) return;
    const button = bubble.toolbar.querySelector('[data-bubble-action="undo"]');
    if (!button) return;
    button.textContent = formatUndoButtonText(bubble.history.length, limit);
    button.disabled = bubble.history.length === 0;
  }
  function updateBubbleVisibilityButton() {
    const button = bubble.panel?.querySelector('[data-bubble-action="toggle-visibility"]');
    if (!button) return;
    const hidden = bubble.visible === false;
    button.textContent = hidden ? "\u663E\u793A" : "\u9690\u85CF";
    button.title = hidden ? "\u663E\u793A\u6C14\u6CE1" : "\u9690\u85CF\u6C14\u6CE1\uFF08\u6C14\u6CE1\u4ECD\u4FDD\u7559\u5728\u9884\u89C8\u533A\uFF09";
    button.disabled = !bubble.savedContentBase64;
  }
  function updateBubbleSaveButton() {
    if (!bubble.toolbar) return;
    const button = bubble.toolbar.querySelector('[data-bubble-action="save"]');
    if (button) button.disabled = !bubble.dirty;
  }
  function setBubbleDirty(value) {
    bubble.dirty = Boolean(value);
    updateBubbleSaveButton();
  }
  function restoreBubblePreviewContent() {
    if (!bubble.previewCtx) return;
    const image = bubble.savedContentImage;
    if (!image) return;
    const draw = () => {
      if (!bubble.previewCtx || bubble.savedContentImage !== image) return;
      bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      bubble.previewCtx.drawImage(image, 0, 0);
    };
    if (image.complete) {
      if (image.naturalWidth) draw();
    } else {
      image.addEventListener("load", draw, { once: true });
    }
  }
  function applyBubbleHeadSetting(key, value) {
    if (!(key in bubble.headDraft) || !Number.isFinite(value)) return false;
    bubble.headDraft[key] = key.startsWith("scale") ? clamp(value, MIN_HEAD_SCALE, MAX_HEAD_SCALE) : value;
    bubble.headSettingsDirty = true;
    return true;
  }
  function isBubbleHeadSettingsChanged() {
    const confirmed = bubble.headConfirmed;
    const draft = bubble.headDraft;
    return draft.posX !== confirmed.posX || draft.posY !== confirmed.posY || draft.scaleX !== confirmed.scaleX || draft.scaleY !== confirmed.scaleY;
  }
  function updateBubbleHeadConfirmButton() {
    const button = bubble.panel?.querySelector('[data-bubble-action="confirm-settings"]');
    if (button) button.disabled = !isBubbleHeadSettingsChanged();
  }
  function syncBubbleHeadSettingInputs() {
    if (!bubble.panel) return;
    for (const input of bubble.panel.querySelectorAll("[data-bubble-setting]")) {
      const key = input.dataset.bubbleSetting;
      if (key in bubble.headDraft) input.value = String(bubble.headDraft[key]);
    }
    updateBubbleHeadConfirmButton();
  }
  function resetBubbleHeadDraft() {
    const changed = isBubbleHeadSettingsChanged();
    bubble.headDraft = { ...bubble.headConfirmed };
    bubble.headSettingsDirty = false;
    syncBubbleHeadSettingInputs();
    if (changed) rebuildBubbleCharacter(selfMemberNumber3());
  }
  function discardBubbleHeadDraft() {
    if (!bubble.headSettingsDirty) return;
    const changed = isBubbleHeadSettingsChanged();
    bubble.headDraft = { ...bubble.headConfirmed };
    bubble.headSettingsDirty = false;
    syncBubbleHeadSettingInputs();
    if (changed) rebuildBubbleCharacter(selfMemberNumber3());
  }
  function confirmBubbleHeadSettings() {
    if (!isBubbleHeadSettingsChanged()) return;
    bubble.headConfirmed = { ...bubble.headDraft };
    bubble.headSettingsDirty = false;
    syncBubbleHeadSettingInputs();
    sendBubbleHeadSettings();
  }
  function onBubbleSettingsInput(event) {
    if (!bubble.panel || bubble.panel.hidden) return;
    const input = event.target?.closest?.("[data-bubble-setting]");
    if (!input || !bubble.panel?.contains(input)) return;
    const key = input.dataset.bubbleSetting;
    if (!applyBubbleHeadSetting(key, input.valueAsNumber)) return;
    updateBubbleHeadConfirmButton();
    rebuildBubbleCharacter(selfMemberNumber3());
  }
  function onBubbleSettingsChange(event) {
    if (!bubble.panel || bubble.panel.hidden) return;
    const input = event.target?.closest?.("[data-bubble-setting]");
    if (!input || !bubble.panel?.contains(input)) return;
    const key = input.dataset.bubbleSetting;
    if (!(key in bubble.headDraft)) return;
    applyBubbleHeadSetting(key, input.valueAsNumber);
    input.value = String(bubble.headDraft[key]);
    updateBubbleHeadConfirmButton();
    rebuildBubbleCharacter(selfMemberNumber3());
  }
  function pushBubbleHistory(snapshot = null, dirtyBefore = bubble.dirty) {
    if (!bubble.ctx) return;
    let imageData = snapshot;
    if (!imageData) {
      try {
        imageData = bubble.ctx.getImageData(0, 0, BOARD_SIZE, BOARD_SIZE);
      } catch {
        return;
      }
    }
    bubble.history.push({ imageData, dirty: Boolean(dirtyBefore) });
    updateBubbleUndoButton();
  }
  function scheduleBubbleSizeUpdate() {
    if (bubble.sizeTimer) return;
    bubble.sizeTimer = setTimeout(() => {
      bubble.sizeTimer = null;
      updateBubbleSizeMeter();
    }, 60);
  }
  function createBubbleClippedCanvas(source = bubble.canvas) {
    if (!source) return null;
    const canvas = document.createElement("canvas");
    canvas.width = BOARD_SIZE;
    canvas.height = BOARD_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    try {
      const mask = new Path2D(BUBBLE_MASK_PATH);
      ctx.save();
      ctx.clip(mask);
      ctx.drawImage(source, 0, 0);
      ctx.restore();
      return canvas;
    } catch {
      return null;
    }
  }
  function updateBubbleSizeMeter() {
    if (!bubble.panel || !bubble.canvas) return;
    const fillElement = bubble.panel.querySelector(`#${SIZE_FILL_ID2}`);
    const textElement = bubble.panel.querySelector(`#${SIZE_TEXT_ID2}`);
    const meter = bubble.panel.querySelector(`#${SIZE_METER_ID2}`);
    if (!fillElement || !textElement || !meter) return;
    let base64Length = 0;
    try {
      const clipped = createBubbleClippedCanvas();
      if (!clipped) throw new Error("\u88C1\u526A\u5931\u8D25");
      const dataUrl = clipped.toDataURL("image/png");
      const comma = dataUrl.indexOf(",");
      base64Length = comma >= 0 ? dataUrl.length - comma - 1 : 0;
    } catch {
      fillElement.style.width = "100%";
      fillElement.style.background = "#e53935";
      textElement.textContent = `--/${formatKb2(BUBBLE_SIZE_LIMIT)}`;
      return;
    }
    const ratio = BUBBLE_SIZE_LIMIT > 0 ? base64Length / BUBBLE_SIZE_LIMIT : 0;
    const width = Math.max(0, Math.min(1, ratio)) * 100;
    let color = "#43a047";
    if (ratio >= 2 / 3) color = "#e53935";
    else if (ratio >= 1 / 3) color = "#fdd835";
    fillElement.style.width = `${width.toFixed(1)}%`;
    fillElement.style.background = color;
    textElement.textContent = `${formatKb2(base64Length)}/${formatKb2(BUBBLE_SIZE_LIMIT)}`;
    meter.setAttribute("aria-valuenow", String(base64Length));
    meter.setAttribute("aria-valuetext", textElement.textContent);
  }
  function updateBubbleColorButton() {
    if (!bubble.toolbar) return;
    const button = bubble.toolbar.querySelector('[data-bubble-menu="color"]');
    const swatch = button?.querySelector(".fairy-post-swatch");
    if (swatch) swatch.style.background = bubble.color;
    if (button) {
      button.title = "\u8C03\u8272\u677F";
      button.setAttribute("aria-label", "\u8C03\u8272\u677F");
    }
    for (const option of bubble.toolbar.querySelectorAll("[data-bubble-color]")) {
      option.classList.toggle("is-active", option.dataset.bubbleColor === bubble.color);
    }
  }
  function updateBubbleColorMenu() {
    if (!bubble.toolbar) return;
    const menu = bubble.toolbar.querySelector('.fairy-post-menu[data-menu-panel="color"]');
    if (!menu) return;
    const advanced = getPaletteMode() === "advanced";
    menu.classList.toggle("is-advanced-palette", advanced);
    if (advanced) {
      menu.innerHTML = advancedPaletteMenuMarkup(bubble.color);
      bindAdvancedPaletteMenu(menu, {
        getColor: () => bubble.color,
        setColor: (color) => {
          bubble.color = color;
          updateBubbleColorButton();
        }
      });
    } else {
      menu.innerHTML = BRUSH_COLORS.map((color) => `<button type="button" class="fairy-post-color-option" data-bubble-color="${color.value}" style="--swatch:${color.value}" title="${color.name}" aria-label="${color.name}"></button>`).join("");
    }
    updateBubbleColorButton();
  }
  function updateBubbleToolButton() {
    if (!bubble.toolbar) return;
    const button = bubble.toolbar.querySelector('[data-bubble-menu="tool"]');
    if (!button) return;
    const tool = TOOL_DEFS.find((entry) => entry.id === bubble.tool);
    button.textContent = tool?.name || "\u753B\u7B14";
    for (const option of bubble.toolbar.querySelectorAll("[data-bubble-tool]")) {
      option.classList.toggle("is-active", option.dataset.bubbleTool === bubble.tool);
    }
  }
  function updateBubbleSizeButton() {
    if (!bubble.toolbar) return;
    const button = bubble.toolbar.querySelector('[data-bubble-menu="size"]');
    if (button) button.textContent = `${bubble.tool === "text" ? bubble.textSize : bubble.size}px`;
  }
  function updateBubbleSizeMenu() {
    if (!bubble.toolbar) return;
    const menu = bubble.toolbar.querySelector('.fairy-post-menu[data-menu-panel="size"]');
    if (!menu) return;
    const isText = bubble.tool === "text";
    const advanced = getSizeControlMode() === "advanced";
    menu.classList.toggle("is-advanced-size", advanced);
    if (advanced) {
      const spec = getSizeSpec(isText ? "text" : "brush");
      menu.innerHTML = advancedSizeMenuMarkup(
        spec,
        isText ? bubble.textSize : bubble.size
      );
      bindAdvancedSizeMenu(menu, spec, {
        getValue: () => spec.kind === "text" ? bubble.textSize : bubble.size,
        setValue: (value) => {
          if (spec.kind === "text") bubble.textSize = value;
          else bubble.size = value;
          updateBubbleSizeButton();
        }
      });
      return;
    }
    if (isText) {
      menu.innerHTML = TEXT_SIZES.map((size) => `<button type="button" data-bubble-text-size="${size}">${size}px</button>`).join("");
    } else {
      menu.innerHTML = BRUSH_SIZES.map((size) => `<button type="button" data-bubble-size="${size}"><span class="fairy-post-size-line" style="height:${uiRem(size)}"></span>${size}px</button>`).join("");
    }
    for (const option of menu.querySelectorAll("[data-bubble-size]")) {
      option.classList.toggle("is-active", Number(option.dataset.bubbleSize) === bubble.size);
    }
    for (const option of menu.querySelectorAll("[data-bubble-text-size]")) {
      option.classList.toggle("is-active", Number(option.dataset.bubbleTextSize) === bubble.textSize);
    }
  }
  function renderBubbleToolbarState() {
    updateBubbleToolButton();
    updateBubbleSizeButton();
    updateBubbleSizeMenu();
    updateBubbleColorButton();
    updateBubbleUndoButton();
    updateBubbleSaveButton();
    updateBubbleVisibilityButton();
  }

  // src/bubble/text.js
  function showBubbleTextPlacementUi() {
    bubble.panel?.classList.add("is-placing");
    const bar = bubble.placementBar;
    if (!bar) return;
    bar.hidden = false;
    const step = bar.querySelector(".fairy-post-bubble-placement-step");
    const back = bar.querySelector('[data-bubble-place="back"]');
    const confirm = bar.querySelector('[data-bubble-place="confirm"]');
    if (step) step.textContent = "\u8F93\u5165\u3001\u62D6\u52A8\u4E0E\u65CB\u8F6C";
    if (back) back.hidden = true;
    if (confirm) {
      confirm.textContent = "\u786E\u5B9A\u6587\u5B57";
      confirm.title = "\u5C06\u6587\u5B57\u5199\u5165\u753B\u677F";
    }
  }
  function hideBubbleTextPlacementUi() {
    if (bubble.placement) return;
    bubble.panel?.classList.remove("is-placing");
    if (bubble.placementBar) bubble.placementBar.hidden = true;
  }
  function updateBubbleTextGeometry(editor) {
    if (!editor) return;
    editor.overlay.style.left = uiRem(editor.x);
    editor.overlay.style.top = uiRem(editor.y);
    editor.overlay.style.width = uiRem(editor.boxW);
    editor.overlay.style.height = uiRem(editor.boxH);
    editor.overlay.style.transform = `rotate(${editor.rotation}deg)`;
    editor.content.style.fontFamily = editor.fontFamily;
    editor.content.style.fontSize = uiRem(editor.fontSize);
    editor.content.style.color = editor.color;
    editor.content.style.lineHeight = uiRem(editor.lineHeight);
    editor.content.style.padding = uiRem(TEXT_PAD);
  }
  function measureBubbleTextEditor(editor) {
    if (!editor || !bubble.ctx) return;
    let raw = String(editor.content.innerText || "").replace(/\r/g, "").replace(/\u00a0/g, " ");
    raw = raw.replace(/\n+$/, "");
    const lines = raw.length ? raw.split("\n") : [""];
    const ctx = bubble.ctx;
    ctx.save();
    ctx.font = `${editor.fontSize}px ${editor.fontFamily}`;
    let maxWidth = 0;
    for (const line of lines) {
      maxWidth = Math.max(maxWidth, ctx.measureText(line).width);
    }
    ctx.restore();
    editor.lineHeight = Math.round(editor.fontSize * 1.25);
    editor.lines = lines;
    editor.boxW = Math.min(BOARD_SIZE, Math.max(64, Math.ceil(maxWidth) + TEXT_PAD * 2));
    editor.boxH = Math.min(BOARD_SIZE, Math.max(
      editor.lineHeight + TEXT_PAD * 2,
      lines.length * editor.lineHeight + TEXT_PAD * 2
    ));
    editor.x = clamp(editor.x, 0, Math.max(0, BOARD_SIZE - editor.boxW));
    editor.y = clamp(editor.y, 0, Math.max(0, BOARD_SIZE - editor.boxH));
    updateBubbleTextGeometry(editor);
  }
  function cancelBubbleText() {
    if (!bubble.textEditor) return;
    const editor = bubble.textEditor;
    bubble.textEditor = null;
    editor.overlay.remove();
    hideBubbleTextPlacementUi();
  }
  function commitBubbleText() {
    if (!bubble.textEditor) return;
    const editor = bubble.textEditor;
    bubble.textEditor = null;
    const text = String(editor.content.innerText || "");
    editor.overlay.remove();
    hideBubbleTextPlacementUi();
    if (!text.trim()) return;
    pushBubbleHistory();
    const ctx = bubble.ctx;
    if (!ctx) return;
    ctx.save();
    ctx.translate(editor.x + editor.boxW / 2, editor.y + editor.boxH / 2);
    ctx.rotate(editor.rotation * Math.PI / 180);
    ctx.font = `${editor.fontSize}px ${editor.fontFamily}`;
    ctx.fillStyle = editor.color;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const lines = editor.lines?.length ? editor.lines : text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(
        lines[i],
        -editor.boxW / 2 + TEXT_PAD,
        -editor.boxH / 2 + TEXT_PAD + i * editor.lineHeight + editor.lineHeight / 2
      );
    }
    ctx.restore();
    setBubbleDirty(true);
    scheduleBubbleSizeUpdate();
  }
  function startBubbleText(point) {
    if (bubble.placement) return;
    commitBubbleText();
    closeBubbleMenus();
    const board = bubble.panel?.querySelector(".fairy-post-bubble-board");
    if (!board) return;
    const overlay = document.createElement("div");
    overlay.className = "fairy-post-bubble-text-overlay";
    overlay.innerHTML = `
<div class="fairy-post-bubble-text-drag" title="\u62D6\u52A8\u6587\u5B57">\u62D6\u52A8</div>
<div class="fairy-post-bubble-text-content" contenteditable="true" spellcheck="false" data-placeholder="\u8F93\u5165\u6587\u5B57"></div>
<button type="button" class="fairy-post-bubble-text-rotate" title="\u62D6\u52A8\u65CB\u8F6C\u6587\u5B57">\u21BB</button>`;
    const content = overlay.querySelector(".fairy-post-bubble-text-content");
    const dragHandle = overlay.querySelector(".fairy-post-bubble-text-drag");
    const rotateHandle = overlay.querySelector(".fairy-post-bubble-text-rotate");
    const editor = {
      overlay,
      content,
      x: point.x,
      y: point.y,
      color: bubble.color,
      fontSize: bubble.textSize,
      fontFamily: getBubbleFontFamily(),
      lines: [""],
      rotation: 0,
      boxW: 64,
      boxH: 38,
      lineHeight: Math.round(bubble.textSize * 1.25),
      drag: null,
      rotate: null
    };
    bubble.textEditor = editor;
    overlay.style.color = bubble.color;
    board.appendChild(overlay);
    measureBubbleTextEditor(editor);
    content.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        commitBubbleText();
      }
    });
    content.addEventListener("input", () => measureBubbleTextEditor(editor));
    content.addEventListener("paste", (event) => {
      event.preventDefault();
      const text = event.clipboardData?.getData("text/plain") || "";
      if (!text) return;
      try {
        if (!document.execCommand("insertText", false, text)) {
          const selection = window.getSelection();
          if (selection && selection.rangeCount) {
            selection.deleteFromDocument();
            const range = selection.getRangeAt(0);
            range.insertNode(document.createTextNode(text));
            range.collapse(false);
            selection.removeAllRanges();
            selection.addRange(range);
          }
        }
      } catch {
      }
      measureBubbleTextEditor(editor);
    });
    dragHandle.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const board2 = bubble.panel?.querySelector(".fairy-post-bubble-board");
      const rect = board2?.getBoundingClientRect();
      editor.drag = {
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: editor.x,
        startY: editor.y,
        scale: rect && rect.width ? BOARD_SIZE / rect.width : 1
      };
      try {
        dragHandle.setPointerCapture(event.pointerId);
      } catch {
      }
    });
    dragHandle.addEventListener("pointermove", (event) => {
      if (!editor.drag) return;
      event.preventDefault();
      event.stopPropagation();
      editor.x = clamp(
        editor.drag.startX + (event.clientX - editor.drag.startClientX) * editor.drag.scale,
        0,
        Math.max(0, BOARD_SIZE - editor.boxW)
      );
      editor.y = clamp(
        editor.drag.startY + (event.clientY - editor.drag.startClientY) * editor.drag.scale,
        0,
        Math.max(0, BOARD_SIZE - editor.boxH)
      );
      updateBubbleTextGeometry(editor);
    });
    const endDrag = (event) => {
      if (!editor.drag) return;
      editor.drag = null;
      try {
        dragHandle.releasePointerCapture(event.pointerId);
      } catch {
      }
    };
    dragHandle.addEventListener("pointerup", endDrag);
    dragHandle.addEventListener("pointercancel", endDrag);
    rotateHandle.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = overlay.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      editor.rotate = {
        centerX,
        centerY,
        startAngle: Math.atan2(event.clientY - centerY, event.clientX - centerX),
        startRotation: editor.rotation
      };
      try {
        rotateHandle.setPointerCapture(event.pointerId);
      } catch {
      }
    });
    rotateHandle.addEventListener("pointermove", (event) => {
      if (!editor.rotate) return;
      event.preventDefault();
      event.stopPropagation();
      const angle = Math.atan2(
        event.clientY - editor.rotate.centerY,
        event.clientX - editor.rotate.centerX
      );
      let delta = angle - editor.rotate.startAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      editor.rotation = editor.rotate.startRotation + delta * 180 / Math.PI;
      updateBubbleTextGeometry(editor);
    });
    const endRotate = (event) => {
      if (!editor.rotate) return;
      editor.rotate = null;
      try {
        rotateHandle.releasePointerCapture(event.pointerId);
      } catch {
      }
    };
    rotateHandle.addEventListener("pointerup", endRotate);
    rotateHandle.addEventListener("pointercancel", endRotate);
    showBubbleTextPlacementUi();
    content.focus();
  }

  // src/bubble/placement.js
  function fitBubbleImageRect(width, height) {
    const pad = STAGE_PAD;
    const available = BOARD_SIZE - pad * 2;
    const scale = Math.min(available / width, available / height);
    const w = Math.max(1, width * scale);
    const h = Math.max(1, height * scale);
    return {
      x: (BOARD_SIZE - w) / 2,
      y: (BOARD_SIZE - h) / 2,
      w,
      h
    };
  }
  function getBubbleStagePoint(event) {
    const rect = bubble.stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: clamp((event.clientX - rect.left) * BOARD_SIZE / rect.width, 0, BOARD_SIZE),
      y: clamp((event.clientY - rect.top) * BOARD_SIZE / rect.height, 0, BOARD_SIZE)
    };
  }
  function getBubblePlacementRect() {
    const placement = bubble.placement;
    if (!placement) return { x: 0, y: 0, w: 0, h: 0 };
    return {
      x: placement.x,
      y: placement.y,
      w: placement.croppedW * placement.scale,
      h: placement.croppedH * placement.scale
    };
  }
  function hitBubbleImageCorner(rect, point) {
    const radius = 16;
    const corners = [
      [rect.x, rect.y, "lt"],
      [rect.x + rect.w, rect.y, "rt"],
      [rect.x, rect.y + rect.h, "lb"],
      [rect.x + rect.w, rect.y + rect.h, "rb"]
    ];
    for (const [x, y, name] of corners) {
      if (Math.hypot(point.x - x, point.y - y) <= radius) return name;
    }
    return null;
  }
  function drawBubbleStageHandles(ctx, rect) {
    ctx.save();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.setLineDash([]);
    const corners = [
      [rect.x, rect.y],
      [rect.x + rect.w, rect.y],
      [rect.x, rect.y + rect.h],
      [rect.x + rect.w, rect.y + rect.h]
    ];
    for (const [x, y] of corners) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 1.5;
      ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.strokeRect(x - 5.5, y - 5.5, 11, 11);
    }
    ctx.restore();
  }
  function renderBubbleStage() {
    const placement = bubble.placement;
    const ctx = bubble.stageCtx;
    if (!placement || !ctx || !bubble.stage) return;
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    ctx.drawImage(bubble.canvas, 0, 0);
    if (placement.stage === 1) {
      const imageRect = placement.imageRect;
      ctx.drawImage(
        placement.source,
        imageRect.x,
        imageRect.y,
        imageRect.w,
        imageRect.h
      );
      const crop = placement.crop;
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      ctx.fillRect(0, 0, BOARD_SIZE, crop.y);
      ctx.fillRect(0, crop.y + crop.h, BOARD_SIZE, BOARD_SIZE - crop.y - crop.h);
      ctx.fillRect(0, crop.y, crop.x, crop.h);
      ctx.fillRect(crop.x + crop.w, crop.y, BOARD_SIZE - crop.x - crop.w, crop.h);
      drawBubbleStageHandles(ctx, crop);
    } else if (placement.croppedCanvas) {
      const rect = getBubblePlacementRect();
      ctx.drawImage(placement.croppedCanvas, rect.x, rect.y, rect.w, rect.h);
      drawBubbleStageHandles(ctx, rect);
    }
  }
  function updateBubblePlacementBar() {
    const placement = bubble.placement;
    const bar = bubble.placementBar;
    if (!bar || !placement) return;
    const step = bar.querySelector(".fairy-post-bubble-placement-step");
    const back = bar.querySelector('[data-bubble-place="back"]');
    const confirm = bar.querySelector('[data-bubble-place="confirm"]');
    if (step) step.textContent = placement.stage === 1 ? "1/2 \u88C1\u526A" : "2/2 \u4F4D\u7F6E\u4E0E\u7F29\u653E";
    if (back) back.hidden = placement.stage !== 2;
    if (confirm) {
      confirm.textContent = placement.stage === 1 ? "\u4E0B\u4E00\u6B65" : "\u786E\u5B9A\u653E\u7F6E";
      confirm.title = placement.stage === 1 ? "\u786E\u8BA4\u88C1\u526A\u5E76\u8FDB\u5165\u4F4D\u7F6E\u8C03\u6574" : "\u786E\u8BA4\u653E\u7F6E";
    }
  }
  function showBubblePlacementUi() {
    bubble.panel?.classList.add("is-placing");
    if (bubble.stage) bubble.stage.hidden = false;
    if (bubble.placementBar) bubble.placementBar.hidden = false;
    updateBubblePlacementBar();
  }
  function hideBubblePlacementUi() {
    bubble.panel?.classList.remove("is-placing");
    if (bubble.stage) bubble.stage.hidden = true;
    if (bubble.placementBar) bubble.placementBar.hidden = true;
    bubble.placementDrag = null;
  }
  function cancelBubbleImagePlacement() {
    const placement = bubble.placement;
    if (!placement) return;
    try {
      placement.cleanup?.();
    } catch {
    }
    bubble.placement = null;
    bubble.stageCtx?.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    hideBubblePlacementUi();
  }
  function confirmBubbleCrop() {
    const placement = bubble.placement;
    if (!placement || placement.stage !== 1) return;
    const imageRect = placement.imageRect;
    const crop = placement.crop;
    const sx = clamp((crop.x - imageRect.x) / imageRect.w * placement.sourceW, 0, placement.sourceW - 1);
    const sy = clamp((crop.y - imageRect.y) / imageRect.h * placement.sourceH, 0, placement.sourceH - 1);
    const sw = clamp(crop.w / imageRect.w * placement.sourceW, 1, placement.sourceW - sx);
    const sh = clamp(crop.h / imageRect.h * placement.sourceH, 1, placement.sourceH - sy);
    let cw = Math.max(1, Math.round(sw));
    let ch = Math.max(1, Math.round(sh));
    const cropScale = Math.min(1, MAX_CROP_DIMENSION / Math.max(cw, ch));
    cw = Math.max(1, Math.round(cw * cropScale));
    ch = Math.max(1, Math.round(ch * cropScale));
    const cropped = document.createElement("canvas");
    cropped.width = cw;
    cropped.height = ch;
    const croppedCtx = cropped.getContext("2d");
    if (!croppedCtx) {
      setBubbleStatus("\u88C1\u526A\u5931\u8D25");
      return;
    }
    croppedCtx.drawImage(placement.source, sx, sy, sw, sh, 0, 0, cw, ch);
    placement.croppedCanvas = cropped;
    placement.croppedW = cw;
    placement.croppedH = ch;
    placement.stage = 2;
    placement.stageChangedAt = Date.now();
    const maxScale = Math.min(BOARD_SIZE / cw, BOARD_SIZE / ch);
    placement.maxScale = Math.max(0.01, maxScale);
    placement.minScale = Math.max(0.01, placement.maxScale * 0.2);
    placement.scale = Math.min(1, placement.maxScale);
    placement.x = (BOARD_SIZE - cw * placement.scale) / 2;
    placement.y = (BOARD_SIZE - ch * placement.scale) / 2;
    placement.drag = null;
    updateBubblePlacementBar();
    renderBubbleStage();
  }
  function backToBubbleCrop() {
    const placement = bubble.placement;
    if (!placement || placement.stage !== 2) return;
    placement.stage = 1;
    placement.croppedCanvas = null;
    placement.croppedW = 0;
    placement.croppedH = 0;
    placement.drag = null;
    placement.stageChangedAt = Date.now();
    updateBubblePlacementBar();
    renderBubbleStage();
  }
  function commitBubbleImagePlacement() {
    const placement = bubble.placement;
    if (!placement || placement.stage !== 2 || !placement.croppedCanvas) return;
    const rect = getBubblePlacementRect();
    const ctx = bubble.ctx;
    if (!ctx) return;
    pushBubbleHistory();
    ctx.save();
    ctx.drawImage(placement.croppedCanvas, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
    setBubbleDirty(true);
    scheduleBubbleSizeUpdate();
    try {
      placement.cleanup?.();
    } catch {
    }
    bubble.placement = null;
    bubble.stageCtx?.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    hideBubblePlacementUi();
    setBubbleStatus("");
  }
  function handleBubblePlacementAction(action) {
    if (bubble.textEditor) {
      if (action === "cancel") cancelBubbleText();
      else if (action === "confirm") commitBubbleText();
      return;
    }
    const placement = bubble.placement;
    if (!placement) return;
    if (action === "cancel") {
      cancelBubbleImagePlacement();
    } else if (action === "back") {
      backToBubbleCrop();
    } else if (action === "confirm") {
      if (placement.stage === 1) confirmBubbleCrop();
      else commitBubbleImagePlacement();
    }
  }
  function onBubbleStagePointerDown(event) {
    const placement = bubble.placement;
    if (!placement) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const point = getBubbleStagePoint(event);
    if (placement.stage === 1) {
      const corner = hitBubbleImageCorner(placement.crop, point);
      if (!corner) return;
      placement.drag = {
        type: "crop",
        corner,
        startCrop: { ...placement.crop }
      };
    } else {
      const rect = getBubblePlacementRect();
      const corner = hitBubbleImageCorner(rect, point);
      const inside = point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
      if (corner) {
        placement.drag = {
          type: "scale",
          corner,
          startRect: { ...rect }
        };
      } else if (inside) {
        placement.drag = {
          type: "pan",
          startX: placement.x,
          startY: placement.y,
          startPoint: point
        };
      } else {
        return;
      }
    }
    try {
      bubble.stage.setPointerCapture?.(event.pointerId);
    } catch {
    }
  }
  function onBubbleStagePointerMove(event) {
    const placement = bubble.placement;
    const drag = placement?.drag;
    if (!placement || !drag) return;
    event.preventDefault();
    event.stopPropagation();
    const point = getBubbleStagePoint(event);
    if (drag.type === "crop") {
      const imageRect = placement.imageRect;
      const start = drag.startCrop;
      const minW = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.w));
      const minH = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.h));
      let left = start.x;
      let top = start.y;
      let right = start.x + start.w;
      let bottom = start.y + start.h;
      if (drag.corner.includes("l")) left = clamp(point.x, imageRect.x, right - minW);
      if (drag.corner.includes("r")) right = clamp(point.x, left + minW, imageRect.x + imageRect.w);
      if (drag.corner.includes("t")) top = clamp(point.y, imageRect.y, bottom - minH);
      if (drag.corner.includes("b")) bottom = clamp(point.y, top + minH, imageRect.y + imageRect.h);
      placement.crop = { x: left, y: top, w: right - left, h: bottom - top };
    } else if (drag.type === "pan") {
      const rect = getBubblePlacementRect();
      const maxX = Math.max(0, BOARD_SIZE - rect.w);
      const maxY = Math.max(0, BOARD_SIZE - rect.h);
      placement.x = clamp(drag.startX + (point.x - drag.startPoint.x), 0, maxX);
      placement.y = clamp(drag.startY + (point.y - drag.startPoint.y), 0, maxY);
    } else if (drag.type === "scale") {
      const rect = drag.startRect;
      const anchor = {
        lt: { x: rect.x + rect.w, y: rect.y + rect.h },
        rt: { x: rect.x, y: rect.y + rect.h },
        lb: { x: rect.x + rect.w, y: rect.y },
        rb: { x: rect.x, y: rect.y }
      }[drag.corner];
      if (anchor) {
        const scaleX = Math.abs(point.x - anchor.x) / placement.croppedW;
        const scaleY = Math.abs(point.y - anchor.y) / placement.croppedH;
        const scale = clamp(Math.max(scaleX, scaleY), placement.minScale, placement.maxScale);
        const w = placement.croppedW * scale;
        const h = placement.croppedH * scale;
        let x = anchor.x;
        let y = anchor.y;
        if (drag.corner.includes("l")) x = anchor.x - w;
        if (drag.corner.includes("t")) y = anchor.y - h;
        placement.scale = scale;
        placement.x = clamp(x, 0, Math.max(0, BOARD_SIZE - w));
        placement.y = clamp(y, 0, Math.max(0, BOARD_SIZE - h));
      }
    }
    renderBubbleStage();
  }
  function onBubbleStagePointerUp(event) {
    const placement = bubble.placement;
    if (!placement || !placement.drag) return;
    placement.drag = null;
    try {
      bubble.stage.releasePointerCapture?.(event.pointerId);
    } catch {
    }
  }
  async function startBubbleImagePlacement(blob) {
    if (!blob || blob.type && !blob.type.startsWith("image/")) throw new Error("\u4E0D\u662F\u56FE\u7247\u6587\u4EF6");
    if (blob.size > MAX_IMAGE_FILE_BYTES) throw new Error("\u56FE\u7247\u6587\u4EF6\u592A\u5927");
    if (String(blob.type || "").toLowerCase().startsWith("image/svg") || String(blob.name || "").toLowerCase().endsWith(".svg")) {
      throw new Error("\u6682\u4E0D\u652F\u6301 SVG \u56FE\u7247");
    }
    if (bubble.placement) cancelBubbleImagePlacement();
    if (bubble.textEditor) commitBubbleText();
    bubble.imageLoading = true;
    let loaded = null;
    try {
      loaded = await decodeImageSource(blob);
      const source = loaded.source;
      const width = Number(source.naturalWidth || source.width) || 0;
      const height = Number(source.naturalHeight || source.height) || 0;
      if (!width || !height) throw new Error("\u56FE\u7247\u5C3A\u5BF8\u65E0\u6548");
      if (width * height > MAX_IMAGE_PIXELS) throw new Error("\u56FE\u7247\u50CF\u7D20\u5C3A\u5BF8\u592A\u5927");
      const imageRect = fitBubbleImageRect(width, height);
      bubble.placement = {
        source,
        cleanup: loaded.cleanup,
        sourceW: width,
        sourceH: height,
        imageRect,
        crop: { ...imageRect },
        croppedCanvas: null,
        croppedW: 0,
        croppedH: 0,
        stage: 1,
        x: 0,
        y: 0,
        scale: 1,
        minScale: 1,
        maxScale: 1,
        drag: null,
        stageChangedAt: Date.now()
      };
      bubble.imageLoading = false;
      showBubblePlacementUi();
      renderBubbleStage();
    } catch (error) {
      loaded?.cleanup?.();
      throw error;
    } finally {
      bubble.imageLoading = false;
    }
  }
  async function insertBubbleImageFromFile(file) {
    try {
      closeBubbleMenus();
      await startBubbleImagePlacement(file);
    } catch (error) {
      console.warn("[FairyPost] bubble image file failed", error);
      setBubbleStatus(error?.message || "\u56FE\u7247\u63D2\u5165\u5931\u8D25");
    }
  }
  async function insertBubbleImageFromClipboard() {
    try {
      closeBubbleMenus();
      if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
        throw new Error("\u526A\u8D34\u677F\u4E0D\u53EF\u7528");
      }
      const items = await navigator.clipboard.read();
      let blob = null;
      for (const item of items) {
        const type = item.types.find((value) => value.startsWith("image/"));
        if (type) {
          blob = await item.getType(type);
          break;
        }
      }
      if (!blob) throw new Error("\u526A\u8D34\u677F\u4E2D\u6CA1\u6709\u56FE\u7247");
      await startBubbleImagePlacement(blob);
    } catch (error) {
      console.warn("[FairyPost] bubble clipboard image failed", error);
      setBubbleStatus(error?.message || "\u526A\u8D34\u677F\u56FE\u7247\u8BFB\u53D6\u5931\u8D25");
    }
  }
  async function insertBubbleImageFromUrl() {
    const input = bubble.panel?.querySelector(".fairy-post-image-url input");
    const url = String(input?.value || "").trim();
    if (!/^https?:\/\//i.test(url)) {
      setBubbleStatus("\u8BF7\u8F93\u5165 http:// \u6216 https:// \u56FE\u7247\u94FE\u63A5");
      return;
    }
    try {
      closeBubbleMenus();
      const response = await fetch(url, { mode: "cors", cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      await startBubbleImagePlacement(blob);
    } catch (error) {
      console.warn("[FairyPost] bubble url image failed", error);
      setBubbleStatus(error?.message || "\u5916\u90E8\u56FE\u7247\u52A0\u8F7D\u5931\u8D25");
    }
  }

  // src/bubble/actions.js
  function saveBubblePreview() {
    if (!bubble.canvas || !bubble.previewCtx) return;
    let contentBase64 = "";
    let clipped = null;
    try {
      clipped = createBubbleClippedCanvas();
      if (!clipped) throw new Error("\u88C1\u526A\u5931\u8D25");
      contentBase64 = clipped.toDataURL("image/png").split(",")[1] || "";
    } catch {
      setBubbleStatus("\u56FE\u7247\u7F16\u7801\u5931\u8D25");
      return;
    }
    if (!contentBase64) {
      setBubbleStatus("\u56FE\u7247\u7F16\u7801\u5931\u8D25");
      return;
    }
    if (contentBase64.length > BUBBLE_SIZE_LIMIT) {
      setBubbleStatus("\u6C14\u6CE1\u5185\u5BB9\u8D85\u8FC7120KB\uFF0C\u65E0\u6CD5\u4FDD\u5B58");
      return;
    }
    try {
      bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      bubble.previewCtx.drawImage(clipped, 0, 0);
    } catch {
      setBubbleStatus("\u4FDD\u5B58\u5931\u8D25");
      return;
    }
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (bubble.savedContentImage === image) {
        rebuildBubbleCharacter(selfMemberNumber3());
      }
    };
    image.src = `data:image/png;base64,${contentBase64}`;
    bubble.savedContentBase64 = contentBase64;
    bubble.savedContentImage = image;
    updateBubbleVisibilityButton();
    announceBubble();
    setBubbleStatus("");
  }
  async function importBubbleFromCurrent() {
    if (!bubble.savedContentBase64) {
      setBubbleStatus("\u5F53\u524D\u6CA1\u6709\u6C14\u6CE1\u5185\u5BB9");
      return;
    }
    try {
      const bytes = base64ToBytes(bubble.savedContentBase64);
      await startBubbleImagePlacement(new Blob([bytes], { type: "image/png" }));
    } catch (error) {
      console.warn("[FairyPost] bubble current-content import failed", error);
      setBubbleStatus(error?.message || "\u5BFC\u5165\u5931\u8D25");
    }
  }
  async function exportBubbleBoard() {
    if (!bubble.canvas) {
      setBubbleStatus("\u5BFC\u51FA\u5931\u8D25");
      return;
    }
    try {
      const result = await saveCanvasImage(bubble.canvas, {
        suggestedName: "FairyPost-bubble"
      });
      if (!result?.cancelled) setBubbleStatus("\u5DF2\u5BFC\u51FA\u5F53\u524D\u753B\u677F");
    } catch (error) {
      console.warn("[FairyPost] bubble export failed", error);
      setBubbleStatus("\u5BFC\u51FA\u5931\u8D25");
    }
  }
  function deleteBubblePreview() {
    if (!bubble.previewCtx) return;
    bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    bubble.savedContentBase64 = "";
    bubble.savedContentImage = null;
    bubble.visible = true;
    updateBubbleVisibilityButton();
    rebuildBubbleCharacter(selfMemberNumber3());
    announceBubble();
    setBubbleStatus("");
  }
  function toggleBubbleVisibility() {
    if (!bubble.savedContentBase64) return;
    bubble.visible = !bubble.visible;
    rebuildBubbleCharacter(selfMemberNumber3());
    updateBubbleVisibilityButton();
    announceBubble();
  }

  // src/bubble/tools.js
  function getBubblePoint(event) {
    const rect = bubble.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: clamp((event.clientX - rect.left) * BOARD_SIZE / rect.width, 0, BOARD_SIZE),
      y: clamp((event.clientY - rect.top) * BOARD_SIZE / rect.height, 0, BOARD_SIZE)
    };
  }
  function drawBubbleDot(point) {
    const ctx = bubble.ctx;
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(point.x, point.y, bubble.size / 2, 0, Math.PI * 2);
    ctx.fillStyle = bubble.color;
    ctx.fill();
  }
  function drawBubbleSegment(point) {
    const ctx = bubble.ctx;
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(bubble.lastX, bubble.lastY);
    ctx.lineTo(point.x, point.y);
    ctx.strokeStyle = bubble.color;
    ctx.lineWidth = bubble.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    bubble.lastX = point.x;
    bubble.lastY = point.y;
  }
  function drawBubbleShape(start, end) {
    const ctx = bubble.ctx;
    if (!ctx) return;
    const left = Math.min(start.x, end.x);
    const top = Math.min(start.y, end.y);
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    ctx.save();
    ctx.strokeStyle = bubble.color;
    ctx.fillStyle = bubble.color;
    ctx.lineWidth = bubble.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (bubble.tool === "line") {
      if (width > 0.01 || height > 0.01) {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    } else if (bubble.tool === "rect") {
      if (width > 0.01 || height > 0.01) ctx.strokeRect(left, top, width, height);
    } else if (bubble.tool === "ellipse") {
      if (width > 0.01 && height > 0.01) {
        const centerX = left + width / 2;
        const centerY = top + height / 2;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, width / 2, height / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function hexToRgba(hex) {
    const match = /^#([0-9a-f]{6})$/i.exec(String(hex));
    if (!match) return [0, 0, 0, 255];
    const value = Number.parseInt(match[1], 16);
    return [value >> 16 & 255, value >> 8 & 255, value & 255, 255];
  }
  function floodFillBubble(point) {
    const ctx = bubble.ctx;
    if (!ctx) return;
    const imageData = ctx.getImageData(0, 0, BOARD_SIZE, BOARD_SIZE);
    const data = imageData.data;
    const sx = Math.floor(point.x);
    const sy = Math.floor(point.y);
    if (sx < 0 || sy < 0 || sx >= BOARD_SIZE || sy >= BOARD_SIZE) return;
    const start = (sy * BOARD_SIZE + sx) * 4;
    const target = [data[start], data[start + 1], data[start + 2], data[start + 3]];
    const fill = hexToRgba(bubble.color);
    if (Math.abs(target[0] - fill[0]) <= 2 && Math.abs(target[1] - fill[1]) <= 2 && Math.abs(target[2] - fill[2]) <= 2 && target[3] === 255) {
      return;
    }
    const tolerance = 32;
    const total = BOARD_SIZE * BOARD_SIZE;
    const visited = new Uint8Array(total);
    const stack = [sy * BOARD_SIZE + sx];
    const matches = (pixelIndex) => {
      const index = pixelIndex * 4;
      return Math.abs(data[index] - target[0]) <= tolerance && Math.abs(data[index + 1] - target[1]) <= tolerance && Math.abs(data[index + 2] - target[2]) <= tolerance && Math.abs(data[index + 3] - target[3]) <= tolerance;
    };
    while (stack.length) {
      const pixelIndex = stack.pop();
      if (visited[pixelIndex]) continue;
      const y = Math.floor(pixelIndex / BOARD_SIZE);
      let left = pixelIndex - y * BOARD_SIZE;
      let right = left;
      while (left > 0 && !visited[y * BOARD_SIZE + left - 1] && matches(y * BOARD_SIZE + left - 1)) {
        left -= 1;
      }
      while (right < BOARD_SIZE - 1 && !visited[y * BOARD_SIZE + right + 1] && matches(y * BOARD_SIZE + right + 1)) {
        right += 1;
      }
      for (let x = left; x <= right; x++) {
        const index = y * BOARD_SIZE + x;
        visited[index] = 1;
        const offset = index * 4;
        data[offset] = fill[0];
        data[offset + 1] = fill[1];
        data[offset + 2] = fill[2];
        data[offset + 3] = 255;
      }
      for (let x = left; x <= right; x++) {
        if (y > 0) {
          const above = (y - 1) * BOARD_SIZE + x;
          if (!visited[above] && matches(above)) stack.push(above);
        }
        if (y < BOARD_SIZE - 1) {
          const below = (y + 1) * BOARD_SIZE + x;
          if (!visited[below] && matches(below)) stack.push(below);
        }
      }
    }
    ctx.putImageData(imageData, 0, 0);
    setBubbleDirty(true);
    scheduleBubbleSizeUpdate();
  }
  function onBubblePointerDown(event) {
    if (!bubble.ctx || bubble.imageLoading) return;
    if (bubble.placement) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    closeBubbleMenus();
    if (bubble.textEditor) commitBubbleText();
    const point = getBubblePoint(event);
    if (bubble.tool === "text") {
      startBubbleText(point);
      return;
    }
    if (bubble.tool === "bucket") {
      pushBubbleHistory();
      floodFillBubble(point);
      return;
    }
    try {
      bubble.canvas.setPointerCapture?.(event.pointerId);
    } catch {
    }
    bubble.drawing = true;
    bubble.startX = point.x;
    bubble.startY = point.y;
    bubble.lastX = point.x;
    bubble.lastY = point.y;
    if (bubble.tool === "brush") {
      pushBubbleHistory();
      drawBubbleDot(point);
      setBubbleDirty(true);
      scheduleBubbleSizeUpdate();
      return;
    }
    try {
      bubble.snapshot = bubble.ctx.getImageData(0, 0, BOARD_SIZE, BOARD_SIZE);
    } catch {
      bubble.snapshot = null;
      bubble.drawing = false;
    }
  }
  function onBubblePointerMove(event) {
    if (!bubble.drawing || !bubble.ctx) return;
    event.preventDefault();
    event.stopPropagation();
    const points = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : null;
    const events = points && points.length ? points : [event];
    if (bubble.tool === "brush") {
      for (const item of events) drawBubbleSegment(getBubblePoint(item));
      scheduleBubbleSizeUpdate();
      return;
    }
    if (!bubble.snapshot) return;
    const point = getBubblePoint(events[events.length - 1]);
    bubble.ctx.putImageData(bubble.snapshot, 0, 0);
    drawBubbleShape({ x: bubble.startX, y: bubble.startY }, point);
  }
  function onBubblePointerUp(event) {
    if (!bubble.drawing) return;
    const cancelled = event.type === "pointercancel";
    if (bubble.tool !== "brush") {
      if (bubble.ctx && bubble.snapshot) {
        bubble.ctx.putImageData(bubble.snapshot, 0, 0);
        if (!cancelled) {
          const point = getBubblePoint(event);
          drawBubbleShape({ x: bubble.startX, y: bubble.startY }, point);
          const moved = Math.abs(point.x - bubble.startX) > 0.5 || Math.abs(point.y - bubble.startY) > 0.5;
          if (moved) {
            pushBubbleHistory(bubble.snapshot, bubble.dirty);
            setBubbleDirty(true);
          }
        }
      }
      bubble.snapshot = null;
    }
    bubble.drawing = false;
    try {
      bubble.canvas.releasePointerCapture?.(event.pointerId);
    } catch {
    }
    scheduleBubbleSizeUpdate();
  }
  function undoBubble() {
    if (!bubble.ctx || bubble.textEditor || bubble.placement) return;
    updateBubbleUndoButton();
    const entry = bubble.history.pop();
    if (!entry) {
      updateBubbleUndoButton();
      return;
    }
    try {
      bubble.ctx.putImageData(entry.imageData, 0, 0);
    } catch {
    }
    setBubbleDirty(entry.dirty);
    updateBubbleUndoButton();
    scheduleBubbleSizeUpdate();
  }
  async function copyBubbleBoardToClipboard() {
    if (!bubble.canvas) return;
    try {
      await copyCanvasToClipboard(bubble.canvas);
    } catch (error) {
      console.warn("[FairyPost] bubble clipboard copy failed", error);
      if (error?.name === "NotAllowedError") {
        setBubbleStatus("\u65E0\u6CD5\u5199\u5165\u526A\u8D34\u677F\uFF0C\u8BF7\u5141\u8BB8\u6743\u9650");
      } else {
        setBubbleStatus(error?.message || "\u590D\u5236\u5931\u8D25");
      }
    }
  }
  function clearBubbleBoard() {
    cancelBubbleText();
    if (!bubble.ctx) return;
    const clearHistory = getClearHistoryOnClear();
    if (!clearHistory) pushBubbleHistory();
    bubble.ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    if (clearHistory) bubble.history.length = 0;
    updateBubbleUndoButton();
    setBubbleDirty(false);
    scheduleBubbleSizeUpdate();
  }

  // src/feature/board-context-menu.js
  function createBoardContextMenu({ pluginId, contextType, copy, paste }) {
    let menuApi = null;
    function invoke(action) {
      try {
        void Promise.resolve(action()).catch((error) => {
          console.warn("[FairyPost] board context menu action failed", error);
        });
      } catch (error) {
        console.warn("[FairyPost] board context menu action failed", error);
      }
    }
    function install() {
      if (menuApi) return true;
      if (!window.ContextualMenu || typeof window.ContextualMenu.registerPlugin !== "function") {
        return false;
      }
      try {
        const api = window.ContextualMenu.registerPlugin(pluginId, "FairyPost");
        if (!api) return false;
        api.registerItems(contextType, () => [
          {
            type: "button",
            label: "\u590D\u5236",
            icon: FOLDER_MENU_ICON || FOLDER_ICON,
            callback: () => invoke(copy)
          },
          {
            type: "button",
            label: "\u7C98\u8D34",
            icon: FOLDER_MENU_ICON || FOLDER_ICON,
            callback: () => invoke(paste)
          }
        ]);
        menuApi = api;
        return true;
      } catch (error) {
        console.warn("[FairyPost] board contextual menu registration failed", error);
        return false;
      }
    }
    function show(event) {
      if (!install()) return false;
      if (!window.ContextualMenu || typeof window.ContextualMenu.show !== "function") {
        return false;
      }
      try {
        return Boolean(window.ContextualMenu.show(contextType, {}, { event }));
      } catch (error) {
        console.warn("[FairyPost] board contextual menu show failed", error);
        return false;
      }
    }
    function cleanup2() {
      try {
        menuApi?.unload?.();
      } catch (error) {
        console.warn("[FairyPost] board contextual menu unload failed", error);
      }
      menuApi = null;
    }
    return { install, show, cleanup: cleanup2 };
  }

  // src/bubble/panel.js
  var boardContextMenu = createBoardContextMenu({
    pluginId: "fairy-post-bubble-board",
    contextType: "fairyPostBubbleBoard",
    copy: copyBubbleBoardToClipboard,
    paste: insertBubbleImageFromClipboard
  });
  function onBubbleBoardContextMenu(event) {
    event.preventDefault();
    event.stopPropagation();
    boardContextMenu.show(event);
  }
  function cleanupBubbleBoardContextMenu() {
    boardContextMenu.cleanup();
  }
  function ensureBubblePanel() {
    if (bubble.panel) return bubble.panel;
    const panel = document.createElement("div");
    panel.id = BUBBLE_PANEL_ID;
    panel.className = "fairy-post-bubble-panel";
    panel.hidden = true;
    panel.innerHTML = `
<div class="fairy-post-bubble-content">
	<div class="fairy-post-bubble-column">
		<div class="fairy-post-bubble-title">\u7ED8\u5236\u533A</div>
		<div class="fairy-post-bubble-board">
			<canvas id="${CANVAS_ID2}" width="${BOARD_SIZE}" height="${BOARD_SIZE}"></canvas>
			<svg class="fairy-post-bubble-guide" viewBox="0 0 ${BOARD_SIZE} ${BOARD_SIZE}" aria-hidden="true" focusable="false">
				<path d="${BUBBLE_MASK_PATH}"></path>
			</svg>
			<canvas class="fairy-post-bubble-stage" width="${BOARD_SIZE}" height="${BOARD_SIZE}" hidden></canvas>
		</div>
	</div>
	<div class="fairy-post-bubble-column">
		<div class="fairy-post-bubble-title">\u9884\u89C8\u533A</div>
		<div class="fairy-post-bubble-preview-slot">
			<canvas id="${PREVIEW_ID}" width="${BOARD_SIZE}" height="${BOARD_SIZE}"></canvas>
		</div>
	</div>
	<div class="fairy-post-bubble-actions">
		<div class="fairy-post-bubble-settings-box">
			<div class="fairy-post-bubble-settings">
			<div class="fairy-post-bubble-setting-title">\u4F4D\u7F6E</div>
			<label class="fairy-post-bubble-setting-row" title="\u76F8\u5BF9\u89D2\u8272\u753B\u5E03\u4E2D\u5FC3\u7684\u50CF\u7D20\u504F\u79FB">
				<span>X</span>
				<input type="number" data-bubble-setting="posX" step="1" inputmode="decimal" value="${bubble.headDraft.posX}" aria-label="\u6C14\u6CE1\u4E2D\u5FC3\u504F\u79FB X">
				<span class="fairy-post-bubble-setting-unit">px</span>
			</label>
			<label class="fairy-post-bubble-setting-row" title="\u89D2\u8272\u753B\u5E03\u4E2D\u7684\u50CF\u7D20\u4F4D\u7F6E">
				<span>Y</span>
				<input type="number" data-bubble-setting="posY" step="1" inputmode="decimal" value="${bubble.headDraft.posY}" aria-label="\u6C14\u6CE1\u4F4D\u7F6E Y">
				<span class="fairy-post-bubble-setting-unit">px</span>
			</label>
			<div class="fairy-post-bubble-setting-title">\u5927\u5C0F</div>
			<label class="fairy-post-bubble-setting-row" title="\u76F8\u5BF9\u539F\u56FE 256\xD7256 \u7684\u6BD4\u4F8B">
				<span>X</span>
				<input type="number" data-bubble-setting="scaleX" step="0.0001" min="${MIN_HEAD_SCALE}" max="${MAX_HEAD_SCALE}" inputmode="decimal" value="${bubble.headDraft.scaleX}" aria-label="\u6C14\u6CE1\u5927\u5C0F X \u6BD4\u4F8B">
				<span class="fairy-post-bubble-setting-unit">\xD7</span>
			</label>
			<label class="fairy-post-bubble-setting-row" title="\u76F8\u5BF9\u539F\u56FE 256\xD7256 \u7684\u6BD4\u4F8B">
				<span>Y</span>
				<input type="number" data-bubble-setting="scaleY" step="0.0001" min="${MIN_HEAD_SCALE}" max="${MAX_HEAD_SCALE}" inputmode="decimal" value="${bubble.headDraft.scaleY}" aria-label="\u6C14\u6CE1\u5927\u5C0F Y \u6BD4\u4F8B">
				<span class="fairy-post-bubble-setting-unit">\xD7</span>
			</label>
			</div>
			<button type="button" data-bubble-action="confirm-settings" disabled title="\u786E\u8BA4\u5E76\u53D1\u9001\u4F4D\u7F6E\u4E0E\u5927\u5C0F\u8BBE\u7F6E">\u786E\u8BA4\u66F4\u6539</button>
		</div>
		<div class="fairy-post-bubble-delete-row">
			<button type="button" data-bubble-action="toggle-visibility" title="\u9690\u85CF\u6C14\u6CE1\uFF08\u6C14\u6CE1\u4ECD\u4FDD\u7559\u5728\u9884\u89C8\u533A\uFF09">\u9690\u85CF</button>
			<button type="button" class="fairy-post-bubble-delete" data-bubble-action="delete" title="\u5220\u9664\u5F53\u524D\u6C14\u6CE1">\u5220\u9664</button>
		</div>
	</div>
</div>
<div class="fairy-post-bubble-placement" hidden>
	<button type="button" data-bubble-place="cancel" title="\u53D6\u6D88\u56FE\u7247\u653E\u7F6E">\u53D6\u6D88</button>
	<button type="button" data-bubble-place="back" title="\u8FD4\u56DE\u88C1\u526A" hidden>\u4E0A\u4E00\u6B65</button>
	<span class="fairy-post-bubble-placement-step">1/2 \u88C1\u526A</span>
	<button type="button" data-bubble-place="confirm" title="\u4E0B\u4E00\u6B65">\u4E0B\u4E00\u6B65</button>
</div>
<div id="${TOOLBAR_ID2}" class="fairy-post-bubble-toolbar">
	<button type="button" data-bubble-action="close" title="\u5173\u95ED\u6C14\u6CE1\u9762\u677F">\xD7</button>
	<button type="button" data-bubble-menu="image" aria-expanded="false" title="\u63D2\u5165\u56FE\u7247">
		<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
			<rect x="3" y="4" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
			<circle cx="7.5" cy="8.5" r="1.3" fill="currentColor"/>
			<path d="m4 16 4-4 3 3 2-2 4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
			<path d="M18 15v6M15 18h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
		</svg>
	</button>
	<button type="button" data-bubble-menu="tool" aria-expanded="false" title="\u9009\u62E9\u5DE5\u5177">\u753B\u7B14</button>
	<button type="button" data-bubble-menu="size" aria-expanded="false" title="\u7EBF\u6761\u7C97\u7EC6">3px</button>
	<button type="button" data-bubble-menu="color" aria-expanded="false" title="\u8C03\u8272\u677F"><span class="fairy-post-swatch"></span>\u989C\u8272</button>
	<div id="${SIZE_METER_ID2}" class="fairy-post-bubble-size-meter" title="\u88C1\u526A\u540E\u5185\u5BB9 PNG Base64 \u5927\u5C0F" role="progressbar" aria-valuemin="0" aria-valuemax="${BUBBLE_SIZE_LIMIT}" aria-valuenow="0">
		<div id="${SIZE_TRACK_ID2}" class="fairy-post-bubble-size-track"><div id="${SIZE_FILL_ID2}" class="fairy-post-bubble-size-fill"></div></div>
		<div id="${SIZE_TEXT_ID2}" class="fairy-post-bubble-size-text">0.0KB/${formatKb2(BUBBLE_SIZE_LIMIT)}</div>
	</div>
	<button type="button" data-bubble-action="undo" disabled title="\u64A4\u9500\u4E0A\u4E00\u6B65">\u64A4\u9500 0/${HISTORY_LIMIT}</button>
	<button type="button" data-bubble-action="clear" title="\u6E05\u7A7A\u753B\u677F">\u6E05\u7A7A\u753B\u677F</button>
	<button type="button" data-bubble-action="save" disabled title="\u4FDD\u5B58\u6C14\u6CE1">\u4FDD\u5B58\u6C14\u6CE1</button>

	<div class="fairy-post-menu" data-menu-panel="tool" hidden>
		${TOOL_DEFS.map((tool) => `<button type="button" data-bubble-tool="${tool.id}">${tool.name}</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="size" hidden>
		${BRUSH_SIZES.map((size) => `<button type="button" data-bubble-size="${size}"><span class="fairy-post-size-line" style="height:${uiRem(size)}"></span>${size}px</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="color" hidden>
		${BRUSH_COLORS.map((color) => `<button type="button" class="fairy-post-color-option" data-bubble-color="${color.value}" style="--swatch:${color.value}" title="${color.name}" aria-label="${color.name}"></button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="image" hidden>
		<button type="button" class="fairy-post-export-option" data-bubble-image-source="export">\u5BFC\u51FA\u5F53\u524D\u753B\u677F</button>
		<button type="button" data-bubble-image-source="current">\u5BFC\u5165\u5F53\u524D\u6C14\u6CE1</button>
		<button type="button" data-bubble-image-source="file">\u5BFC\u5165\u672C\u5730\u6587\u4EF6</button>
		<button type="button" data-bubble-image-source="clipboard">\u5BFC\u5165\u526A\u8D34\u677F</button>
		<button type="button" data-bubble-image-source="url">\u5BFC\u5165\u5916\u90E8\u94FE\u63A5</button>
		<div class="fairy-post-image-url" data-bubble-image-url-box hidden>
			<input type="url" inputmode="url" spellcheck="false" placeholder="https://example.com/image.png">
			<button type="button" data-bubble-image-url-load>\u63D2\u5165</button>
		</div>
	</div>
</div>
<div id="${STATUS_ID2}" class="fairy-post-bubble-status" hidden><span></span></div>
<input id="${IMAGE_INPUT_ID2}" type="file" accept="${IMAGE_FILE_ACCEPT}" tabindex="-1">`;
    document.body.appendChild(panel);
    bubble.panel = panel;
    bubble.canvas = panel.querySelector(`#${CANVAS_ID2}`);
    bubble.ctx = bubble.canvas?.getContext("2d") || null;
    bubble.preview = panel.querySelector(`#${PREVIEW_ID}`);
    bubble.previewCtx = bubble.preview?.getContext("2d") || null;
    bubble.toolbar = panel.querySelector(`#${TOOLBAR_ID2}`);
    bubble.stage = panel.querySelector(".fairy-post-bubble-stage");
    bubble.stageCtx = bubble.stage?.getContext("2d") || null;
    bubble.placementBar = panel.querySelector(".fairy-post-bubble-placement");
    bubble.imageInput = panel.querySelector(`#${IMAGE_INPUT_ID2}`);
    if (!bubble.canvas || !bubble.ctx || !bubble.preview || !bubble.previewCtx || !bubble.toolbar || !bubble.stage || !bubble.stageCtx || !bubble.placementBar) {
      panel.remove();
      bubble.panel = null;
      return null;
    }
    bubble.ctx.imageSmoothingEnabled = true;
    bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    bubble.preview.style.backgroundColor = "transparent";
    restoreBubblePreviewContent();
    if (bubble.imageInput) {
      bubble.imageInput.addEventListener("change", () => {
        const file = bubble.imageInput?.files?.[0];
        if (bubble.imageInput) bubble.imageInput.value = "";
        if (file) void insertBubbleImageFromFile(file);
      });
    }
    panel.addEventListener("click", onBubblePanelClick);
    panel.addEventListener("input", onBubbleSettingsInput);
    panel.addEventListener("change", onBubbleSettingsChange);
    bubble.toolbar.addEventListener("click", onBubbleToolbarClick);
    bubble.canvas.addEventListener("pointerdown", onBubblePointerDown);
    bubble.canvas.addEventListener("pointermove", onBubblePointerMove);
    bubble.canvas.addEventListener("pointerup", onBubblePointerUp);
    bubble.canvas.addEventListener("pointercancel", onBubblePointerUp);
    bubble.canvas.addEventListener("contextmenu", onBubbleBoardContextMenu);
    if (bubble.stage) {
      bubble.stage.addEventListener("pointerdown", onBubbleStagePointerDown);
      bubble.stage.addEventListener("pointermove", onBubbleStagePointerMove);
      bubble.stage.addEventListener("pointerup", onBubbleStagePointerUp);
      bubble.stage.addEventListener("pointercancel", onBubbleStagePointerUp);
      bubble.stage.addEventListener("contextmenu", onBubbleBoardContextMenu);
    }
    const urlInput = panel.querySelector(".fairy-post-image-url input");
    urlInput?.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      event.stopPropagation();
      void insertBubbleImageFromUrl();
    });
    bubble.documentPointerHandler = (event) => {
      if (!bubble.panel || bubble.panel.hidden) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (!bubble.toolbar?.contains(target)) closeBubbleMenus();
    };
    document.addEventListener("pointerdown", bubble.documentPointerHandler, true);
    renderBubbleToolbarState();
    updateBubbleSizeMeter();
    updateBubbleHeadConfirmButton();
    return panel;
  }
  function onBubblePanelClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const placeAction = target.closest("[data-bubble-place]")?.dataset.bubblePlace;
    if (placeAction) {
      handleBubblePlacementAction(placeAction);
      return;
    }
    if (target.closest("[data-bubble-text-confirm]")) {
      commitBubbleText();
      return;
    }
    if (target.closest("[data-bubble-text-cancel]")) {
      cancelBubbleText();
      return;
    }
    const action = target.closest("[data-bubble-action]")?.dataset.bubbleAction;
    if (action === "delete") {
      deleteBubblePreview();
    } else if (action === "toggle-visibility") {
      toggleBubbleVisibility();
    } else if (action === "confirm-settings") {
      confirmBubbleHeadSettings();
    }
  }
  function onBubbleToolbarClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (bubble.placement) return;
    if (bubble.textEditor) commitBubbleText();
    const action = target.closest("[data-bubble-action]")?.dataset.bubbleAction;
    if (action === "close") {
      closeBubblePanel();
      return;
    }
    if (action === "undo") {
      undoBubble();
      return;
    }
    if (action === "clear") {
      clearBubbleBoard();
      return;
    }
    if (action === "save") {
      saveBubblePreview();
      return;
    }
    const menuButton = target.closest("[data-bubble-menu]");
    if (menuButton) {
      const name = menuButton.dataset.bubbleMenu;
      const menu = bubble.toolbar?.querySelector(`.fairy-post-menu[data-menu-panel="${name}"]`);
      if (!menu) return;
      const open = menu.hidden;
      if (open && name === "size") updateBubbleSizeMenu();
      if (open && name === "color") updateBubbleColorMenu();
      closeBubbleMenus();
      menu.hidden = !open;
      menuButton.setAttribute("aria-expanded", open ? "true" : "false");
      if (!menu.hidden && bubble.toolbar) {
        menu.style.right = "auto";
        const maxLeft = Math.max(uiPx(6), bubble.toolbar.clientWidth - menu.offsetWidth - uiPx(6));
        menu.style.left = `${Math.max(uiPx(6), Math.min(menuButton.offsetLeft, maxLeft))}px`;
      }
      return;
    }
    const imageUrlLoad = target.closest("[data-bubble-image-url-load]");
    if (imageUrlLoad && imageUrlLoad.closest(".fairy-post-menu")) {
      void insertBubbleImageFromUrl();
      return;
    }
    const imageSource = target.closest("[data-bubble-image-source]");
    if (imageSource && imageSource.closest(".fairy-post-menu")) {
      const source = imageSource.dataset.bubbleImageSource;
      if (source === "url") {
        const box = imageSource.closest(".fairy-post-menu")?.querySelector("[data-bubble-image-url-box]");
        if (box) {
          box.hidden = false;
          box.querySelector("input")?.focus();
        }
        return;
      }
      closeBubbleMenus();
      if (source === "export") void exportBubbleBoard();
      else if (source === "current") void importBubbleFromCurrent();
      else if (source === "clipboard") void insertBubbleImageFromClipboard();
      else if (source === "file") bubble.imageInput?.click();
      return;
    }
    const toolOption = target.closest("[data-bubble-tool]");
    if (toolOption && toolOption.closest(".fairy-post-menu")) {
      bubble.tool = toolOption.dataset.bubbleTool || "brush";
      closeBubbleMenus();
      updateBubbleSizeMenu();
      renderBubbleToolbarState();
      return;
    }
    const sizeOption = target.closest("[data-bubble-size]");
    if (sizeOption && sizeOption.closest(".fairy-post-menu")) {
      const size = Number(sizeOption.dataset.bubbleSize);
      if (BRUSH_SIZES.includes(size)) bubble.size = size;
      closeBubbleMenus();
      renderBubbleToolbarState();
      return;
    }
    const textSizeOption = target.closest("[data-bubble-text-size]");
    if (textSizeOption && textSizeOption.closest(".fairy-post-menu")) {
      const size = Number(textSizeOption.dataset.bubbleTextSize);
      if (TEXT_SIZES.includes(size)) bubble.textSize = size;
      closeBubbleMenus();
      renderBubbleToolbarState();
      return;
    }
    const colorOption = target.closest("[data-bubble-color]");
    if (colorOption && colorOption.closest(".fairy-post-menu")) {
      bubble.color = colorOption.dataset.bubbleColor || DEFAULT_BRUSH_COLOR;
      closeBubbleMenus();
      updateBubbleColorButton();
    }
  }
  function getBubbleAnchor() {
    const usable = (element) => {
      if (!element || element.hidden) return false;
      const style = window.getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    };
    const v2Button = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-panel="bubble"]`);
    if (v2Button) {
      if (usable(v2Button)) return v2Button;
      const moreButton = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-more]`);
      if (usable(moreButton)) return moreButton;
    }
    const launcher = getBubbleLauncher();
    if (usable(launcher)) return launcher;
    const moreLauncher = document.getElementById(MORE_LAUNCHER_ID);
    if (usable(moreLauncher)) return moreLauncher;
    return launcher;
  }
  function positionBubblePanel() {
    const panel = bubble.panel;
    if (!panel || panel.hidden) return;
    const anchor = getBubbleAnchor();
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || uiPx(668);
    const edge = uiPx(8);
    panel.style.left = `${Math.max(edge, Math.min(rect.left, window.innerWidth - panelWidth - edge))}px`;
    panel.style.top = "auto";
    panel.style.bottom = `${Math.max(edge, window.innerHeight - rect.top + edge)}px`;
    panel.style.maxHeight = `${Math.max(uiPx(180), rect.top - uiPx(16))}px`;
  }
  function positionBubblePanelUi() {
    positionBubblePanel();
  }
  function closeBubblePanel() {
    if (!bubble.panel) return;
    cancelBubbleText();
    cancelBubbleImagePlacement();
    closeBubbleMenus();
    discardBubbleHeadDraft();
    bubble.panel.hidden = true;
    getBubbleLauncher()?.setAttribute("aria-expanded", "false");
  }

  // src/bubble/remote.js
  function removeBubbleImageKey(imageKey) {
    const cached = bubble.imageCache.get(imageKey);
    bubble.imageCache.delete(imageKey);
    if (!cached?.image) return;
    cached.image.onerror = null;
    try {
      cached.image.src = "";
    } catch {
    }
  }
  function removeBubbleRemote(member) {
    const entry = bubble.remoteBubbles.get(member);
    if (!entry) return;
    bubble.remoteBubbles.delete(member);
    if (entry.imageKey) removeBubbleImageKey(entry.imageKey);
    rebuildBubbleCharacter(member);
  }
  function cleanupUnreferencedBubbleImages() {
    const referenced = /* @__PURE__ */ new Set();
    for (const [member, entry] of bubble.remoteBubbles) {
      if (entry.imageKey && bubble.imageCache.has(entry.imageKey)) {
        referenced.add(entry.imageKey);
      } else {
        bubble.remoteBubbles.delete(member);
      }
    }
    for (const key of Array.from(bubble.imageCache.keys())) {
      if (!referenced.has(key)) removeBubbleImageKey(key);
    }
  }
  function getVisibleBubbleMembers() {
    if (!window.ChatRoomData) return /* @__PURE__ */ new Set();
    const list = Array.isArray(window.ChatRoomCharacter) ? window.ChatRoomCharacter : Array.isArray(window.ChatRoomCharacterDrawlist) ? window.ChatRoomCharacterDrawlist : null;
    if (!list) return null;
    const visible = /* @__PURE__ */ new Set();
    for (const C of list) {
      const member = Number(C?.MemberNumber) || 0;
      if (member && member !== selfMemberNumber3()) visible.add(member);
    }
    return visible;
  }
  function syncBubbleRemoteVisibility(now = Date.now()) {
    const visible = getVisibleBubbleMembers();
    if (!visible) return;
    for (const [member, entry] of bubble.remoteBubbles) {
      if (visible.has(member)) {
        entry.awaySince = null;
      } else if (!entry.awaySince) {
        entry.awaySince = now;
      }
    }
  }
  function markAllBubbleRemoteAway(now = Date.now()) {
    for (const entry of bubble.remoteBubbles.values()) {
      if (!entry.awaySince) entry.awaySince = now;
    }
  }
  function pruneBubbleRemoteCache(now = Date.now()) {
    syncBubbleRemoteVisibility(now);
    for (const [member, entry] of Array.from(bubble.remoteBubbles)) {
      if (entry.awaySince && now - entry.awaySince >= 6e4) {
        removeBubbleRemote(member);
      }
    }
    cleanupUnreferencedBubbleImages();
  }
  function cleanupBubbleImageCache() {
    syncBubbleRemoteVisibility();
    const visible = getVisibleBubbleMembers();
    if (visible) {
      for (const member of Array.from(bubble.remoteBubbles.keys())) {
        if (!visible.has(member)) removeBubbleRemote(member);
      }
    }
    cleanupUnreferencedBubbleImages();
  }
  function handleBubblePacket(data, sender) {
    if (!data || data.Content !== BUBBLE_CONTENT) return false;
    const member = Number(sender?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber3()) return true;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === BUBBLE_CONTENT) : null;
    if (!entry || entry.V !== PROTO) return true;
    const base64 = typeof entry.D === "string" ? entry.D : "";
    if (!entry.Has || !base64) {
      removeBubbleRemote(member);
      return true;
    }
    if (base64.length > BUBBLE_SIZE_LIMIT || !BASE64_RE.test(base64)) return true;
    const settings = readBubbleHeadSettings(entry);
    removeBubbleRemote(member);
    const imageKey = `${member}:${++bubble.imageSequence}`;
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (bubble.imageCache.get(imageKey)?.image === image) {
        rebuildBubbleCharacter(member);
      }
    };
    image.onerror = () => {
      if (bubble.remoteBubbles.get(member)?.imageKey === imageKey) {
        removeBubbleRemote(member);
      } else if (bubble.imageCache.get(imageKey)?.image === image) {
        removeBubbleImageKey(imageKey);
      }
    };
    image.src = `data:image/png;base64,${base64}`;
    bubble.imageCache.set(imageKey, { image, receivedAt: Date.now() });
    bubble.remoteBubbles.set(member, {
      imageKey,
      ...settings,
      awaySince: null,
      at: Date.now()
    });
    return true;
  }
  function handleBubbleSettingsPacket(data, sender) {
    if (!data || data.Content !== BUBBLE_SETTINGS_CONTENT) return false;
    const member = Number(sender?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber3()) return true;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === BUBBLE_SETTINGS_CONTENT) : null;
    if (!entry || entry.V !== PROTO) return true;
    if (!entry.Has) {
      removeBubbleRemote(member);
      return true;
    }
    const current = bubble.remoteBubbles.get(member);
    if (!current) return true;
    if (!bubble.imageCache.has(current.imageKey)) {
      bubble.remoteBubbles.delete(member);
      return true;
    }
    Object.assign(current, readBubbleHeadSettings(entry), { awaySince: null });
    rebuildBubbleCharacter(member);
    return true;
  }

  // src/bubble/hooks.js
  function installBubbleHooks(api) {
    const hook = (name, priority, handler) => {
      try {
        api.hookFunction(name, priority, handler);
        return true;
      } catch (error) {
        console.warn(`[FairyPost] bubble hook ${name} failed`, error);
        return false;
      }
    };
    const layerHook = hook("CharacterAppearanceBuildCanvas", 10, (args, next) => {
      const result = next(args);
      if (bubble.layerEnabled) {
        try {
          drawBubbleOnCharacterCanvas(args[0]);
        } catch (error) {
          console.warn("[FairyPost] bubble character layer draw failed", error);
        }
      }
      return result;
    });
    const cropHook = layerHook ? hook("DrawImageEx", 10, onBubbleCharacterDraw) : false;
    bubble.layerEnabled = Boolean(layerHook && cropHook);
    hook("ChatRoomCharacterViewDrawOverlay", 10, (args, next) => {
      try {
        const C = args[0];
        if (!bubble.layerEnabled || !C || bubble.layerStatus.get(C) !== true) {
          drawBubbleOverhead(args[0], args[1], args[2], args[3]);
        }
      } catch (error) {
        console.warn("[FairyPost] bubble overhead draw failed", error);
      }
      return next(args);
    });
    hook("ChatRoomSync", 5, (args, next) => {
      const result = next(args);
      Promise.resolve(result).then(() => {
        syncBubbleRemoteVisibility();
        void loadBubbleBackground();
        announceBubble();
      }).catch(() => {
      });
      return result;
    });
    hook("ChatRoomSyncMemberJoin", 10, (args, next) => {
      const result = next(args);
      try {
        const C = args?.[0];
        const member = Number(C?.MemberNumber || C?.SourceMemberNumber || C) || 0;
        if (member && member !== selfMemberNumber3()) {
          const entry = bubble.remoteBubbles.get(member);
          if (entry) {
            entry.awaySince = null;
            rebuildBubbleCharacter(member);
          }
          sendBubbleState(member);
        }
      } catch {
      }
      return result;
    });
    hook("ChatRoomSyncMemberLeave", 10, (args, next) => {
      try {
        const raw = args?.[0];
        const member = Number(raw?.SourceMemberNumber || raw?.MemberNumber || raw) || 0;
        if (member) {
          const entry = bubble.remoteBubbles.get(member);
          if (entry && !entry.awaySince) entry.awaySince = Date.now();
        }
      } catch {
      }
      return next(args);
    });
    hook("ChatRoomUnload", 10, (args, next) => {
      markAllBubbleRemoteAway();
      return next(args);
    });
    hook("ChatRoomLeave", 10, (args, next) => {
      markAllBubbleRemoteAway();
      return next(args);
    });
    if (!bubble.cacheTimer) {
      bubble.cacheTimer = window.setInterval(() => {
        try {
          pruneBubbleRemoteCache();
        } catch {
        }
      }, 1e4);
    }
    rebuildAllBubbleCharacters();
    void loadBubbleBackground();
    setTimeout(() => {
      if (isInRoom2()) announceBubble();
    }, 1200);
  }

  // src/bubble/index.js
  function setBubblePanelCloseOthers(callback) {
    bubble.closeOthers = typeof callback === "function" ? callback : null;
  }
  function closeOtherPanelsForBubble() {
    try {
      bubble.closeOthers?.();
    } catch {
    }
  }
  function bubbleIcon() {
    return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4.2 5.2h15.6v10.4H9.6L4.2 19V5.2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M8 9.2h8M8 12.2h5.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;
  }
  function createBubbleLauncher() {
    const button = document.createElement("button");
    button.type = "button";
    button.id = BUBBLE_LAUNCHER_ID;
    button.title = "FairyPost\u6C14\u6CE1";
    button.setAttribute("aria-label", "FairyPost\u6C14\u6CE1");
    button.setAttribute("aria-expanded", "false");
    button.innerHTML = bubbleIcon();
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleBubblePanel();
    });
    return button;
  }
  function openBubblePanel() {
    closeOtherPanelsForBubble();
    const panel = ensureBubblePanel();
    if (!panel) return;
    resetBubbleHeadDraft();
    panel.hidden = false;
    getBubbleLauncher()?.setAttribute("aria-expanded", "true");
    closeBubbleMenus();
    renderBubbleToolbarState();
    updateBubbleSizeMeter();
    void loadBubbleBackground();
    positionBubblePanel();
    requestAnimationFrame(() => {
      if (bubble.panel && !bubble.panel.hidden) positionBubblePanel();
    });
  }
  function toggleBubblePanel() {
    if (bubble.panel && !bubble.panel.hidden) closeBubblePanel();
    else openBubblePanel();
  }
  function closeBubbleUi() {
    closeBubblePanel();
  }
  function isBubblePanelOpen() {
    return Boolean(bubble.panel && !bubble.panel.hidden);
  }
  function isBubbleUiTarget(target) {
    return Boolean(bubble.panel?.contains(target) || getBubbleLauncher()?.contains(target));
  }
  function cleanupBubbleUi() {
    closeBubblePanel();
    cleanupBubbleBoardContextMenu();
    if (bubble.documentPointerHandler) {
      document.removeEventListener("pointerdown", bubble.documentPointerHandler, true);
      bubble.documentPointerHandler = null;
    }
    bubble.panel?.remove();
    if (bubble.statusTimer) {
      clearTimeout(bubble.statusTimer);
      bubble.statusTimer = null;
    }
    if (bubble.sizeTimer) {
      clearTimeout(bubble.sizeTimer);
      bubble.sizeTimer = null;
    }
    bubble.panel = null;
    bubble.canvas = null;
    bubble.ctx = null;
    bubble.preview = null;
    bubble.previewCtx = null;
    bubble.toolbar = null;
    bubble.stage = null;
    bubble.stageCtx = null;
    bubble.placementBar = null;
    bubble.placement = null;
    bubble.placementDrag = null;
    bubble.imageInput = null;
    bubble.history.length = 0;
    bubble.textEditor = null;
    bubble.tool = "brush";
    bubble.size = DEFAULT_BRUSH_WIDTH;
    bubble.color = DEFAULT_BRUSH_COLOR;
    bubble.textSize = DEFAULT_TEXT_SIZE;
    bubble.dirty = false;
    bubble.drawing = false;
    markAllBubbleRemoteAway();
  }

  // src/app/packet-router.js
  function createPacketRouter() {
    const routes = /* @__PURE__ */ new Map();
    return {
      register(content, handler) {
        if (typeof content !== "string" || !content) {
          throw new Error("Packet router content must be a non-empty string");
        }
        if (typeof handler !== "function") {
          throw new Error(`Packet route for ${content} must be a function`);
        }
        if (routes.has(content)) {
          throw new Error(`Duplicate packet route: ${content}`);
        }
        routes.set(content, handler);
      },
      has(content) {
        return routes.has(content);
      },
      dispatch(content, data, sender) {
        const handler = routes.get(content);
        if (!handler) return false;
        handler(data, sender);
        return true;
      }
    };
  }

  // src/app/panel-manager.js
  function createPanelManager() {
    const panels = /* @__PURE__ */ new Map();
    function each(callback) {
      for (const [key, panel] of panels) callback(key, panel);
    }
    return {
      register(key, panel) {
        if (typeof key !== "string" || !key) {
          throw new Error("Panel key must be a non-empty string");
        }
        if (!panel || typeof panel.close !== "function" || typeof panel.isOpen !== "function") {
          throw new Error(`Panel ${key} must provide close() and isOpen()`);
        }
        if (panels.has(key)) {
          throw new Error(`Duplicate panel: ${key}`);
        }
        panels.set(key, panel);
      },
      get(key) {
        return panels.get(key) || null;
      },
      isOpen(key) {
        return Boolean(panels.get(key)?.isOpen());
      },
      isAnyOpen() {
        for (const panel of panels.values()) {
          if (panel.isOpen()) return true;
        }
        return false;
      },
      isInsideAny(target) {
        for (const panel of panels.values()) {
          if (typeof panel.isTarget === "function" && panel.isTarget(target)) return true;
        }
        return false;
      },
      close(key) {
        panels.get(key)?.close();
      },
      closeAll(exceptKey = null) {
        each((key, panel) => {
          if (key !== exceptKey) panel.close();
        });
      },
      positionOpen() {
        each((key, panel) => {
          if (panel.isOpen()) panel.position?.();
        });
      },
      tickOpen() {
        each((key, panel) => {
          if (panel.isOpen()) panel.tick?.();
        });
      },
      dispose() {
        each((key, panel) => {
          panel.dispose?.();
        });
      }
    };
  }

  // src/ui/voice.js
  function formatVoiceDuration(seconds) {
    const value = Number(seconds);
    return Number.isFinite(value) && value > 0 ? `${value.toFixed(2)}\u79D2` : "\u672A\u77E5\u65F6\u957F";
  }
  function renderVoiceCard(base64, transfer) {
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
    card.style.padding = `${uiRem(4)} 0`;
    card.style.setProperty("--label-color", transfer.sender?.LabelColor || "#888888");
    const row = document.createElement("div");
    row.className = "fairy-post-voice-row";
    const icon = document.createElement("div");
    icon.className = "fairy-post-voice-icon";
    icon.textContent = "\u{1F3A4}";
    const info = document.createElement("div");
    info.className = "fairy-post-voice-info";
    const title = document.createElement("div");
    title.className = "fairy-post-voice-title";
    title.textContent = "\u8BED\u97F3";
    const meta = document.createElement("div");
    meta.className = "fairy-post-voice-meta";
    meta.textContent = `\u65F6\u957F ${formatVoiceDuration(transfer.duration)}`;
    const clearButton = document.createElement("button");
    clearButton.type = "button";
    clearButton.className = "fairy-post-media-clear";
    clearButton.textContent = "\u6E05\u9664";
    info.append(title, meta);
    row.append(icon, info, clearButton);
    card.append(row, audio);
    appendChatCard(card);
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
        }
        URL.revokeObjectURL(url);
        row.remove();
        audio.remove();
        const placeholder = document.createElement("div");
        placeholder.className = "fairy-post-cleared";
        placeholder.textContent = "\u8BE5\u8BED\u97F3\u5DF2\u88AB\u6E05\u9664";
        card.append(placeholder);
      }
    });
    clearButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      clearMediaEntry(entry);
    });
  }

  // src/feature/transfer.js
  function clearTransferState() {
    for (const transfer of incomingTransfers.values()) {
      clearTimeout(transfer.timeout);
      clearTimeout(transfer.cleanupTimer);
      transfer.failureCard?.remove();
    }
    incomingTransfers.clear();
    outgoingTransfers.clear();
    completedTransfers.clear();
  }
  function rememberOutgoing(record) {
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
    if (kind === "voice") return "\u8BED\u97F3";
    if (kind === "file") return "\u6587\u4EF6";
    if (kind === "emoji") return "\u8868\u60C5\u5305";
    return "\u56FE\u7247";
  }
  function scheduleIncomingRetry(transfer, attempt) {
    if (!transfer || transfer.expired || transfer.failed) return;
    clearTimeout(transfer.timeout);
    const delays = [500, 1e3, 2e3, 4e3];
    const delay = delays[attempt];
    if (!Number.isFinite(delay)) {
      transfer.timeout = setTimeout(() => {
        if (transfer.expired || transfer.failed) return;
        const noun = transferNoun(transfer.kind);
        failIncomingTransfer(transfer, `${noun}\u63A5\u6536\u5931\u8D25\uFF08\u81EA\u52A8\u8865\u7247\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u5237\u65B0\u91CD\u8BD5\uFF09`);
      }, 4e3);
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
        cleanupTimer: null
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
    const maxTotal = transfer.kind === "file" ? MAX_FILE_B64_CHARS : transfer.kind === "voice" ? MAX_VOICE_B64_CHARS : transfer.kind === "emoji" ? EMOJI_MAX_B64_CHARS : MAX_B64_CHARS;
    const joined = transfer.parts.join("");
    if (joined.length !== transfer.total || joined.length > maxTotal) {
      failIncomingTransfer(transfer, `${noun}\u63A5\u6536\u5931\u8D25\uFF08\u6570\u636E\u6821\u9A8C\u5931\u8D25\uFF09`);
      return;
    }
    let bytes;
    try {
      bytes = base64ToBytes(joined);
    } catch {
      failIncomingTransfer(transfer, `${noun}\u63A5\u6536\u5931\u8D25\uFF08\u6570\u636E\u6821\u9A8C\u5931\u8D25\uFF09`);
      return;
    }
    if (transfer.kind === "file") {
      if (bytes.length !== transfer.size || bytes.length > MAX_FILE_BYTES) {
        failIncomingTransfer(transfer, "\u6587\u4EF6\u63A5\u6536\u5931\u8D25\uFF08\u6570\u636E\u6821\u9A8C\u5931\u8D25\uFF09");
        return;
      }
    } else if (transfer.kind === "voice") {
      if (bytes.length !== transfer.size || bytes.length > MAX_VOICE_BYTES) {
        failIncomingTransfer(transfer, "\u8BED\u97F3\u63A5\u6536\u5931\u8D25\uFF08\u6570\u636E\u6821\u9A8C\u5931\u8D25\uFF09");
        return;
      }
    } else if (transfer.kind === "emoji") {
      if (bytes.length !== transfer.size || bytes.length > EMOJI_MAX_BYTES) {
        failIncomingTransfer(transfer, "\u8868\u60C5\u5305\u63A5\u6536\u5931\u8D25\uFF08\u6570\u636E\u6821\u9A8C\u5931\u8D25\uFF09");
        return;
      }
      if (!EMOJI_IMAGE_MIMES.includes(transfer.mime)) {
        failIncomingTransfer(transfer, "\u8868\u60C5\u5305\u63A5\u6536\u5931\u8D25\uFF08\u683C\u5F0F\u4E0D\u652F\u6301\uFF09");
        return;
      }
    } else {
      if (bytes.length > MAX_PNG_BYTES) {
        failIncomingTransfer(transfer, "\u56FE\u7247\u63A5\u6536\u5931\u8D25\uFF08\u6570\u636E\u8FC7\u5927\uFF09");
        return;
      }
      const size = getPngSize(bytes);
      if (!size || size.width !== transfer.width || size.height !== transfer.height) {
        failIncomingTransfer(transfer, "\u56FE\u7247\u63A5\u6536\u5931\u8D25\uFF08\u6570\u636E\u6821\u9A8C\u5931\u8D25\uFF09");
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
    card.style.padding = `${uiRem(4)} 0`;
    card.style.setProperty("--label-color", transfer.sender?.LabelColor || "#888888");
    const row = document.createElement("div");
    row.className = "fairy-post-failure-row";
    const text = document.createElement("span");
    text.className = "fairy-post-failure-text";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fairy-post-failure-btn";
    button.textContent = "\u5237\u65B0";
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (transfer.expired || transfer.requesting) return;
      if (!requestMissingChunks(transfer)) {
        button.textContent = "\u65E0\u6CD5\u8BF7\u6C42";
        setTimeout(() => updateTransferFailure(transfer), 2e3);
        return;
      }
      transfer.requesting = true;
      button.disabled = true;
      button.textContent = "\u5DF2\u8BF7\u6C42";
      setTimeout(() => {
        transfer.requesting = false;
        updateTransferFailure(transfer);
      }, 3e3);
    });
    row.append(text, button);
    card.append(row);
    transfer.failureCard = card;
    if (!appendChatCard(card)) {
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
        text.textContent = `${noun}\u63A5\u6536\u5931\u8D25\uFF08\u5DF2\u8FC7\u671F\uFF09`;
      } else {
        text.textContent = `${transfer.failureMessage || `${noun}\u63A5\u6536\u5931\u8D25`}\uFF1A\u5DF2\u6536\u5230 ${transfer.received}/${transfer.count} \u7247`;
      }
    }
    if (button) {
      if (transfer.expired) {
        button.disabled = true;
        button.textContent = "\u5DF2\u8FC7\u671F";
      } else if (!transfer.requesting) {
        button.disabled = false;
        button.textContent = "\u5237\u65B0";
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
          Missing: missing
        }]
      });
    } catch (error) {
      console.warn("[FairyPost] request missing chunks failed", error);
      return false;
    }
    return true;
  }
  async function handleChunkRequest(data, sender) {
    if (!sender || !window.ChatRoomData) return;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === REQUEST_CONTENT) : null;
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
        Dictionary: [buildChunkPayload(outgoing, index)]
      });
      if (n + 1 < indices.length) {
        await sleep(CHUNK_SEND_INTERVAL_MS);
      }
    }
  }
  function handleTransferPacket(data, sender) {
    if (!sender || !window.ChatRoomData) return;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === CONTENT) : null;
    const info = parseIncomingChunk(entry);
    if (info) {
      handleIncomingChunk(info, sender);
    } else if (isLegacySingleEntry(entry)) {
      handleLegacySingle(entry, sender);
    }
  }
  function handleRequestPacket(data, sender) {
    if (!sender || !window.ChatRoomData) return;
    void handleChunkRequest(data, sender).catch((error) => {
      console.warn("[FairyPost] chunk request failed", error);
    });
  }

  // src/feature/reactions.js
  function createReactionsFeature({ continueDrawingFromCard }) {
    const messageLikes = /* @__PURE__ */ new Map();
    const messageQuestions = /* @__PURE__ */ new Map();
    const struckMessages = /* @__PURE__ */ new Set();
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
        members = /* @__PURE__ */ new Map();
        messageLikes.set(messageId, members);
      }
      return members;
    }
    function messageQuestionMembers(messageId) {
      let members = messageQuestions.get(messageId);
      if (!members) {
        members = /* @__PURE__ */ new Map();
        messageQuestions.set(messageId, members);
      }
      return members;
    }
    function isMessageStruck(messageId, messageElement = null) {
      return struckMessages.has(messageId) || Boolean(messageElement?.classList?.contains("fairy-post-message-struck")) || Boolean(findMessageStrikeBox(messageElement, messageId));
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
        if (child.classList?.contains("fairy-post-message-reactions") && child.dataset.fairyPostReactionsFor === messageId) {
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
        if (child.classList?.contains("fairy-post-message-likes") && child.dataset.fairyPostLikeFor === messageId) {
          return child;
        }
      }
      return null;
    }
    function findMessageStrikeBox(messageElement, messageId) {
      const box = findMessageReactionsBox(messageElement, messageId);
      if (!box) return null;
      for (const child of box.children) {
        if (child.classList?.contains("fairy-post-message-strike") && child.dataset.fairyPostStrikeFor === messageId) {
          return child;
        }
      }
      return null;
    }
    function findMessageQuestionBox(messageElement, messageId) {
      const box = findMessageReactionsBox(messageElement, messageId);
      if (!box) return null;
      for (const child of box.children) {
        if (child.classList?.contains("fairy-post-message-question") && child.dataset.fairyPostQuestionFor === messageId) {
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
        box.textContent = names.length > 5 ? `${names.slice(0, 5).join("\uFF0C")}\u7B49${names.length}\u4EBA\u70B9\u8D5E` : `${names.join("\uFF0C")}\u70B9\u8D5E`;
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
        box.textContent = names.length > 5 ? `${names.slice(0, 5).join("\uFF0C")}\u7B49${names.length}\u4EBA\u8868\u793A\u8D28\u7591` : `${names.join("\uFF0C")}\u8868\u793A\u8D28\u7591`;
      });
    }
    function sendMessageReactionPacket(content, messageId, kind = "message") {
      if (!window.ChatRoomData || typeof ServerSend !== "function") return false;
      try {
        const packet = {
          Tag: content,
          V: PROTO,
          MV: MOD_VERSION,
          ID: messageId
        };
        if (kind === "doodle") packet.Kind = "doodle";
        ServerSend("ChatRoomChat", {
          Type: "Hidden",
          Content: content,
          Dictionary: [packet]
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
        box.textContent = `${nickname}\u5212\u6389\u4E86\u8FD9\u6761\u6D88\u606F`;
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
            ID: messageId
          }]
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
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === MESSAGE_LIKE_CONTENT) : null;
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
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === MESSAGE_UNLIKE_CONTENT) : null;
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
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === MESSAGE_QUESTION_CONTENT) : null;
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
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === MESSAGE_UNQUESTION_CONTENT) : null;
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
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === MESSAGE_STRIKE_CONTENT) : null;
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
        label: () => isMessageLikedBySelf(targetId) ? "\u53D6\u6D88\u70B9\u8D5E" : "\u70B9\u8D5E",
        icon: FOLDER_MENU_ICON || FOLDER_ICON,
        callback: () => {
          if (isMessageLikedBySelf(targetId)) unlikeMessage(messageElement, targetId, kind);
          else likeMessage(messageElement, targetId, kind);
        }
      };
    }
    function createMessageQuestionMenuItem(messageElement, targetId, kind) {
      return {
        type: "button",
        label: () => isMessageQuestionedBySelf(targetId) ? "\u53D6\u6D88\u8D28\u7591" : "\u8D28\u7591",
        icon: FOLDER_MENU_ICON || FOLDER_ICON,
        callback: () => {
          if (isMessageQuestionedBySelf(targetId)) unquestionMessage(messageElement, targetId, kind);
          else questionMessage(messageElement, targetId, kind);
        }
      };
    }
    function createMessageStrikeMenuItem(messageElement, messageId) {
      return {
        type: "button",
        label: "\u5212\u6389",
        icon: FOLDER_MENU_ICON || FOLDER_ICON,
        callback: () => strikeMessage(messageElement, messageId)
      };
    }
    function buildChatMessageContextMenuItems({ messageElement, msgId }) {
      if (!messageElement) return [];
      const self = Number(window.Player?.MemberNumber) || 0;
      const sender = Number(messageElement.getAttribute("data-sender")) || 0;
      const doodle = getDoodleTarget(messageElement);
      if (doodle) {
        const items2 = [
          createMessageLikeMenuItem(messageElement, doodle.id, doodle.kind),
          createMessageQuestionMenuItem(messageElement, doodle.id, doodle.kind)
        ];
        items2.push({
          type: "button",
          label: "\u7EE7\u7EED\u753B",
          icon: FOLDER_MENU_ICON || FOLDER_ICON,
          disabled: () => !messageElement.querySelector("img"),
          callback: () => {
            void continueDrawingFromCard(messageElement);
          }
        });
        return items2;
      }
      if (!msgId) return [];
      const items = [
        createMessageLikeMenuItem(messageElement, msgId, "message"),
        createMessageQuestionMenuItem(messageElement, msgId, "message")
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
        [MESSAGE_STRIKE_CONTENT, handleMessageStrikePacket]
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
      }
    };
  }

  // src/core/account.js
  function currentMoney() {
    return Math.max(0, Math.floor(Number(window.Player?.Money) || 0));
  }
  function changeMoney(delta) {
    const amount = Math.trunc(Number(delta) || 0);
    if (!amount || !window.Player) return;
    if (amount < 0 && typeof window.CharacterChangeMoney === "function") {
      window.CharacterChangeMoney(window.Player, amount);
      return;
    }
    window.Player.Money = Math.max(0, currentMoney() + amount);
    if (typeof window.ServerPlayerSync === "function") window.ServerPlayerSync();
  }

  // src/feature/red-packet.js
  function createRedPacketFeature(ctx) {
    let panel = null;
    const outgoingRedPackets = /* @__PURE__ */ new Map();
    const incomingRedPackets = /* @__PURE__ */ new Map();
    const claimedRedPacketIds = /* @__PURE__ */ new Set();
    function createRedPacketPanel() {
      if (panel) return;
      ctx.ui.injectStyle();
      const panelElement = document.createElement("div");
      panelElement.id = RED_PACKET_PANEL_ID;
      panelElement.hidden = true;
      panelElement.innerHTML = `
	<div class="fairy-post-redpacket-header">
	<span>\u7EA2\u5305</span>
	<button type="button" class="fairy-post-redpacket-close" data-redpacket-action="close" title="\u5173\u95ED\u7EA2\u5305\u9762\u677F">\xD7</button>
	</div>
	<div class="fairy-post-redpacket-field">
	<label for="${RED_PACKET_TOTAL_ID}">\u603B\u91D1\u989D\uFF08$\uFF09</label>
	<input id="${RED_PACKET_TOTAL_ID}" type="number" min="1" step="1" inputmode="numeric" placeholder="0">
	</div>
	<div class="fairy-post-redpacket-field">
	<label for="${RED_PACKET_COUNT_ID}">\u4E2A\u6570</label>
	<input id="${RED_PACKET_COUNT_ID}" type="number" min="1" max="${MAX_RED_PACKET_COUNT}" step="1" inputmode="numeric" value="1">
	</div>
	<div class="fairy-post-redpacket-available">\u53EF\u7528\u91D1\u989D\uFF1A$0</div>
	<div class="fairy-post-redpacket-actions">
	<button type="button" class="fairy-post-redpacket-send" id="${RED_PACKET_SEND_ID}" data-redpacket-action="send">\u53D1\u9001\u7EA2\u5305</button>
	</div>
	<div id="${RED_PACKET_STATUS_ID}" class="fairy-post-redpacket-status" hidden></div>`;
      document.body.appendChild(panelElement);
      panel = panelElement;
      panelElement.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const button = target?.closest("[data-redpacket-action]");
        if (!button) return;
        const action = button.dataset.redpacketAction;
        if (action === "close") closeRedPacketPanel();
        else if (action === "send") void sendRedPacket();
      });
      panelElement.addEventListener("input", () => updateRedPacketPanel());
      updateRedPacketPanel();
    }
    function setRedPacketStatus(text) {
      if (!panel) return;
      const status = panel.querySelector(`#${RED_PACKET_STATUS_ID}`);
      if (!status) return;
      status.textContent = String(text || "");
      status.hidden = !text;
      if (!panel.hidden) positionRedPacketPanel();
    }
    function redPacketFormValue() {
      if (!panel) return { total: 0, count: 0, valid: false };
      const total = Math.floor(Number(panel.querySelector(`#${RED_PACKET_TOTAL_ID}`)?.value));
      const count = Math.floor(Number(panel.querySelector(`#${RED_PACKET_COUNT_ID}`)?.value));
      const money = currentMoney();
      const valid = Number.isFinite(total) && Number.isFinite(count) && total >= count && total > 0 && count >= 1 && count <= MAX_RED_PACKET_COUNT && total <= money;
      return { total, count, valid };
    }
    function updateRedPacketPanel() {
      if (!panel) return;
      const available = panel.querySelector(".fairy-post-redpacket-available");
      const send = panel.querySelector(`#${RED_PACKET_SEND_ID}`);
      if (available) available.textContent = `\u53EF\u7528\u91D1\u989D\uFF1A$${currentMoney()}`;
      if (send) send.disabled = ctx.busy.isSending() || !redPacketFormValue().valid;
    }
    function positionRedPacketPanel() {
      const anchor = ctx.ui.getPanelAnchor("redpacket");
      if (!panel || panel.hidden || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width = panel.offsetWidth || uiPx(360);
      const height = panel.offsetHeight || uiPx(190);
      const edge = uiPx(8);
      let left = rect.left;
      left = Math.max(edge, Math.min(left, window.innerWidth - width - edge));
      let bottom = window.innerHeight - rect.top + edge;
      const maxBottom = window.innerHeight - height - edge;
      if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
      bottom = Math.max(edge, bottom);
      panel.style.left = `${Math.round(left)}px`;
      panel.style.top = "auto";
      panel.style.bottom = `${Math.round(bottom)}px`;
    }
    function openRedPacketPanel() {
      ctx.panels.closeAll("redpacket");
      if (!panel) createRedPacketPanel();
      if (!panel) return;
      ctx.ui.closeMenus();
      setRedPacketStatus("");
      updateRedPacketPanel();
      panel.hidden = false;
      panel.style.visibility = "hidden";
      ctx.ui.getLauncher("redpacket")?.setAttribute("aria-expanded", "true");
      requestAnimationFrame(() => {
        if (!panel || panel.hidden) return;
        positionRedPacketPanel();
        panel.style.visibility = "";
      });
    }
    function closeRedPacketPanel() {
      if (!panel) return;
      panel.hidden = true;
      panel.style.visibility = "";
      ctx.ui.getLauncher("redpacket")?.setAttribute("aria-expanded", "false");
    }
    function toggleRedPacketPanel() {
      if (panel && !panel.hidden) {
        closeRedPacketPanel();
      } else {
        openRedPacketPanel();
      }
    }
    function randomNormal() {
      let u = 0;
      let v = 0;
      while (u === 0) u = Math.random();
      while (v === 0) v = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function randomTruncatedNormal(mean, std, upper) {
      if (!(mean > 0) || !(std > 0)) return 0;
      for (let i = 0; i < 100; i++) {
        const value = mean + std * randomNormal();
        if (value >= 0 && value <= upper) return value;
      }
      return Math.max(0, Math.min(upper, mean));
    }
    function splitRedPacket(total, count) {
      if (count <= 1) return [total];
      const available = Math.max(0, total - count);
      const unit = Math.floor(available / count);
      const x = [];
      if (unit > 0) {
        for (let i = 0; i < count; i++) {
          x.push(randomTruncatedNormal(unit / 2, unit / 6, unit));
        }
      } else {
        for (let i = 0; i < count; i++) x.push(0);
      }
      let xTotal = x.reduce((sum, value) => sum + value, 0);
      if (xTotal > available) {
        const scale = available / xTotal;
        for (let i = 0; i < x.length; i++) x[i] *= scale;
        xTotal = available;
      }
      const yTotal = Math.max(0, available - xTotal);
      const cuts = yTotal > 0 ? Array.from({ length: count - 1 }, () => Math.random() * yTotal).sort((a, b) => a - b) : [];
      const points = [0, ...cuts, yTotal];
      const raw = [];
      for (let i = 0; i < count; i++) {
        raw.push(1 + x[i] + (points[i + 1] - points[i]));
      }
      const amounts = raw.map((value) => Math.floor(value));
      let used = amounts.reduce((sum, value) => sum + value, 0);
      const fractions = raw.map((value, index) => ({ index, fraction: value - Math.floor(value) })).sort((a, b) => b.fraction - a.fraction);
      for (let i = 0; used < total; i++) {
        amounts[fractions[i % count].index] += 1;
        used += 1;
      }
      for (let i = amounts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [amounts[i], amounts[j]] = [amounts[j], amounts[i]];
      }
      return amounts;
    }
    async function sendRedPacket() {
      if (ctx.busy.isSending()) return;
      const { total, count, valid } = redPacketFormValue();
      if (!valid) {
        const money = currentMoney();
        if (count > MAX_RED_PACKET_COUNT) setRedPacketStatus(`\u4E2A\u6570\u4E0D\u80FD\u8D85\u8FC7${MAX_RED_PACKET_COUNT}`);
        else if (total > money) setRedPacketStatus("\u603B\u91D1\u989D\u4E0D\u80FD\u8D85\u8FC7\u53EF\u7528\u91D1\u989D");
        else if (total < count) setRedPacketStatus("\u603B\u91D1\u989D\u4E0D\u80FD\u4F4E\u4E8E\u7EA2\u5305\u4E2A\u6570");
        else setRedPacketStatus("\u8BF7\u586B\u5199\u6709\u6548\u7684\u603B\u91D1\u989D\u548C\u4E2A\u6570");
        return;
      }
      if (!window.ChatRoomData || typeof ServerSend !== "function") {
        setRedPacketStatus("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
        return;
      }
      const amounts = splitRedPacket(total, count);
      const id = makeTransferId();
      const senderName = getNickname(window.Player);
      const record = {
        id,
        total,
        count,
        amounts,
        claimed: /* @__PURE__ */ new Map(),
        claimCount: 0,
        createdAt: Date.now(),
        senderName
      };
      ctx.busy.setSending(true);
      updateRedPacketPanel();
      setRedPacketStatus("\u6B63\u5728\u53D1\u653E...");
      let deducted = false;
      try {
        changeMoney(-total);
        deducted = true;
        outgoingRedPackets.set(id, record);
        ServerSend("ChatRoomChat", {
          Type: "Action",
          Content: ACTION_PLACEHOLDER,
          Dictionary: [{
            Tag: ACTION_PLACEHOLDER,
            Text: `${senderName}\u53D1\u653E\u4E86${count}\u4E2A\u7EA2\u5305\uFF0C\u91CC\u9762\u603B\u5171\u653E\u4E86$${total}\uFF01`
          }]
        });
        ServerSend("ChatRoomChat", {
          Type: "Hidden",
          Content: RED_PACKET_CONTENT,
          Dictionary: [{
            Tag: RED_PACKET_CONTENT,
            V: PROTO,
            MV: MOD_VERSION,
            ID: id,
            N: count,
            Total: total
          }]
        });
        const selfMember = Number(window.Player?.MemberNumber) || 0;
        const ownPacket = {
          id,
          total,
          count,
          sender: window.Player,
          senderMemberNumber: selfMember,
          senderName,
          settled: /* @__PURE__ */ new Map()
        };
        incomingRedPackets.set(id, ownPacket);
        createRedPacketCard(ownPacket);
        if (panel) {
          const totalInput = panel.querySelector(`#${RED_PACKET_TOTAL_ID}`);
          const countInput = panel.querySelector(`#${RED_PACKET_COUNT_ID}`);
          if (totalInput) totalInput.value = "";
          if (countInput) countInput.value = "1";
        }
        closeRedPacketPanel();
      } catch (error) {
        console.error("[FairyPost] red packet send failed", error);
        if (deducted) changeMoney(total);
        outgoingRedPackets.delete(id);
        setRedPacketStatus("\u7EA2\u5305\u53D1\u653E\u5931\u8D25");
      } finally {
        ctx.busy.setSending(false);
        updateRedPacketPanel();
        ctx.ui.refreshSendingState();
      }
    }
    function cleanupRedPacketPanel() {
      panel?.remove();
      panel = null;
    }
    function sendRedPacketReject(member, id, reason) {
      try {
        ServerSend("ChatRoomChat", {
          Type: "Hidden",
          Content: RED_PACKET_REJECT_CONTENT,
          Target: member,
          Dictionary: [{
            Tag: RED_PACKET_REJECT_CONTENT,
            V: PROTO,
            MV: MOD_VERSION,
            ID: id,
            To: member,
            R: reason
          }]
        });
      } catch (error) {
        console.warn("[FairyPost] red packet reject failed", error);
      }
    }
    function createRedPacketCard(entry) {
      const card = document.createElement("div");
      card.className = "ChatMessage ChatMessageAction";
      card.dataset.time = getChatTime();
      card.dataset.sender = String(entry.senderMemberNumber);
      card.dataset.fairyPost = "redpacket";
      card.style.maxWidth = "100%";
      card.style.padding = `${uiRem(4)} 0`;
      card.style.setProperty("--label-color", entry.sender?.LabelColor || "#888888");
      const row = document.createElement("div");
      row.className = "fairy-post-redpacket-row";
      const icon = document.createElement("div");
      icon.className = "fairy-post-redpacket-icon";
      icon.textContent = "\u{1F9E7}";
      const info = document.createElement("div");
      info.className = "fairy-post-redpacket-info";
      const title = document.createElement("div");
      title.className = "fairy-post-redpacket-title";
      title.textContent = "\u7EA2\u5305";
      const meta = document.createElement("div");
      meta.className = "fairy-post-redpacket-meta";
      meta.textContent = `$${entry.total} / ${entry.count}\u4E2A`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "fairy-post-redpacket-claim";
      button.textContent = "\u62A2\u7EA2\u5305";
      const note = document.createElement("div");
      note.className = "fairy-post-redpacket-note";
      note.hidden = true;
      info.append(title, meta);
      row.append(icon, info, button);
      card.append(row, note);
      appendChatCard(card);
      entry.card = card;
      entry.button = button;
      entry.note = note;
      entry.claiming = false;
      entry.claimed = false;
      entry.rejected = false;
      entry.timer = null;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        claimRedPacket(entry);
      });
    }
    function clearRedPacketTimer(packet) {
      if (packet?.timer) {
        clearTimeout(packet.timer);
        packet.timer = null;
      }
    }
    function sendRedPacketClaim(packet) {
      claimedRedPacketIds.add(packet.id);
      ServerSend("ChatRoomChat", {
        Type: "Hidden",
        Content: RED_PACKET_CLAIM_CONTENT,
        Target: packet.senderMemberNumber,
        Dictionary: [{
          Tag: RED_PACKET_CLAIM_CONTENT,
          V: PROTO,
          MV: MOD_VERSION,
          ID: packet.id,
          To: packet.senderMemberNumber
        }]
      });
    }
    function scheduleRedPacketRetry(packet, attempt) {
      const delays = [500, 1e3, 2e3, 4e3];
      const delay = delays[attempt];
      if (!Number.isFinite(delay)) {
        packet.timer = setTimeout(() => {
          if (!packet.claiming || packet.claimed || packet.rejected) return;
          packet.claiming = false;
          if (packet.button) {
            packet.button.disabled = false;
            packet.button.textContent = "\u62A2\u7EA2\u5305";
          }
          if (packet.note) {
            packet.note.hidden = false;
            packet.note.textContent = "\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5";
          }
        }, 4e3);
        return;
      }
      packet.timer = setTimeout(() => {
        if (!packet.claiming || packet.claimed || packet.rejected) return;
        try {
          sendRedPacketClaim(packet);
        } catch (error) {
          console.warn("[FairyPost] red packet retry failed", error);
        }
        scheduleRedPacketRetry(packet, attempt + 1);
      }, delay);
    }
    function claimRedPacket(entry) {
      if (!entry || entry.claimed || entry.rejected || entry.claiming) return;
      if (!window.ChatRoomData || typeof ServerSend !== "function") return;
      if (entry.senderMemberNumber === Number(window.Player?.MemberNumber)) {
        const outgoing = outgoingRedPackets.get(entry.id);
        if (!outgoing) {
          if (entry.button) {
            entry.button.disabled = true;
            entry.button.textContent = "\u5DF2\u8FC7\u671F";
          }
          if (entry.note) {
            entry.note.hidden = false;
            entry.note.textContent = "\u7EA2\u5305\u8BB0\u5F55\u5DF2\u5931\u6548";
          }
          return;
        }
        const share = assignRedPacketShare(outgoing, entry.senderMemberNumber);
        if (!share) {
          entry.rejected = true;
          if (entry.button) {
            entry.button.disabled = true;
            entry.button.textContent = "\u5DF2\u62A2\u5B8C";
          }
          if (entry.note) {
            entry.note.hidden = false;
            entry.note.textContent = "\u7EA2\u5305\u5DF2\u7ECF\u62A2\u5B8C";
          }
          return;
        }
        settleRedPacketClaim(entry, share.index, entry.count, share.amount);
        return;
      }
      entry.claiming = true;
      if (entry.button) {
        entry.button.disabled = true;
        entry.button.textContent = "\u8BF7\u6C42\u4E2D...";
      }
      if (entry.note) {
        entry.note.hidden = true;
        entry.note.textContent = "";
      }
      try {
        sendRedPacketClaim(entry);
      } catch (error) {
        console.warn("[FairyPost] red packet claim failed, retrying", error);
        if (entry.note) {
          entry.note.hidden = false;
          entry.note.textContent = "\u8BF7\u6C42\u53D1\u9001\u5931\u8D25\uFF0C\u6B63\u5728\u91CD\u8BD5";
        }
      }
      scheduleRedPacketRetry(entry, 0);
    }
    function handleRedPacketEnvelope(data, sender) {
      if (!sender || !window.ChatRoomData) return;
      const member = Number(sender.MemberNumber) || 0;
      if (!member || member === Number(window.Player?.MemberNumber)) return;
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_CONTENT) : null;
      if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
      const total = Number(entry.Total);
      const count = Number(entry.N);
      if (!Number.isInteger(total) || !Number.isInteger(count)) return;
      if (total < 1 || count < 1 || count > MAX_RED_PACKET_COUNT || total < count) return;
      if (incomingRedPackets.has(entry.ID)) return;
      const packet = {
        id: entry.ID,
        total,
        count,
        sender,
        senderMemberNumber: member,
        senderName: getNickname(sender),
        settled: /* @__PURE__ */ new Map()
      };
      incomingRedPackets.set(packet.id, packet);
      createRedPacketCard(packet);
    }
    function assignRedPacketShare(packet, member) {
      if (!packet) return null;
      const previous = packet.claimed.get(member);
      if (previous) return previous;
      if (packet.claimCount >= packet.count) return null;
      const index = packet.claimCount + 1;
      const amount = packet.amounts[index - 1];
      if (!Number.isInteger(amount) || amount < 1) return null;
      packet.claimed.set(member, { index, amount });
      packet.claimCount += 1;
      return { index, amount };
    }
    function sendRedPacketResult(member, id, index, count, amount) {
      try {
        ServerSend("ChatRoomChat", {
          Type: "Hidden",
          Content: RED_PACKET_RESULT_CONTENT,
          Target: member,
          Dictionary: [{
            Tag: RED_PACKET_RESULT_CONTENT,
            V: PROTO,
            MV: MOD_VERSION,
            ID: id,
            To: member,
            I: index,
            N: count,
            A: amount
          }]
        });
      } catch (error) {
        console.warn("[FairyPost] red packet result failed", error);
      }
    }
    function handleRedPacketClaim(data, sender) {
      if (!sender) return;
      const member = Number(sender.MemberNumber) || 0;
      if (!member || member === Number(window.Player?.MemberNumber)) return;
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_CLAIM_CONTENT) : null;
      if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
      if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;
      const packet = outgoingRedPackets.get(entry.ID);
      if (!packet) return;
      const share = assignRedPacketShare(packet, member);
      if (!share) {
        sendRedPacketReject(member, entry.ID, "finished");
        return;
      }
      sendRedPacketResult(member, entry.ID, share.index, packet.count, share.amount);
      setTimeout(() => {
        if (outgoingRedPackets.get(entry.ID) === packet) {
          sendRedPacketResult(member, entry.ID, share.index, packet.count, share.amount);
        }
      }, 300);
    }
    function settleRedPacketClaim(packet, index, count, amount) {
      const settledKey = `${packet.id}:${index}`;
      if (!packet.settled) packet.settled = /* @__PURE__ */ new Map();
      if (packet.settled.has(settledKey)) {
        clearRedPacketTimer(packet);
        packet.claimed = true;
        packet.rejected = false;
        packet.claiming = false;
        if (packet.button) {
          packet.button.disabled = true;
          packet.button.textContent = `\u5DF2\u9886\u53D6 $${packet.settled.get(settledKey)}`;
        }
        if (packet.note) {
          packet.note.hidden = false;
          packet.note.textContent = `\u83B7\u5F97 $${packet.settled.get(settledKey)}`;
        }
        return;
      }
      packet.settled.set(settledKey, amount);
      packet.claimed = true;
      packet.rejected = false;
      packet.claiming = false;
      clearRedPacketTimer(packet);
      changeMoney(amount);
      if (packet.button) {
        packet.button.disabled = true;
        packet.button.textContent = `\u5DF2\u9886\u53D6 $${amount}`;
      }
      if (packet.note) {
        packet.note.hidden = false;
        packet.note.textContent = `\u83B7\u5F97 $${amount}`;
      }
      const claimant = getNickname(window.Player);
      const remaining = count - index;
      try {
        ServerSend("ChatRoomChat", {
          Type: "Action",
          Content: ACTION_PLACEHOLDER,
          Dictionary: [{
            Tag: ACTION_PLACEHOLDER,
            Text: `${claimant} \u9886\u53D6\u4E86 ${packet.senderName} \u7684\u7EA2\u5305\uFF0C\u83B7\u5F97\u4E86$${amount}\uFF0C\u7EA2\u5305\u5269\u4F59${remaining}/${count}\u4E2A\u3002`
          }]
        });
      } catch (error) {
        console.warn("[FairyPost] red packet action failed", error);
      }
    }
    function handleRedPacketResult(data, sender) {
      if (!sender || !window.ChatRoomData) return;
      const member = Number(sender.MemberNumber) || 0;
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_RESULT_CONTENT) : null;
      if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
      if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;
      const packet = incomingRedPackets.get(entry.ID);
      if (!packet || packet.senderMemberNumber !== member) return;
      const index = Number(entry.I);
      const count = Number(entry.N);
      const amount = Number(entry.A);
      if (!Number.isInteger(index) || !Number.isInteger(count) || !Number.isInteger(amount)) return;
      if (index < 1 || index > count || count !== packet.count || amount < 1) return;
      if (!claimedRedPacketIds.has(entry.ID)) return;
      claimedRedPacketIds.delete(entry.ID);
      settleRedPacketClaim(packet, index, count, amount);
    }
    function handleRedPacketReject(data, sender) {
      if (!sender) return;
      const member = Number(sender.MemberNumber) || 0;
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_REJECT_CONTENT) : null;
      if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
      if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;
      const packet = incomingRedPackets.get(entry.ID);
      if (!packet || packet.senderMemberNumber !== member || packet.claimed || packet.rejected) return;
      claimedRedPacketIds.delete(entry.ID);
      packet.rejected = true;
      packet.claiming = false;
      clearRedPacketTimer(packet);
      if (packet.button) {
        packet.button.disabled = true;
        packet.button.textContent = entry.R === "duplicate" ? "\u4E0D\u80FD\u91CD\u590D\u9886\u53D6" : "\u5DF2\u62A2\u5B8C";
      }
      if (packet.note) {
        packet.note.hidden = false;
        packet.note.textContent = entry.R === "duplicate" ? "\u4E0D\u80FD\u91CD\u590D\u9886\u53D6" : "\u7EA2\u5305\u5DF2\u7ECF\u62A2\u5B8C";
      }
    }
    function cleanupRedPackets() {
      for (const entry of incomingRedPackets.values()) {
        clearRedPacketTimer(entry);
      }
      incomingRedPackets.clear();
      outgoingRedPackets.clear();
      claimedRedPacketIds.clear();
    }
    return {
      routes: [
        [RED_PACKET_CONTENT, handleRedPacketEnvelope],
        [RED_PACKET_CLAIM_CONTENT, handleRedPacketClaim],
        [RED_PACKET_RESULT_CONTENT, handleRedPacketResult],
        [RED_PACKET_REJECT_CONTENT, handleRedPacketReject]
      ],
      panel: {
        isOpen: () => Boolean(panel && !panel.hidden),
        close: closeRedPacketPanel,
        position: positionRedPacketPanel,
        tick: updateRedPacketPanel,
        isTarget: (target) => Boolean(
          panel?.contains(target) || ctx.ui.getLauncher("redpacket")?.contains(target)
        )
      },
      open: openRedPacketPanel,
      close: closeRedPacketPanel,
      toggle: toggleRedPacketPanel,
      isOpen: () => Boolean(panel && !panel.hidden),
      updatePanel: updateRedPacketPanel,
      cleanup() {
        closeRedPacketPanel();
        cleanupRedPacketPanel();
        cleanupRedPackets();
      }
    };
  }

  // src/feature/scratch-card.js
  function createScratchCardFeature(ctx) {
    let panel = null;
    const outgoingScratchCards = /* @__PURE__ */ new Map();
    const incomingScratchCards = /* @__PURE__ */ new Map();
    function createScratchCardRow() {
      const rows = panel?.querySelector(`#${SCRATCH_CARD_ROWS_ID}`);
      if (!rows || rows.children.length >= MAX_SCRATCH_CARD_ROWS) return null;
      const row = document.createElement("div");
      row.className = "fairy-post-scratchcard-row";
      row.innerHTML = `
	<span class="fairy-post-scratchcard-label">\u522E\u522E\u5361\u5185\u5BB9</span>
	<input type="text" class="fairy-post-scratchcard-text" maxlength="${MAX_SCRATCH_CARD_TEXT_LENGTH}" placeholder="\u6587\u5B57\u5185\u5BB9" aria-label="\u6587\u5B57\u5185\u5BB9" autocomplete="off">
	<span class="fairy-post-scratchcard-label">\u6570\u91CF</span>
	<input type="number" class="fairy-post-scratchcard-count" min="1" max="${MAX_SCRATCH_CARD_COUNT}" step="1" inputmode="numeric" value="1" placeholder="\u540C\u7B7E\u6570\u91CF" aria-label="\u540C\u7B7E\u6570\u91CF">
	<button type="button" class="fairy-post-scratchcard-remove" data-scratchcard-action="remove" title="\u5220\u9664\u7B7E\u79CD\u7C7B" aria-label="\u5220\u9664\u7B7E\u79CD\u7C7B">\xD7</button>`;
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
	<span>\u522E\u522E\u5361</span>
	<button type="button" class="fairy-post-scratchcard-close" data-scratchcard-action="close" title="\u5173\u95ED\u522E\u522E\u5361\u9762\u677F">\xD7</button>
	</div>
	<div id="${SCRATCH_CARD_ROWS_ID}" class="fairy-post-scratchcard-rows"></div>
	<button type="button" class="fairy-post-scratchcard-add" data-scratchcard-action="add" title="\u6DFB\u52A0\u7B7E\u79CD\u7C7B\uFF08\u6700\u591A${MAX_SCRATCH_CARD_ROWS}\u884C\uFF09" aria-label="\u6DFB\u52A0\u7B7E\u79CD\u7C7B">\uFF0B</button>
	<div class="fairy-post-scratchcard-footer">
	<span class="fairy-post-scratchcard-mode-label">\u53D1\u5E03\u6A21\u5F0F</span>
	<select id="${SCRATCH_CARD_MODE_ID}" class="fairy-post-scratchcard-mode" aria-label="\u522E\u522E\u5361\u6A21\u5F0F">
		<option value="blind">\u5B8C\u5168\u76F2\u76D2</option>
		<option value="public">\u516C\u5F00\u5185\u5BB9</option>
	</select>
	<button type="button" class="fairy-post-scratchcard-send" id="${SCRATCH_CARD_SEND_ID}" data-scratchcard-action="send">\u53D1\u9001</button>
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
        if (!text || text.length > MAX_SCRATCH_CARD_TEXT_LENGTH || !Number.isInteger(count) || count < 1 || count > MAX_SCRATCH_CARD_COUNT) {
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
      const width = panel.offsetWidth || uiPx(460);
      const height = panel.offsetHeight || uiPx(300);
      const edge = uiPx(8);
      let left = rect.left;
      left = Math.max(edge, Math.min(left, window.innerWidth - width - edge));
      let bottom = window.innerHeight - rect.top + edge;
      const maxBottom = window.innerHeight - height - edge;
      if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
      bottom = Math.max(edge, bottom);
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
        setScratchCardStatus("\u8BF7\u586B\u5199\u5B8C\u6574\u7684\u6587\u5B57\u5185\u5BB9\u548C\u540C\u7B7E\u6570\u91CF\uFF081-99\uFF09");
        return;
      }
      if (!window.ChatRoomData || typeof ServerSend !== "function") {
        setScratchCardStatus("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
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
        claimed: /* @__PURE__ */ new Map(),
        createdAt: Date.now(),
        senderName
      };
      const publicContent = rows.map(({ text, count }) => `${count}\u6761\u201C${text}\u201D`).join("\uFF0C");
      const actionText = mode === "public" ? `${senderName}\u53D1\u5E03\u4E86\u4E00\u5F20\u522E\u522E\u5361\uFF0C\u5176\u4E2D\u6709${publicContent}` : `${senderName}\u53D1\u5E03\u4E86\u4E00\u5F20\u522E\u522E\u5361\uFF0C\u5171\u6709${total}\u6761\u5185\u5BB9`;
      ctx.busy.setSending(true);
      updateScratchCardPanel();
      setScratchCardStatus("\u6B63\u5728\u53D1\u9001...");
      try {
        ServerSend("ChatRoomChat", {
          Type: "Action",
          Content: ACTION_PLACEHOLDER,
          Dictionary: [{
            Tag: ACTION_PLACEHOLDER,
            Text: actionText
          }]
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
            M: mode
          }]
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
          timer: null
        };
        incomingScratchCards.set(id, ownPacket);
        createScratchCardCard(ownPacket);
        resetScratchCardForm();
        closeScratchCardPanel();
      } catch (error) {
        console.error("[FairyPost] scratch card send failed", error);
        outgoingScratchCards.delete(id);
        setScratchCardStatus("\u522E\u522E\u5361\u53D1\u9001\u5931\u8D25");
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
      card.style.padding = `${uiRem(4)} 0`;
      card.style.setProperty("--label-color", entry.sender?.LabelColor || "#888888");
      const row = document.createElement("div");
      row.className = "fairy-post-scratchcard-card-row";
      const icon = document.createElement("div");
      icon.className = "fairy-post-scratchcard-icon";
      icon.textContent = "\u{1F3AB}";
      const info = document.createElement("div");
      info.className = "fairy-post-scratchcard-info";
      const title = document.createElement("div");
      title.className = "fairy-post-scratchcard-title";
      title.textContent = "\u522E\u522E\u5361";
      const meta = document.createElement("div");
      meta.className = "fairy-post-scratchcard-meta";
      meta.textContent = `${entry.mode === "public" ? "\u516C\u5F00\u5185\u5BB9" : "\u5B8C\u5168\u76F2\u76D2"} \xB7 \u5171${entry.total}\u6761`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "fairy-post-scratchcard-button";
      button.textContent = "\u522E\u5F00";
      const note = document.createElement("div");
      note.className = "fairy-post-scratchcard-note";
      note.hidden = true;
      info.append(title, meta);
      row.append(icon, info, button);
      card.append(row, note);
      appendChatCard(card);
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
          To: packet.senderMemberNumber
        }]
      });
    }
    function scheduleScratchCardRetry(packet, attempt) {
      const delays = [500, 1e3, 2e3, 4e3];
      const delay = delays[attempt];
      if (!Number.isFinite(delay)) {
        packet.timer = setTimeout(() => {
          if (!packet.requesting || packet.claimed || packet.finished) return;
          packet.requesting = false;
          if (packet.button) {
            packet.button.disabled = false;
            packet.button.textContent = "\u522E\u5F00";
          }
          if (packet.note) {
            packet.note.hidden = false;
            packet.note.textContent = "\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5";
          }
        }, 4e3);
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
            packet.button.textContent = "\u5DF2\u8FC7\u671F";
          }
          if (packet.note) {
            packet.note.hidden = false;
            packet.note.textContent = "\u522E\u522E\u5361\u8BB0\u5F55\u5DF2\u5931\u6548";
          }
          return;
        }
        const result = assignScratchCardDraw(outgoing, Number(window.Player?.MemberNumber));
        if (!result) {
          packet.finished = true;
          if (packet.button) {
            packet.button.disabled = true;
            packet.button.textContent = "\u5DF2\u522E\u5B8C";
          }
          if (packet.note) {
            packet.note.hidden = false;
            packet.note.textContent = "\u522E\u522E\u5361\u5DF2\u7ECF\u522E\u5B8C";
          }
          return;
        }
        settleScratchCardDraw(packet, result);
        return;
      }
      packet.requesting = true;
      if (packet.button) {
        packet.button.disabled = true;
        packet.button.textContent = "\u8BF7\u6C42\u4E2D...";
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
          packet.note.textContent = "\u8BF7\u6C42\u53D1\u9001\u5931\u8D25\uFF0C\u6B63\u5728\u91CD\u8BD5";
        }
      }
      scheduleScratchCardRetry(packet, 0);
    }
    function handleScratchCardEnvelope(data, sender) {
      if (!sender || !window.ChatRoomData) return;
      const member = Number(sender.MemberNumber) || 0;
      if (!member || member === Number(window.Player?.MemberNumber)) return;
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_CONTENT) : null;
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
        timer: null
      };
      incomingScratchCards.set(packet.id, packet);
      createScratchCardCard(packet);
    }
    function assignScratchCardDraw(packet, memberNumber) {
      const member = Number(memberNumber) || 0;
      if (!packet || !member) return null;
      if (!(packet.claimed instanceof Map)) packet.claimed = /* @__PURE__ */ new Map();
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
            C: result.content
          }]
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
            R: reason
          }]
        });
      } catch (error) {
        console.warn("[FairyPost] scratch card reject failed", error);
      }
    }
    function handleScratchCardRequest(data, sender) {
      if (!sender) return;
      const member = Number(sender.MemberNumber) || 0;
      if (!member || member === Number(window.Player?.MemberNumber)) return;
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_REQUEST_CONTENT) : null;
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
        packet.note.textContent = `\u53D1\u73B0\uFF1A\u201C${result.content}\u201D`;
      }
      if (packet.button) {
        packet.button.disabled = true;
        packet.button.textContent = "\u5DF2\u522E\u5F00";
      }
      const claimant = getNickname(window.Player);
      try {
        ServerSend("ChatRoomChat", {
          Type: "Action",
          Content: ACTION_PLACEHOLDER,
          Dictionary: [{
            Tag: ACTION_PLACEHOLDER,
            Text: `${claimant} \u522E\u5F00\u4E86 ${packet.senderName} \u7684\u522E\u522E\u5361\uFF0C\u53D1\u73B0\u4E0A\u9762\u5199\u7740\u201C${result.content}\u201D\uFF1B\u522E\u522E\u5361\u5269\u4F59${remaining}/${packet.total}\u6761`
          }]
        });
      } catch (error) {
        console.warn("[FairyPost] scratch card action failed", error);
      }
    }
    function handleScratchCardResult(data, sender) {
      if (!sender || !window.ChatRoomData) return;
      const member = Number(sender.MemberNumber) || 0;
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_RESULT_CONTENT) : null;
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
      const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_REJECT_CONTENT) : null;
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
        packet.button.textContent = "\u5DF2\u522E\u5B8C";
      }
      if (packet.note) {
        packet.note.hidden = false;
        packet.note.textContent = "\u522E\u522E\u5361\u5DF2\u7ECF\u522E\u5B8C";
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
        [SCRATCH_CARD_REJECT_CONTENT, handleScratchCardReject]
      ],
      panel: {
        isOpen: () => Boolean(panel && !panel.hidden),
        close: closeScratchCardPanel,
        position: positionScratchCardPanel,
        tick: updateScratchCardPanel,
        isTarget: (target) => Boolean(
          panel?.contains(target) || ctx.ui.getLauncher("scratchcard")?.contains(target)
        )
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
      }
    };
  }

  // src/feature/file.js
  function createFileFeature(ctx) {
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
	<span>\u6587\u4EF6\u4F20\u8F93</span>
	<button type="button" class="fairy-post-file-close" data-file-action="close" title="\u5173\u95ED\u6587\u4EF6\u4F20\u8F93">\xD7</button>
	</div>
	<div class="fairy-post-file-preview">
	<div id="${FILE_NAME_ID}" class="fairy-post-file-name">\u672A\u9009\u62E9\u6587\u4EF6</div>
	<div id="${FILE_META_ID}" class="fairy-post-file-meta">\u6587\u4EF6\u540D \xB7 \u6269\u5C55\u540D \xB7 \u5927\u5C0F</div>
	</div>
	<div class="fairy-post-file-actions">
	<button type="button" id="${FILE_SELECT_ID}" data-file-action="select">\u9009\u62E9\u672C\u5730\u6587\u4EF6</button>
	<div id="${FILE_SIZE_METER_ID}" class="fairy-post-file-size-meter" title="\u5F53\u524D\u9009\u4E2D\u6587\u4EF6\u5927\u5C0F" role="progressbar" aria-valuemin="0" aria-valuemax="${MAX_FILE_BYTES}" aria-valuenow="0">
		<div class="fairy-post-file-size-track"><div id="${FILE_SIZE_FILL_ID}" class="fairy-post-file-size-fill"></div></div>
		<div id="${FILE_SIZE_TEXT_ID}" class="fairy-post-file-size-text">0.0KB/${(MAX_FILE_BYTES / 1024).toFixed(1)}KB</div>
	</div>
	<button type="button" id="${FILE_SEND_ID}" data-file-action="send" disabled>\u53D1\u9001</button>
	<button type="button" id="${FILE_CLEAR_ID}" data-file-action="clear">\u6E05\u9664</button>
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
      if (name) name.textContent = selection?.name || "\u672A\u9009\u62E9\u6587\u4EF6";
      if (meta) {
        meta.textContent = selection ? `\u6269\u5C55\u540D ${selection.extension} \xB7 ${formatFileSize(selection.size)}` : "\u6587\u4EF6\u540D \xB7 \u6269\u5C55\u540D \xB7 \u5927\u5C0F";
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
        send.textContent = busy ? "\u53D1\u9001\u4E2D..." : "\u53D1\u9001";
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
        setFileStatus("\u6587\u4EF6\u5927\u5C0F\u5FC5\u987B\u5728 1 \u5B57\u8282\u5230 1MB \u4E4B\u95F4");
        return;
      }
      const name = file.name || "\u672A\u547D\u540D\u6587\u4EF6";
      if (name.length > 255) {
        clearFileSelection();
        setFileStatus("\u6587\u4EF6\u540D\u592A\u957F\uFF0C\u6700\u591A 255 \u4E2A\u5B57\u7B26");
        return;
      }
      fileSelection = {
        file,
        name,
        mime: (file.type || "application/octet-stream").slice(0, 120),
        size: file.size,
        extension: getFileExtension(name)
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
        setFileStatus("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
        return;
      }
      if (!selection.file || selection.size > MAX_FILE_BYTES || selection.size <= 0) {
        setFileStatus("\u6587\u4EF6\u5927\u5C0F\u5FC5\u987B\u5728 1 \u5B57\u8282\u5230 1MB \u4E4B\u95F4");
        return;
      }
      ctx.busy.setSending(true);
      fileLoading = true;
      updateFilePanelState();
      setFileStatus("\u6B63\u5728\u8BFB\u53D6\u6587\u4EF6...");
      try {
        const buffer = await selection.file.arrayBuffer();
        if (!buffer || buffer.byteLength <= 0 || buffer.byteLength > MAX_FILE_BYTES) {
          setFileStatus("\u6587\u4EF6\u5927\u5C0F\u65E0\u6548");
          return;
        }
        const base64 = arrayBufferToBase64(buffer);
        if (base64.length > MAX_FILE_B64_CHARS) {
          setFileStatus("\u6587\u4EF6\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
          return;
        }
        const chunks = splitBase64(base64);
        if (chunks.length > MAX_CHUNKS) {
          setFileStatus("\u6587\u4EF6\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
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
          lastResendAt: 0
        };
        rememberOutgoing(record);
        const nickname = getNickname(Player);
        setFileStatus("\u6B63\u5728\u53D1\u9001...");
        await sendChunkedTransfer(record, `${nickname}\u5206\u4EAB\u4E86\u4E00\u4E2A\u6587\u4EF6`);
        fileLoading = false;
        ctx.busy.setSending(false);
        closeFilePanel();
        clearFileSelection();
      } catch (error) {
        console.error("[FairyPost] file send failed", error);
        setFileStatus("\u6587\u4EF6\u53D1\u9001\u5931\u8D25");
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
        )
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
      }
    };
  }

  // src/feature/voice.js
  function createVoiceFeature(ctx) {
    let panelRoot = null;
    let voiceClip = null;
    let voiceRecording = null;
    let voiceTimer = null;
    function createVoicePanel() {
      if (panelRoot) return;
      ctx.ui.injectStyle();
      const panel = document.createElement("div");
      panel.id = VOICE_PANEL_ID;
      panel.hidden = true;
      panel.innerHTML = `
	<div class="fairy-post-voice-header">
	<span>\u8BED\u97F3</span>
	<button type="button" class="fairy-post-voice-close" data-voice-action="close" title="\u5173\u95ED\u8BED\u97F3\u9762\u677F">\xD7</button>
	</div>
	<div class="fairy-post-voice-preview">
	<div id="${VOICE_TIME_ID}">\u672A\u5F55\u5236\u8BED\u97F3</div>
	<audio id="${VOICE_AUDIO_ID}" controls preload="metadata" hidden></audio>
	</div>
	<div class="fairy-post-voice-actions">
	<button type="button" id="${VOICE_RECORD_ID}" data-voice-action="record">\u5F00\u59CB\u5F55\u97F3</button>
	<button type="button" id="${VOICE_CLEAR_ID}" data-voice-action="clear">\u6E05\u9664</button>
	<button type="button" id="${VOICE_SEND_ID}" data-voice-action="send" disabled>\u53D1\u9001</button>
	</div>
	<div id="${VOICE_STATUS_ID}" class="fairy-post-voice-status" hidden></div>`;
      document.body.appendChild(panel);
      panelRoot = panel;
      panel.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const button = target?.closest("[data-voice-action]");
        if (!button) return;
        const action = button.dataset.voiceAction;
        if (action === "close") {
          closeVoicePanel();
        } else if (action === "record") {
          if (voiceRecording) stopVoiceRecording(false);
          else void startVoiceRecording();
        } else if (action === "clear") {
          clearVoiceClip();
        } else if (action === "send") {
          void sendVoice();
        }
      });
      updateVoicePanelState();
    }
    function setVoiceStatus(text) {
      if (!panelRoot) return;
      const status = panelRoot.querySelector(`#${VOICE_STATUS_ID}`);
      if (!status) return;
      status.textContent = String(text || "");
      status.hidden = !text;
      if (panelRoot && !panelRoot.hidden) positionVoicePanel();
    }
    function updateVoicePanelState() {
      if (!panelRoot) return;
      const time = panelRoot.querySelector(`#${VOICE_TIME_ID}`);
      const audio = panelRoot.querySelector(`#${VOICE_AUDIO_ID}`);
      const record = panelRoot.querySelector(`#${VOICE_RECORD_ID}`);
      const clear = panelRoot.querySelector(`#${VOICE_CLEAR_ID}`);
      const send = panelRoot.querySelector(`#${VOICE_SEND_ID}`);
      const recording = voiceRecording;
      const clip = voiceClip;
      if (time) {
        if (recording) {
          const elapsed = (performance.now() - recording.startedAt) / 1e3;
          time.textContent = `\u5F55\u97F3\u4E2D\uFF08${elapsed.toFixed(2)}\u79D2\uFF09`;
        } else if (clip) {
          time.textContent = `\u97F3\u9891\u65F6\u95F4\uFF08${clip.duration.toFixed(2)}\u79D2\uFF09`;
        } else {
          time.textContent = "\u672A\u5F55\u5236\u8BED\u97F3";
        }
      }
      if (audio) {
        if (clip) {
          if (audio.dataset.url !== clip.url) {
            audio.src = clip.url;
            audio.dataset.url = clip.url;
          }
          audio.hidden = false;
        } else {
          audio.pause();
          audio.removeAttribute("src");
          audio.removeAttribute("data-url");
          audio.load();
          audio.hidden = true;
        }
      }
      if (record) {
        record.textContent = recording ? "\u505C\u6B62\u5F55\u97F3" : "\u5F00\u59CB\u5F55\u97F3";
        record.classList.toggle("recording", Boolean(recording));
        record.disabled = ctx.busy.isSending();
      }
      if (clear) clear.disabled = ctx.busy.isSending() || !recording && !clip;
      if (send) send.disabled = ctx.busy.isSending() || Boolean(recording) || !clip;
    }
    function positionVoicePanel() {
      const anchor = ctx.ui.getPanelAnchor("voice");
      if (!panelRoot || panelRoot.hidden || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width = panelRoot.offsetWidth || uiPx(420);
      const height = panelRoot.offsetHeight || uiPx(190);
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
    function openVoicePanel() {
      ctx.panels.closeAll("voice");
      if (!panelRoot) createVoicePanel();
      if (!panelRoot) return;
      ctx.ui.closeMenus();
      panelRoot.hidden = false;
      panelRoot.style.visibility = "hidden";
      ctx.ui.getLauncher("voice")?.setAttribute("aria-expanded", "true");
      updateVoicePanelState();
      requestAnimationFrame(() => {
        if (!panelRoot || panelRoot.hidden) return;
        positionVoicePanel();
        panelRoot.style.visibility = "";
      });
    }
    function closeVoicePanel() {
      if (!panelRoot) return;
      if (voiceRecording) stopVoiceRecording(false);
      panelRoot.hidden = true;
      panelRoot.style.visibility = "";
      ctx.ui.getLauncher("voice")?.setAttribute("aria-expanded", "false");
    }
    function toggleVoicePanel() {
      if (panelRoot && !panelRoot.hidden) {
        closeVoicePanel();
      } else {
        openVoicePanel();
      }
    }
    function clearVoiceClip() {
      if (voiceRecording) stopVoiceRecording(true);
      if (voiceClip?.url) URL.revokeObjectURL(voiceClip.url);
      voiceClip = null;
      setVoiceStatus("");
      updateVoicePanelState();
    }
    function pickVoiceMime() {
      if (typeof MediaRecorder === "undefined") return "";
      const candidates = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/webm",
        "audio/mp4"
      ];
      return candidates.find((type) => {
        try {
          return MediaRecorder.isTypeSupported(type);
        } catch {
          return false;
        }
      }) || "";
    }
    async function startVoiceRecording() {
      if (voiceRecording || ctx.busy.isSending()) return;
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function" || typeof MediaRecorder === "undefined") {
        setVoiceStatus("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u5F55\u97F3");
        return;
      }
      clearVoiceClip();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (error) {
        console.warn("[FairyPost] microphone failed", error);
        setVoiceStatus("\u65E0\u6CD5\u8BBF\u95EE\u9EA6\u514B\u98CE\uFF0C\u8BF7\u5141\u8BB8\u5F55\u97F3\u6743\u9650");
        return;
      }
      let recorder;
      try {
        const mime = pickVoiceMime();
        recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      } catch (error) {
        console.warn("[FairyPost] recorder failed", error);
        stream.getTracks().forEach((track) => track.stop());
        setVoiceStatus("\u65E0\u6CD5\u542F\u52A8\u5F55\u97F3");
        return;
      }
      const recording = {
        recorder,
        stream,
        chunks: [],
        startedAt: performance.now(),
        mime: recorder.mimeType || "audio/webm",
        cancelled: false
      };
      voiceRecording = recording;
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data && event.data.size > 0) recording.chunks.push(event.data);
      });
      recorder.addEventListener("stop", () => finishVoiceRecording(recording), { once: true });
      recorder.addEventListener("error", () => {
        setVoiceStatus("\u5F55\u97F3\u5931\u8D25");
        stopVoiceRecording(true);
      }, { once: true });
      try {
        recorder.start(250);
      } catch (error) {
        console.warn("[FairyPost] recorder start failed", error);
        stream.getTracks().forEach((track) => track.stop());
        voiceRecording = null;
        setVoiceStatus("\u65E0\u6CD5\u542F\u52A8\u5F55\u97F3");
        updateVoicePanelState();
        return;
      }
      voiceTimer = setInterval(() => updateVoicePanelState(), 100);
      setVoiceStatus("");
      updateVoicePanelState();
    }
    function stopVoiceRecording(cancel) {
      const recording = voiceRecording;
      if (!recording) return;
      recording.cancelled = Boolean(cancel);
      try {
        if (recording.recorder.state !== "inactive") recording.recorder.stop();
        else finishVoiceRecording(recording);
      } catch {
        finishVoiceRecording(recording);
      }
    }
    function finishVoiceRecording(recording) {
      if (!recording || voiceRecording !== recording) return;
      voiceRecording = null;
      if (voiceTimer) {
        clearInterval(voiceTimer);
        voiceTimer = null;
      }
      try {
        recording.stream.getTracks().forEach((track) => track.stop());
      } catch {
      }
      if (recording.cancelled) {
        updateVoicePanelState();
        return;
      }
      const duration = (performance.now() - recording.startedAt) / 1e3;
      const blob = new Blob(recording.chunks, { type: recording.mime || "audio/webm" });
      if (!blob.size) {
        setVoiceStatus("\u6CA1\u6709\u5F55\u5230\u97F3\u9891");
        updateVoicePanelState();
        return;
      }
      if (blob.size > MAX_VOICE_BYTES) {
        setVoiceStatus("\u8BED\u97F3\u592A\u5927\uFF0C\u8BF7\u5F55\u5236\u66F4\u77ED\u7684\u8BED\u97F3");
        updateVoicePanelState();
        return;
      }
      if (voiceClip?.url) URL.revokeObjectURL(voiceClip.url);
      voiceClip = {
        blob,
        url: URL.createObjectURL(blob),
        duration: Math.max(0.01, duration),
        mime: blob.type || recording.mime || "audio/webm",
        size: blob.size
      };
      setVoiceStatus("");
      updateVoicePanelState();
    }
    async function sendVoice() {
      const clip = voiceClip;
      if (!clip || voiceRecording || ctx.busy.isSending()) return;
      if (!window.ChatRoomData || typeof ServerSend !== "function") {
        setVoiceStatus("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
        return;
      }
      if (clip.size > MAX_VOICE_BYTES) {
        setVoiceStatus("\u8BED\u97F3\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
        return;
      }
      ctx.busy.setSending(true);
      updateVoicePanelState();
      setVoiceStatus("\u6B63\u5728\u53D1\u9001...");
      try {
        const buffer = await clip.blob.arrayBuffer();
        if (!buffer || buffer.byteLength <= 0 || buffer.byteLength > MAX_VOICE_BYTES) {
          setVoiceStatus("\u8BED\u97F3\u5927\u5C0F\u65E0\u6548");
          return;
        }
        const base64 = arrayBufferToBase64(buffer);
        if (base64.length > MAX_VOICE_B64_CHARS) {
          setVoiceStatus("\u8BED\u97F3\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
          return;
        }
        const chunks = splitBase64(base64);
        if (chunks.length > MAX_CHUNKS) {
          setVoiceStatus("\u8BED\u97F3\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
          return;
        }
        const record = {
          id: makeTransferId(),
          kind: "voice",
          chunks,
          total: base64.length,
          count: chunks.length,
          mime: clip.mime,
          size: buffer.byteLength,
          duration: clip.duration,
          createdAt: Date.now(),
          lastResendAt: 0
        };
        rememberOutgoing(record);
        const nickname = getNickname(Player);
        await sendChunkedTransfer(record, `${nickname}\u53D1\u9001\u4E86\u4E00\u6761\u8BED\u97F3`);
        clearVoiceClip();
        closeVoicePanel();
      } catch (error) {
        console.error("[FairyPost] voice send failed", error);
        setVoiceStatus("\u8BED\u97F3\u53D1\u9001\u5931\u8D25");
      } finally {
        ctx.busy.setSending(false);
        updateVoicePanelState();
        ctx.ui.refreshSendingState();
      }
    }
    function cleanupVoicePanel() {
      if (voiceTimer) {
        clearInterval(voiceTimer);
        voiceTimer = null;
      }
      const recording = voiceRecording;
      if (recording) {
        recording.cancelled = true;
        try {
          if (recording.recorder.state !== "inactive") recording.recorder.stop();
        } catch {
        }
        try {
          recording.stream.getTracks().forEach((track) => track.stop());
        } catch {
        }
        voiceRecording = null;
      }
      if (voiceClip?.url) URL.revokeObjectURL(voiceClip.url);
      voiceClip = null;
      panelRoot?.remove();
      panelRoot = null;
    }
    return {
      panel: {
        isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
        close: closeVoicePanel,
        position: positionVoicePanel,
        isTarget: (target) => Boolean(
          panelRoot?.contains(target) || ctx.ui.getLauncher("voice")?.contains(target)
        )
      },
      open: openVoicePanel,
      close: closeVoicePanel,
      toggle: toggleVoicePanel,
      isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
      cleanup() {
        closeVoicePanel();
        cleanupVoicePanel();
      }
    };
  }

  // src/generated/emoji-manifest.js
  var EMOJI_MANIFEST = [
    "001_Welcome.png",
    "002_Sleepy.png",
    "003_Like.png",
    "004_Scare.png",
    "005_Wronged.png",
    "101_Moran.png",
    "102_Catzia.png",
    "103_Rain.png"
  ];

  // src/feature/emoji.js
  var EMOJI_REPO = "Feylua/FairyPost";
  var EMOJI_BRANCH = "main";
  var EMOJI_DIRECTORY = "emoji";
  var EMOJI_COMPRESS_MAX_DIMENSION = 2048;
  var EMOJI_COMPRESS_QUALITIES = [0.9, 0.75, 0.6, 0.45, 0.3, 0.2, 0.1];
  function createEmojiFeature(app) {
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
        fallbackUrl: emojiRawUrl(name, revision)
      };
    }
    async function fetchJsonWithTimeout(url, timeout = 8e3) {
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
        throw new Error("GitHub \u672A\u8FD4\u56DE\u6709\u6548\u7684\u63D0\u4EA4\u7248\u672C");
      }
      return sha;
    }
    async function loadEmojiItems() {
      if (catalogLoaded) return items;
      if (loadPromise) return loadPromise;
      loading = true;
      setEmojiStatus("\u52A0\u8F7D\u4E2D...");
      loadPromise = (async () => {
        const names = (Array.isArray(EMOJI_MANIFEST) ? EMOJI_MANIFEST : []).filter((name) => typeof name === "string" && name.length > 0);
        const revision = await fetchEmojiRevision().catch((error) => {
          console.warn("[FairyPost] emoji revision failed", error);
          return EMOJI_BRANCH;
        });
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
        setEmojiStatus("\u52A0\u8F7D\u4E2D...");
        return;
      }
      if (!items.length) {
        grid.replaceChildren();
        setEmojiStatus("\u6682\u65E0\u8868\u60C5\u5305");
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
	<span>\u8868\u60C5\u5305</span>
	<span class="fairy-post-emoji-status" id="${EMOJI_STATUS_ID}" hidden></span>
	<button type="button" data-emoji-close title="\u5173\u95ED">\xD7</button>
	</div>
	<div class="fairy-post-emoji-grid" id="${EMOJI_GRID_ID}"></div>
	<div class="fairy-post-emoji-footer">
	<button type="button" id="${EMOJI_LOCAL_BUTTON_ID}" data-emoji-local title="\u53D1\u9001\u672C\u5730\u6587\u4EF6\u4E3A\u8868\u60C5\u5305">\u53D1\u9001\u672C\u5730\u6587\u4EF6</button>
	<span class="fairy-post-emoji-hint">\u5927\u4E8E120KB\u7684\u56FE\u7247\u4F1A\u81EA\u52A8\u538B\u7F29</span>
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
      const panelWidth = panel.offsetWidth || uiPx(544);
      const edge = uiPx(8);
      panel.style.left = `${Math.max(edge, Math.min(rect.left, window.innerWidth - panelWidth - edge))}px`;
      panel.style.top = "auto";
      panel.style.bottom = `${Math.max(edge, window.innerHeight - rect.top + edge)}px`;
      panel.style.maxHeight = `${Math.max(uiPx(180), rect.top - uiPx(16))}px`;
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
        height: Number(source?.height || source?.naturalHeight) || 0
      };
    }
    function isValidEmojiDimensions(width, height) {
      return Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0 && width * height <= MAX_IMAGE_PIXELS;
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
      throw new Error("\u8868\u60C5\u5305\u56FE\u7247\u52A0\u8F7D\u5931\u8D25");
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
        EMOJI_COMPRESS_MAX_DIMENSION / sourceHeight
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
      if (!base64 || !mime || !EMOJI_IMAGE_MIMES.includes(mime) || !isValidEmojiDimensions(width, height) || !Number.isInteger(size) || size < 1 || size > EMOJI_MAX_BYTES || base64.length > EMOJI_MAX_B64_CHARS) {
        throw new Error("\u8868\u60C5\u5305\u6570\u636E\u65E0\u6548");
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
        lastResendAt: 0
      };
      rememberOutgoing(record);
      const nickname = getNickname(Player);
      await sendSingleTransfer(record, `${nickname}\u53D1\u9001\u4E86\u4E00\u4E2A\u8868\u60C5\u5305`);
    }
    async function sendEmoji(index) {
      if (app.busy.isSending() || emojiSending) return;
      const entry = items[index];
      if (!entry) return;
      if (!window.ChatRoomData || typeof ServerSend !== "function") {
        app.ui.toast("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
        return;
      }
      app.busy.setSending(true);
      emojiSending = true;
      setEmojiStatus("\u53D1\u9001\u4E2D...");
      let loaded = null;
      try {
        loaded = await fetchEmojiSource(entry);
        const size = getEmojiImageSize(loaded.source);
        const mime = resolveEmojiMime(loaded.blob, entry.name);
        let sentRaw = false;
        if (mime && isValidEmojiDimensions(size.width, size.height) && loaded.blob.size <= EMOJI_MAX_BYTES) {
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
            setEmojiStatus("\u53D1\u9001\u5931\u8D25");
            return;
          }
          await sendEmojiRecord(output.base64, output.mime, output.width, output.height, output.size);
        }
        setEmojiStatus("\u5DF2\u53D1\u9001");
        closeEmojiPanel();
        setTimeout(() => {
          if (panelRoot && !panelRoot.hidden) setEmojiStatus("");
        }, 1200);
      } catch (error) {
        console.error("[FairyPost] emoji send failed", error);
        app.ui.toast("\u8868\u60C5\u5305\u53D1\u9001\u5931\u8D25");
        setEmojiStatus("\u53D1\u9001\u5931\u8D25");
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
        app.ui.toast("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
        return;
      }
      const mime = resolveEmojiMime(file, file.name);
      if (!mime) {
        setEmojiLocalStatus("\u4E0D\u652F\u6301\u7684\u56FE\u7247\u683C\u5F0F");
        return;
      }
      app.busy.setSending(true);
      emojiSending = true;
      setEmojiStatus("\u53D1\u9001\u4E2D...");
      let loaded = null;
      try {
        loaded = await decodeImageSource(file);
        const size = getEmojiImageSize(loaded.source);
        if (!isValidEmojiDimensions(size.width, size.height)) {
          setEmojiTooLargeStatus();
          setEmojiStatus("\u53D1\u9001\u5931\u8D25");
          return;
        }
        if (file.size > EMOJI_MAX_BYTES) {
          const output = createEmojiCompressedPayload(loaded.source);
          if (!output) {
            setEmojiTooLargeStatus();
            setEmojiStatus("\u53D1\u9001\u5931\u8D25");
            return;
          }
          await sendEmojiRecord(output.base64, output.mime, output.width, output.height, output.size);
        } else {
          const buffer = await file.arrayBuffer();
          if (buffer.byteLength < 1 || buffer.byteLength > EMOJI_MAX_BYTES) {
            setEmojiTooLargeStatus();
            setEmojiStatus("\u53D1\u9001\u5931\u8D25");
            return;
          }
          const base64 = arrayBufferToBase64(buffer);
          await sendEmojiRecord(base64, mime, size.width, size.height, buffer.byteLength);
        }
        setEmojiStatus("\u5DF2\u53D1\u9001");
        closeEmojiPanel();
      } catch (error) {
        console.error("[FairyPost] local emoji send failed", error);
        app.ui.toast("\u8868\u60C5\u5305\u53D1\u9001\u5931\u8D25");
        setEmojiStatus("\u53D1\u9001\u5931\u8D25");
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
        )
      },
      open: openEmojiPanel,
      close: closeEmojiPanel,
      toggle: toggleEmojiPanel,
      isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
      cleanup: cleanupEmojiPanel
    };
  }

  // src/feature/doodle.js
  function createDoodleFeature(app) {
    const state2 = {
      panel: null,
      canvas: null,
      ctx: null,
      stage: null,
      stageCtx: null,
      boardW: DEFAULT_BOARD_W,
      boardH: DEFAULT_BOARD_H,
      resizing: null,
      imageInput: null,
      imageLoading: false,
      imageLoadId: 0,
      placement: null,
      textPlacement: null,
      sendBtn: null,
      undoBtn: null,
      history: [],
      drawing: false,
      dirty: false,
      size: DEFAULT_BRUSH_WIDTH,
      textSize: DEFAULT_TEXT_SIZE,
      color: DEFAULT_BRUSH_COLOR,
      tool: "brush",
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      snapshot: null,
      dirtyAtStart: false,
      activeMenu: null,
      sizeMeterTimer: null
    };
    const boardContextMenu2 = createBoardContextMenu({
      pluginId: "fairy-post-doodle-board",
      contextType: "fairyPostDoodleBoard",
      copy: copyBoardToClipboard,
      paste: importClipboardImage
    });
    function onBoardContextMenu(event) {
      event.preventDefault();
      event.stopPropagation();
      boardContextMenu2.show(event);
    }
    function togglePanel() {
      if (state2.panel && !state2.panel.hidden) {
        closePanel();
      } else {
        openPanel();
      }
    }
    function openPanel() {
      app.panels.closeAll("doodle");
      if (!state2.panel) createPanel();
      if (!state2.panel) return;
      closeMenus();
      clearStatus();
      updateSizeButton();
      updateUndoButton();
      state2.panel.hidden = false;
      state2.panel.style.visibility = "hidden";
      app.ui.getLauncher("doodle")?.setAttribute("aria-expanded", "true");
      requestAnimationFrame(() => {
        positionPanel();
        updateSizeMeter();
        state2.panel.style.visibility = "";
      });
    }
    function closePanel() {
      if (!state2.panel) return;
      state2.resizing = null;
      state2.panel.classList.remove("fairy-post-resizing");
      if (state2.textPlacement) cancelTextPlacement();
      if (state2.placement) cancelImagePlacement();
      if (state2.imageLoading) {
        state2.imageLoadId += 1;
        state2.imageLoading = false;
        if (state2.canvas) state2.canvas.style.pointerEvents = "";
      }
      closeMenus();
      if (state2.snapshot && state2.ctx) {
        state2.ctx.putImageData(state2.snapshot, 0, 0);
        setDirty(state2.dirtyAtStart);
      }
      state2.drawing = false;
      state2.snapshot = null;
      state2.panel.hidden = true;
      app.ui.getLauncher("doodle")?.setAttribute("aria-expanded", "false");
    }
    function positionPanel() {
      const anchor = app.ui.getPanelAnchor("doodle");
      if (!state2.panel || state2.panel.hidden || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width = state2.panel.offsetWidth || uiPx(600);
      const height = state2.panel.offsetHeight || uiPx(412);
      const edge = uiPx(8);
      let left = rect.left;
      left = Math.max(edge, Math.min(left, window.innerWidth - width - edge));
      let bottom = window.innerHeight - rect.top + edge;
      const maxBottom = window.innerHeight - height - edge;
      if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
      bottom = Math.max(edge, bottom);
      state2.panel.dataset.placement = "above";
      state2.panel.style.left = `${Math.round(left)}px`;
      state2.panel.style.top = "auto";
      state2.panel.style.bottom = `${Math.round(bottom)}px`;
    }
    function createPanel() {
      if (state2.panel) return;
      app.ui.injectStyle();
      const panel = document.createElement("div");
      panel.id = PANEL_ID;
      panel.hidden = true;
      panel.innerHTML = `
	<div id="${BOARD_ID}">
	<canvas id="${CANVAS_ID}" width="${state2.boardW}" height="${state2.boardH}"></canvas>
	<canvas id="${STAGE_ID}" width="${state2.boardW}" height="${state2.boardH}" hidden></canvas>
	<div id="${RESIZE_HANDLE_ID}" title="\u62D6\u62FD\u8C03\u6574\u753B\u5E03\u5927\u5C0F\uFF08\u6700\u5927 600\xD7360\uFF09"></div>
	<div id="${TEXT_OVERLAY_ID}" hidden>
		<div id="${TEXT_DRAG_ID}" title="\u62D6\u52A8\u6587\u672C\u6846">\u62D6\u52A8</div>
		<div id="${TEXT_CONTENT_ID}" contenteditable="true" spellcheck="false" data-placeholder="\u8F93\u5165\u6587\u5B57"></div>
		<div id="${TEXT_ROTATE_ID}" title="\u62D6\u52A8\u65CB\u8F6C\u6587\u5B57" hidden>\u21BB</div>
	</div>
	</div>
	<div id="${PLACEMENT_BAR_ID}" hidden>
	<button type="button" data-place-action="cancel" title="\u53D6\u6D88\u56FE\u7247\u653E\u7F6E">\u53D6\u6D88</button>
	<button type="button" data-place-action="back" title="\u8FD4\u56DE\u88C1\u526A" hidden>\u4E0A\u4E00\u6B65</button>
	<span id="fairy-post-placement-step">1/2 \u88C1\u526A</span>
	<button type="button" data-place-action="confirm" title="\u786E\u8BA4">\u4E0B\u4E00\u6B65</button>
	</div>
	<div id="${TOOLBAR_ID}">
	<button type="button" data-action="close" title="\u5173\u95ED\u753B\u677F">\xD7</button>
	<button type="button" data-action="image" data-menu="image" aria-expanded="false" title="\u63D2\u5165\u56FE\u7247">
		<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
			<rect x="3" y="4" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
			<circle cx="7.5" cy="8.5" r="1.3" fill="currentColor"/>
			<path d="m4 16 4-4 3 3 2-2 4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
			<path d="M18 15v6M15 18h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
		</svg>
	</button>
	<button type="button" data-menu="tool" aria-expanded="false" title="\u9009\u62E9\u5DE5\u5177">\u753B\u7B14</button>
	<button type="button" data-menu="size" aria-expanded="false" title="\u7EBF\u6761\u7C97\u7EC6">3px</button>
	<button type="button" data-menu="color" aria-expanded="false" title="\u8C03\u8272\u677F"><span class="fairy-post-swatch"></span>\u989C\u8272</button>
	<div id="${SIZE_METER_ID}" title="\u5F53\u524D\u753B\u5E03 PNG Base64 \u5927\u5C0F" role="progressbar" aria-valuemin="0" aria-valuemax="${MAX_B64_CHARS}" aria-valuenow="0">
		<div id="${SIZE_TRACK_ID}"><div id="${SIZE_FILL_ID}"></div></div>
		<div id="${SIZE_TEXT_ID}">0.0KB/${(MAX_B64_CHARS / 1024).toFixed(1)}KB</div>
	</div>
	<button type="button" id="${UNDO_ID}" data-action="undo" disabled title="\u64A4\u9500\u4E0A\u4E00\u6B65">\u64A4\u9500 0/3</button>
	<button type="button" data-action="clear" title="\u6E05\u7A7A\u753B\u677F">\u6E05\u7A7A</button>
	<button type="button" id="${SEND_ID}" data-action="send" disabled title="\u53D1\u9001\u6D82\u9E26">\u53D1\u9001</button>

	<div class="fairy-post-menu" data-menu-panel="tool" hidden>
		${TOOL_DEFS.map((tool) => `<button type="button" data-tool="${tool.id}">${tool.name}</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="size" hidden>
		${BRUSH_SIZES.map((size) => `<button type="button" data-size="${size}"><span class="fairy-post-size-line" style="height:${uiRem(size)}"></span>${size}px</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="color" hidden>
		${BRUSH_COLORS.map((color) => `<button type="button" class="fairy-post-color-option" data-color="${color.value}" style="--swatch:${color.value}" title="${color.name}" aria-label="${color.name}"></button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="image" hidden>
		<button type="button" class="fairy-post-export-option" data-image-source="export">\u5BFC\u51FA\u5F53\u524D\u753B\u677F</button>
		<button type="button" data-image-source="file">\u5BFC\u5165\u672C\u5730\u6587\u4EF6</button>
		<button type="button" data-image-source="clipboard">\u5BFC\u5165\u526A\u8D34\u677F</button>
		<button type="button" data-image-source="url">\u5BFC\u5165\u5916\u90E8\u94FE\u63A5</button>
		<div class="fairy-post-image-url" data-image-url-box hidden>
			<input id="${IMAGE_URL_ID}" type="url" inputmode="url" spellcheck="false" placeholder="https://example.com/image.png">
			<button type="button" id="${IMAGE_URL_LOAD_ID}" data-image-url-load>\u63D2\u5165</button>
		</div>
	</div>
	</div>
	<div id="${STATUS_ID}" hidden><span></span></div>
	<input id="${IMAGE_INPUT_ID}" type="file" accept="${IMAGE_FILE_ACCEPT}" tabindex="-1">`;
      document.body.appendChild(panel);
      state2.panel = panel;
      const canvas = panel.querySelector(`#${CANVAS_ID}`);
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) {
        console.error("[FairyPost] cannot create canvas context");
        panel.remove();
        state2.panel = null;
        return;
      }
      const stage = panel.querySelector(`#${STAGE_ID}`);
      const stageCtx = stage?.getContext("2d");
      if (!stage || !stageCtx) {
        console.error("[FairyPost] cannot create stage canvas context");
        panel.remove();
        state2.panel = null;
        return;
      }
      state2.canvas = canvas;
      state2.ctx = ctx;
      state2.stage = stage;
      state2.stageCtx = stageCtx;
      state2.sendBtn = panel.querySelector(`#${SEND_ID}`);
      state2.undoBtn = panel.querySelector(`#${UNDO_ID}`);
      state2.imageInput = panel.querySelector(`#${IMAGE_INPUT_ID}`);
      updateUndoButton();
      const board = panel.querySelector(`#${BOARD_ID}`);
      if (board) {
        board.style.width = uiRem(state2.boardW);
        board.style.aspectRatio = `${state2.boardW} / ${state2.boardH}`;
      }
      const resizeHandle = panel.querySelector(`#${RESIZE_HANDLE_ID}`);
      if (resizeHandle) {
        resizeHandle.addEventListener("pointerdown", beginResize);
        resizeHandle.addEventListener("pointermove", onResizeMove);
        resizeHandle.addEventListener("pointerup", endResize);
        resizeHandle.addEventListener("pointercancel", endResize);
      }
      updateResizeHandleTitle();
      if (state2.imageInput) {
        state2.imageInput.addEventListener("change", () => {
          const file = state2.imageInput?.files?.[0];
          if (state2.imageInput) state2.imageInput.value = "";
          if (file) void startImagePlacement(file);
        });
      }
      const imageUrlInput = panel.querySelector(`#${IMAGE_URL_ID}`);
      if (imageUrlInput) {
        imageUrlInput.addEventListener("keydown", (event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          event.stopPropagation();
          void importImageFromUrl();
        });
      }
      panel.addEventListener("click", (event) => {
        if (state2.imageLoading) return;
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        const placeButton = target.closest("button[data-place-action]");
        if (placeButton && !placeButton.hidden) {
          handlePlacementAction(placeButton.dataset.placeAction);
          return;
        }
        const menuButton = target.closest("button[data-menu]");
        if (menuButton) {
          toggleMenu(menuButton.dataset.menu);
          return;
        }
        const urlLoad = target.closest("[data-image-url-load]");
        if (urlLoad && urlLoad.closest(".fairy-post-menu")) {
          void importImageFromUrl();
          return;
        }
        const imageSource = target.closest("[data-image-source]");
        if (imageSource && imageSource.closest(".fairy-post-menu")) {
          const source = imageSource.dataset.imageSource;
          if (source === "url") {
            const box = imageSource.closest(".fairy-post-menu")?.querySelector("[data-image-url-box]");
            if (box) {
              box.hidden = false;
              box.querySelector("input")?.focus();
            }
            return;
          }
          closeMenus();
          if (source === "export") {
            void exportDoodleBoard();
          } else if (source === "clipboard") {
            void importClipboardImage();
          } else if (source === "file") {
            openImagePicker();
          }
          return;
        }
        const option = target.closest("[data-size], [data-text-size], [data-color], [data-tool]");
        if (option && option.closest(".fairy-post-menu")) {
          if (option.dataset.size != null) {
            const size = Number(option.dataset.size);
            if (BRUSH_SIZES.includes(size)) state2.size = size;
            updateSizeButton();
          } else if (option.dataset.textSize != null) {
            const size = Number(option.dataset.textSize);
            if (TEXT_SIZES.includes(size)) state2.textSize = size;
            updateSizeButton();
          } else if (option.dataset.color != null) {
            const color = option.dataset.color;
            if (BRUSH_COLORS.some((item) => item.value === color)) state2.color = color;
            updateColorButton();
          } else if (option.dataset.tool != null) {
            const tool = option.dataset.tool;
            if (TOOL_DEFS.some((item) => item.id === tool)) state2.tool = tool;
            updateToolButton();
            updateSizeButton();
          }
          updateMenuSelections();
          closeMenus();
          return;
        }
        const button = target.closest("button[data-action]");
        if (!button) return;
        switch (button.dataset.action) {
          case "close":
            closePanel();
            break;
          case "undo":
            undoCanvas();
            break;
          case "clear":
            clearCanvasWithHistory();
            break;
          case "image":
            openImagePicker();
            break;
          case "send":
            void sendDoodle();
            break;
        }
      });
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerUp);
      canvas.addEventListener("contextmenu", onBoardContextMenu);
      stage.addEventListener("pointerdown", onStagePointerDown);
      stage.addEventListener("pointermove", onStagePointerMove);
      stage.addEventListener("pointerup", onStagePointerUp);
      stage.addEventListener("pointercancel", onStagePointerUp);
      stage.addEventListener("contextmenu", onBoardContextMenu);
      const textOverlay = panel.querySelector(`#${TEXT_OVERLAY_ID}`);
      const textContent = panel.querySelector(`#${TEXT_CONTENT_ID}`);
      const textDrag = panel.querySelector(`#${TEXT_DRAG_ID}`);
      if (textContent) {
        textContent.addEventListener("input", onTextInput);
        textContent.addEventListener("paste", onTextPaste);
      }
      if (textDrag) {
        textDrag.addEventListener("pointerdown", beginTextDrag);
        textDrag.addEventListener("pointermove", onTextDragMove);
        textDrag.addEventListener("pointerup", endTextDrag);
        textDrag.addEventListener("pointercancel", endTextDrag);
      }
      if (textOverlay) {
        textOverlay.addEventListener("pointerdown", beginTextRotate);
        textOverlay.addEventListener("pointermove", onTextRotateMove);
        textOverlay.addEventListener("pointerup", endTextRotate);
        textOverlay.addEventListener("pointercancel", endTextRotate);
      }
      updateToolButton();
      updateSizeButton();
      updateColorButton();
      updateMenuSelections();
      resetCanvas();
      updateSizeMeter();
    }
    function applyBoardSize(width, height, backing, baseHeight) {
      const w = clamp(Math.round(width), MIN_BOARD_W, MAX_BOARD_W);
      const h = clamp(Math.round(height), MIN_BOARD_H, MAX_BOARD_H);
      if (w === state2.boardW && h === state2.boardH) return false;
      state2.boardW = w;
      state2.boardH = h;
      state2.snapshot = null;
      const canvas = state2.canvas;
      const ctx = state2.ctx;
      if (canvas && ctx) {
        canvas.width = w;
        canvas.height = h;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        if (backing) {
          ctx.drawImage(backing, 0, h - baseHeight);
        }
        ctx.strokeStyle = state2.color;
        ctx.fillStyle = state2.color;
        ctx.lineWidth = state2.size;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
      if (state2.stage) {
        state2.stage.width = w;
        state2.stage.height = h;
        state2.stageCtx?.clearRect(0, 0, w, h);
      }
      const board = state2.panel?.querySelector(`#${BOARD_ID}`);
      if (board) {
        board.style.width = uiRem(w);
        board.style.aspectRatio = `${w} / ${h}`;
      }
      updateResizeHandleTitle();
      positionPanel();
      return true;
    }
    function updateResizeHandleTitle() {
      const handle = state2.panel?.querySelector(`#${RESIZE_HANDLE_ID}`);
      if (handle) {
        handle.title = `\u62D6\u62FD\u8C03\u6574\u753B\u5E03\u5927\u5C0F\uFF08\u5F53\u524D ${state2.boardW}\xD7${state2.boardH}\uFF0C\u6700\u5927 600\xD7360\uFF09`;
      }
    }
    function beginResize(event) {
      if (state2.imageLoading || state2.placement || state2.textPlacement || app.busy.isSending() || state2.drawing) return;
      if (!state2.canvas || !state2.panel) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      clearStatus();
      closeMenus();
      pushHistory();
      const board = state2.panel.querySelector(`#${BOARD_ID}`);
      const rect = board?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      const backing = document.createElement("canvas");
      backing.width = state2.boardW;
      backing.height = state2.boardH;
      const backingCtx = backing.getContext("2d");
      if (!backingCtx) return;
      backingCtx.drawImage(state2.canvas, 0, 0);
      state2.resizing = {
        startX: event.clientX,
        startY: event.clientY,
        startW: state2.boardW,
        startH: state2.boardH,
        scaleX: state2.boardW / rect.width,
        scaleY: state2.boardH / rect.height,
        backing,
        changed: false
      };
      state2.panel.classList.add("fairy-post-resizing");
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
      }
    }
    function onResizeMove(event) {
      const resizing = state2.resizing;
      if (!resizing) return;
      event.preventDefault();
      event.stopPropagation();
      const dx = (event.clientX - resizing.startX) * resizing.scaleX;
      const dy = (resizing.startY - event.clientY) * resizing.scaleY;
      const width = clamp(resizing.startW + dx, MIN_BOARD_W, MAX_BOARD_W);
      const height = clamp(resizing.startH + dy, MIN_BOARD_H, MAX_BOARD_H);
      if (applyBoardSize(width, height, resizing.backing, resizing.startH)) {
        resizing.changed = true;
      }
    }
    function endResize(event) {
      const resizing = state2.resizing;
      if (!resizing) return;
      event.preventDefault();
      event.stopPropagation();
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
      }
      state2.resizing = null;
      state2.panel?.classList.remove("fairy-post-resizing");
      if (resizing.changed) {
        setDirty(true);
        scheduleSizeMeterUpdate();
      }
      positionPanel();
    }
    function getGameFontFamily() {
      try {
        const family = getComputedStyle(document.body).fontFamily;
        if (family) return family;
      } catch {
      }
      return "Arial, Helvetica, sans-serif";
    }
    function getTextOverlayParts() {
      return {
        overlay: state2.panel?.querySelector(`#${TEXT_OVERLAY_ID}`) ?? null,
        content: state2.panel?.querySelector(`#${TEXT_CONTENT_ID}`) ?? null,
        drag: state2.panel?.querySelector(`#${TEXT_DRAG_ID}`) ?? null,
        rotate: state2.panel?.querySelector(`#${TEXT_ROTATE_ID}`) ?? null
      };
    }
    function getTextScale() {
      const board = state2.panel?.querySelector(`#${BOARD_ID}`);
      const rect = board?.getBoundingClientRect();
      return rect && rect.width ? rect.width / state2.boardW : 1;
    }
    function startTextPlacement(point) {
      if (state2.textPlacement || state2.placement || state2.imageLoading || app.busy.isSending() || state2.resizing) return;
      const { overlay, content, drag, rotate } = getTextOverlayParts();
      if (!overlay || !content || !drag || !rotate) return;
      closeMenus();
      clearStatus();
      const fontSize = normalizeSizeValue(state2.textSize, getSizeSpec("text"));
      state2.textPlacement = {
        stage: 1,
        x: point.x,
        y: point.y,
        boxW: 64,
        boxH: Math.round(fontSize * 1.25) + TEXT_PAD * 2,
        fontSize,
        color: state2.color,
        fontFamily: getGameFontFamily(),
        rotation: 0,
        lines: [""],
        lineHeight: Math.round(fontSize * 1.25),
        drag: null,
        rotate: null,
        stageChangedAt: 0
      };
      overlay.hidden = false;
      overlay.classList.remove("stage2", "rotating");
      content.textContent = "";
      content.contentEditable = "true";
      drag.hidden = false;
      rotate.hidden = false;
      measureTextPlacement(state2.textPlacement);
      updateTextOverlayGeometry(state2.textPlacement);
      showTextUI();
      requestAnimationFrame(() => {
        if (!state2.textPlacement) return;
        try {
          content.focus({ preventScroll: true });
        } catch {
          content.focus();
        }
      });
    }
    function measureTextPlacement(placement) {
      const { content } = getTextOverlayParts();
      if (!content || !placement) return;
      let raw = String(content.innerText || "").replace(/\r/g, "").replace(/\u00a0/g, " ");
      raw = raw.replace(/\n+$/, "");
      const lines = raw.length ? raw.split("\n") : [""];
      let measure;
      try {
        measure = document.createElement("canvas").getContext("2d");
      } catch {
        measure = null;
      }
      let maxWidth = 0;
      if (measure) {
        measure.font = `${placement.fontSize}px ${placement.fontFamily}`;
        for (const line of lines) {
          maxWidth = Math.max(maxWidth, measure.measureText(line).width);
        }
      }
      const lineHeight = Math.max(1, Math.round(placement.fontSize * 1.25));
      const boxW = Math.min(
        state2.boardW,
        Math.max(64, Math.ceil(maxWidth) + TEXT_PAD * 2)
      );
      const boxH = Math.min(
        state2.boardH,
        Math.max(lineHeight + TEXT_PAD * 2, lines.length * lineHeight + TEXT_PAD * 2)
      );
      placement.lines = lines;
      placement.lineHeight = lineHeight;
      placement.boxW = boxW;
      placement.boxH = boxH;
      placement.x = clamp(placement.x, 0, Math.max(0, state2.boardW - boxW));
      placement.y = clamp(placement.y, 0, Math.max(0, state2.boardH - boxH));
      updateTextOverlayGeometry(placement);
    }
    function updateTextOverlayGeometry(placement) {
      if (!placement) return;
      const { overlay, content, drag, rotate } = getTextOverlayParts();
      if (!overlay || !content || !drag || !rotate) return;
      const scale = getTextScale();
      overlay.style.left = `${placement.x * scale}px`;
      overlay.style.top = `${placement.y * scale}px`;
      overlay.style.width = `${placement.boxW * scale}px`;
      overlay.style.height = `${placement.boxH * scale}px`;
      overlay.style.transform = `rotate(${placement.rotation}deg)`;
      overlay.classList.remove("stage2");
      content.style.fontFamily = placement.fontFamily;
      content.style.fontSize = `${placement.fontSize * scale}px`;
      content.style.lineHeight = `${placement.lineHeight * scale}px`;
      content.style.padding = `${TEXT_PAD * scale}px`;
      content.style.color = placement.color;
      content.style.caretColor = placement.color;
      const editable = placement.stage === 1 ? "true" : "false";
      if (content.contentEditable !== editable) content.contentEditable = editable;
      drag.hidden = false;
      rotate.hidden = false;
    }
    function onTextInput(event) {
      event.stopPropagation();
      if (!state2.textPlacement || state2.textPlacement.stage !== 1) return;
      clearStatus();
      measureTextPlacement(state2.textPlacement);
    }
    function onTextPaste(event) {
      if (!state2.textPlacement || state2.textPlacement.stage !== 1) return;
      event.preventDefault();
      const text = event.clipboardData?.getData("text/plain") || "";
      if (!text) return;
      try {
        if (!document.execCommand("insertText", false, text)) {
          const selection = window.getSelection();
          if (selection && selection.rangeCount) {
            selection.deleteFromDocument();
            const range = selection.getRangeAt(0);
            range.insertNode(document.createTextNode(text));
            range.collapse(false);
            selection.removeAllRanges();
            selection.addRange(range);
          }
        }
      } catch {
      }
      measureTextPlacement(state2.textPlacement);
    }
    function beginTextDrag(event) {
      const placement = state2.textPlacement;
      if (!placement) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const { content } = getTextOverlayParts();
      content?.blur();
      placement.drag = {
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: placement.x,
        startY: placement.y,
        scale: getTextScale()
      };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
      }
    }
    function onTextDragMove(event) {
      const placement = state2.textPlacement;
      const drag = placement?.drag;
      if (!placement || !drag) return;
      event.preventDefault();
      event.stopPropagation();
      const scale = drag.scale || 1;
      const x = drag.startX + (event.clientX - drag.startClientX) / scale;
      const y = drag.startY + (event.clientY - drag.startClientY) / scale;
      placement.x = clamp(x, 0, Math.max(0, state2.boardW - placement.boxW));
      placement.y = clamp(y, 0, Math.max(0, state2.boardH - placement.boxH));
      updateTextOverlayGeometry(placement);
    }
    function endTextDrag(event) {
      const placement = state2.textPlacement;
      if (!placement?.drag) return;
      event.preventDefault();
      event.stopPropagation();
      placement.drag = null;
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
      }
    }
    function beginTextRotate(event) {
      const placement = state2.textPlacement;
      if (!placement) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const { overlay } = getTextOverlayParts();
      if (!overlay) return;
      const { content, drag } = getTextOverlayParts();
      const target = event.target;
      if (target === content || drag && target instanceof Node && drag.contains(target)) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = overlay.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      placement.rotate = {
        centerX,
        centerY,
        startAngle: Math.atan2(event.clientY - centerY, event.clientX - centerX),
        startRotation: placement.rotation
      };
      overlay.classList.add("rotating");
      try {
        overlay.setPointerCapture(event.pointerId);
      } catch {
      }
    }
    function onTextRotateMove(event) {
      const placement = state2.textPlacement;
      const rotate = placement?.rotate;
      if (!placement || !rotate) return;
      event.preventDefault();
      event.stopPropagation();
      const angle = Math.atan2(
        event.clientY - rotate.centerY,
        event.clientX - rotate.centerX
      );
      let delta = angle - rotate.startAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      placement.rotation = rotate.startRotation + delta * 180 / Math.PI;
      updateTextOverlayGeometry(placement);
    }
    function endTextRotate(event) {
      const placement = state2.textPlacement;
      if (!placement?.rotate) return;
      event.preventDefault();
      event.stopPropagation();
      placement.rotate = null;
      const { overlay } = getTextOverlayParts();
      overlay?.classList.remove("rotating");
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
      }
    }
    function confirmTextStage1() {
      const placement = state2.textPlacement;
      if (!placement || placement.stage !== 1) return;
      measureTextPlacement(placement);
      if (!placement.lines.join("").trim()) {
        app.ui.toast("\u8BF7\u8F93\u5165\u6587\u5B57");
        const { content: content2 } = getTextOverlayParts();
        content2?.focus();
        return;
      }
      clearStatus();
      placement.drag = null;
      placement.rotate = null;
      const { content } = getTextOverlayParts();
      content?.blur();
      confirmTextStage2();
    }
    function drawTextPlacement(ctx, placement) {
      if (!ctx || !placement) return;
      ctx.save();
      ctx.translate(placement.x + placement.boxW / 2, placement.y + placement.boxH / 2);
      ctx.rotate(placement.rotation * Math.PI / 180);
      ctx.font = `${placement.fontSize}px ${placement.fontFamily}`;
      ctx.fillStyle = placement.color;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let i = 0; i < placement.lines.length; i++) {
        ctx.fillText(
          placement.lines[i],
          -placement.boxW / 2 + TEXT_PAD,
          -placement.boxH / 2 + TEXT_PAD + i * placement.lineHeight + placement.lineHeight / 2
        );
      }
      ctx.restore();
    }
    function confirmTextStage2() {
      const placement = state2.textPlacement;
      if (!placement) return;
      const output = document.createElement("canvas");
      output.width = state2.boardW;
      output.height = state2.boardH;
      const outputCtx = output.getContext("2d");
      if (!outputCtx) {
        app.ui.toast("\u6587\u5B57\u5904\u7406\u5931\u8D25");
        return;
      }
      outputCtx.drawImage(state2.canvas, 0, 0);
      try {
        drawTextPlacement(outputCtx, placement);
      } catch (error) {
        console.warn("[FairyPost] text render failed", error);
        app.ui.toast("\u6587\u5B57\u5904\u7406\u5931\u8D25");
        return;
      }
      pushHistory();
      state2.ctx.clearRect(0, 0, state2.boardW, state2.boardH);
      state2.ctx.drawImage(output, 0, 0);
      finishTextPlacement();
      setDirty(true);
      scheduleSizeMeterUpdate();
    }
    function cancelTextPlacement() {
      if (!state2.textPlacement) return;
      const { overlay, content } = getTextOverlayParts();
      if (overlay) overlay.hidden = true;
      if (content) {
        content.textContent = "";
        content.contentEditable = "true";
      }
      state2.textPlacement = null;
      hideTextUI();
      clearStatus();
      positionPanel();
    }
    function finishTextPlacement() {
      if (!state2.textPlacement) return;
      const { overlay, content } = getTextOverlayParts();
      if (overlay) overlay.hidden = true;
      if (content) {
        content.textContent = "";
        content.contentEditable = "true";
      }
      state2.textPlacement = null;
      hideTextUI();
      clearStatus();
      positionPanel();
    }
    function showTextUI() {
      const bar = state2.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
      state2.panel?.classList.add("fairy-post-placing");
      if (bar) bar.hidden = false;
      if (state2.canvas) state2.canvas.style.pointerEvents = "none";
      if (state2.stage) state2.stage.hidden = true;
      updateTextBar();
      positionPanel();
    }
    function hideTextUI() {
      const bar = state2.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
      state2.panel?.classList.remove("fairy-post-placing");
      if (bar) bar.hidden = true;
      if (state2.canvas) state2.canvas.style.pointerEvents = "";
      positionPanel();
    }
    function updateTextBar() {
      const placement = state2.textPlacement;
      const bar = state2.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
      if (!bar || !placement) return;
      const step = bar.querySelector("#fairy-post-placement-step");
      const back = bar.querySelector('[data-place-action="back"]');
      const cancel = bar.querySelector('[data-place-action="cancel"]');
      const confirm = bar.querySelector('[data-place-action="confirm"]');
      if (step) step.textContent = "1/1 \u8F93\u5165\u3001\u79FB\u52A8\u4E0E\u65CB\u8F6C";
      if (back) back.hidden = true;
      if (cancel) cancel.title = "\u53D6\u6D88\u6587\u5B57";
      if (confirm) {
        confirm.textContent = "\u786E\u5B9A\u6587\u5B57";
        confirm.title = "\u5C06\u6587\u5B57\u6805\u683C\u5316";
      }
    }
    function getMenu(name) {
      return state2.panel?.querySelector(`.fairy-post-menu[data-menu-panel="${name}"]`) ?? null;
    }
    function getMenuButton(name) {
      return state2.panel?.querySelector(`button[data-menu="${name}"]`) ?? null;
    }
    function closeMenus() {
      state2.activeMenu = null;
      if (!state2.panel) return;
      state2.panel.querySelectorAll(".fairy-post-menu").forEach((menu) => {
        menu.hidden = true;
      });
      state2.panel.querySelectorAll("button[data-menu]").forEach((button) => {
        button.setAttribute("aria-expanded", "false");
      });
    }
    function openMenu(name) {
      if (!state2.panel || state2.panel.hidden) return;
      const button = getMenuButton(name);
      const menu = getMenu(name);
      if (!button || !menu) return;
      const wasOpen = !menu.hidden;
      closeMenus();
      if (wasOpen) return;
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      state2.activeMenu = name;
      updateMenuSelections();
      const toolbar = state2.panel.querySelector(`#${TOOLBAR_ID}`);
      if (toolbar) {
        menu.style.right = "auto";
        const maxLeft = Math.max(uiPx(6), toolbar.clientWidth - menu.offsetWidth - uiPx(6));
        menu.style.left = `${Math.max(uiPx(6), Math.min(button.offsetLeft, maxLeft))}px`;
      }
    }
    function toggleMenu(name) {
      const menu = getMenu(name);
      if (!menu) return;
      if (!menu.hidden) {
        closeMenus();
      } else {
        if (name === "size") updateSizeButton();
        if (name === "color") updateColorMenu();
        openMenu(name);
      }
    }
    function updateToolButton() {
      const button = getMenuButton("tool");
      if (button) {
        const tool = TOOL_DEFS.find((item) => item.id === state2.tool);
        button.textContent = tool?.name ?? "\u753B\u7B14";
      }
      if (state2.canvas) {
        if (state2.tool === "text") {
          state2.canvas.style.cursor = "text";
        } else if (state2.tool === "bucket") {
          state2.canvas.style.cursor = "cell";
        } else {
          state2.canvas.style.cursor = "crosshair";
        }
      }
    }
    function updateSizeButtonLabel() {
      const button = getMenuButton("size");
      const isText = state2.tool === "text";
      const isBucket = state2.tool === "bucket";
      if (button) {
        button.hidden = isBucket;
        button.textContent = isText ? `${state2.textSize}px` : `${state2.size}px`;
        button.title = isText ? "\u6587\u5B57\u5927\u5C0F" : "\u7EBF\u6761\u7C97\u7EC6";
      }
    }
    function updateSizeButton() {
      const menu = getMenu("size");
      const isText = state2.tool === "text";
      updateSizeButtonLabel();
      if (!menu) return;
      const advanced = getSizeControlMode() === "advanced";
      menu.classList.toggle("is-advanced-size", advanced);
      if (advanced) {
        const spec = getSizeSpec(isText ? "text" : "brush");
        menu.innerHTML = advancedSizeMenuMarkup(
          spec,
          isText ? state2.textSize : state2.size
        );
        bindAdvancedSizeMenu(menu, spec, {
          getValue: () => spec.kind === "text" ? state2.textSize : state2.size,
          setValue: (value) => {
            if (spec.kind === "text") state2.textSize = value;
            else state2.size = value;
            updateSizeButtonLabel();
          }
        });
      } else {
        menu.innerHTML = isText ? TEXT_SIZES.map((size) => `<button type="button" data-text-size="${size}">${size}px</button>`).join("") : BRUSH_SIZES.map((size) => `<button type="button" data-size="${size}"><span class="fairy-post-size-line" style="height:${uiRem(size)}"></span>${size}px</button>`).join("");
      }
      menu.hidden = true;
      updateMenuSelections();
    }
    function updateColorButton() {
      const button = getMenuButton("color");
      const swatch = button?.querySelector(".fairy-post-swatch");
      if (swatch) swatch.style.background = state2.color;
      if (button) {
        button.title = "\u8C03\u8272\u677F";
        button.setAttribute("aria-label", "\u8C03\u8272\u677F");
      }
    }
    function updateColorMenu() {
      if (!state2.panel) return;
      const menu = getMenu("color");
      if (!menu) return;
      const advanced = getPaletteMode() === "advanced";
      menu.classList.toggle("is-advanced-palette", advanced);
      if (advanced) {
        menu.innerHTML = advancedPaletteMenuMarkup(state2.color);
        bindAdvancedPaletteMenu(menu, {
          getColor: () => state2.color,
          setColor: (color) => {
            state2.color = color;
            updateColorButton();
          }
        });
        return;
      }
      menu.innerHTML = BRUSH_COLORS.map((color) => `<button type="button" class="fairy-post-color-option" data-color="${color.value}" style="--swatch:${color.value}" title="${color.name}" aria-label="${color.name}"></button>`).join("");
    }
    function updateMenuSelections() {
      if (!state2.panel) return;
      state2.panel.querySelectorAll("[data-size]").forEach((button) => {
        button.classList.toggle("is-active", Number(button.dataset.size) === state2.size);
      });
      state2.panel.querySelectorAll("[data-text-size]").forEach((button) => {
        button.classList.toggle("is-active", Number(button.dataset.textSize) === state2.textSize);
      });
      state2.panel.querySelectorAll("[data-color]").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.color === state2.color);
      });
      state2.panel.querySelectorAll("[data-tool]").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.tool === state2.tool);
      });
    }
    function updateSizeMeter() {
      if (!state2.panel || state2.panel.hidden || !state2.canvas) return;
      const meter = state2.panel.querySelector(`#${SIZE_METER_ID}`);
      const fill = state2.panel.querySelector(`#${SIZE_FILL_ID}`);
      const text = state2.panel.querySelector(`#${SIZE_TEXT_ID}`);
      if (!meter || !fill || !text) return;
      let base64Length = 0;
      try {
        const dataUrl = state2.canvas.toDataURL("image/png");
        const comma = dataUrl.indexOf(",");
        base64Length = comma >= 0 ? dataUrl.length - comma - 1 : 0;
      } catch (error) {
        console.warn("[FairyPost] size meter encode failed", error);
        fill.style.width = "100%";
        fill.style.background = "#e53935";
        text.textContent = `--/${formatKb(MAX_B64_CHARS)}`;
        return;
      }
      const ratio = MAX_B64_CHARS > 0 ? base64Length / MAX_B64_CHARS : 0;
      const width = Math.max(0, Math.min(1, ratio)) * 100;
      let color = "#43a047";
      if (ratio >= 2 / 3) {
        color = "#e53935";
      } else if (ratio >= 1 / 3) {
        color = "#fdd835";
      }
      fill.style.width = `${width.toFixed(1)}%`;
      fill.style.background = color;
      text.textContent = `${formatKb(base64Length)}/${formatKb(MAX_B64_CHARS)}`;
      meter.setAttribute("aria-valuenow", String(base64Length));
      meter.setAttribute("aria-valuetext", text.textContent);
    }
    function scheduleSizeMeterUpdate() {
      if (state2.sizeMeterTimer) clearTimeout(state2.sizeMeterTimer);
      state2.sizeMeterTimer = setTimeout(() => {
        state2.sizeMeterTimer = null;
        updateSizeMeter();
      }, 80);
    }
    function showStatus(text) {
      const status = state2.panel?.querySelector(`#${STATUS_ID}`);
      const span = status?.querySelector("span");
      if (!status || !span) return false;
      span.textContent = String(text);
      status.hidden = false;
      positionPanel();
      return true;
    }
    function clearStatus() {
      if (!state2.panel) return;
      const status = state2.panel.querySelector(`#${STATUS_ID}`);
      const span = status?.querySelector("span");
      if (!status || status.hidden) return;
      status.hidden = true;
      if (span) span.textContent = "";
      positionPanel();
    }
    async function exportDoodleBoard() {
      if (!state2.canvas) {
        app.ui.toast("\u5BFC\u51FA\u5931\u8D25");
        return;
      }
      try {
        const result = await saveCanvasImage(state2.canvas, {
          suggestedName: "FairyPost-doodle"
        });
        if (!result?.cancelled) app.ui.toast("\u5DF2\u5BFC\u51FA\u5F53\u524D\u753B\u677F");
      } catch (error) {
        console.warn("[FairyPost] doodle export failed", error);
        app.ui.toast("\u5BFC\u51FA\u5931\u8D25");
      }
    }
    function openImagePicker() {
      if (state2.placement || state2.textPlacement || state2.imageLoading || app.busy.isSending() || !state2.imageInput) return;
      closeMenus();
      clearStatus();
      state2.imageInput.value = "";
      state2.imageInput.click();
    }
    async function copyBoardToClipboard() {
      if (!state2.canvas) return;
      try {
        await copyCanvasToClipboard(state2.canvas);
      } catch (error) {
        console.warn("[FairyPost] clipboard copy failed", error);
        if (error?.name === "NotAllowedError") {
          app.ui.toast("\u65E0\u6CD5\u5199\u5165\u526A\u8D34\u677F\uFF0C\u8BF7\u5141\u8BB8\u6743\u9650");
        } else {
          app.ui.toast(error?.message || "\u590D\u5236\u5931\u8D25");
        }
      }
    }
    async function importClipboardImage() {
      if (state2.placement || state2.textPlacement || state2.imageLoading || app.busy.isSending()) return;
      if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
        app.ui.toast("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u8BFB\u53D6\u526A\u8D34\u677F\u56FE\u7247");
        return;
      }
      closeMenus();
      clearStatus();
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const type = item.types.find((value) => value.startsWith("image/"));
          if (!type) continue;
          const blob = await item.getType(type);
          const file = new File([blob], "clipboard-image", { type: blob.type || type });
          await startImagePlacement(file);
          return;
        }
        app.ui.toast("\u526A\u8D34\u677F\u4E2D\u6CA1\u6709\u56FE\u7247");
      } catch (error) {
        console.warn("[FairyPost] clipboard read failed", error);
        if (error?.name === "NotAllowedError") {
          app.ui.toast("\u65E0\u6CD5\u8BFB\u53D6\u526A\u8D34\u677F\uFF0C\u8BF7\u5141\u8BB8\u6743\u9650");
        } else {
          app.ui.toast("\u526A\u8D34\u677F\u8BFB\u53D6\u5931\u8D25");
        }
      }
    }
    async function importImageFromUrl() {
      if (state2.placement || state2.textPlacement || state2.imageLoading || app.busy.isSending()) return;
      const input = state2.panel?.querySelector(`#${IMAGE_URL_ID}`);
      const raw = String(input?.value || "").trim();
      if (!raw) {
        app.ui.toast("\u8BF7\u586B\u5199\u56FE\u7247\u94FE\u63A5");
        input?.focus();
        return;
      }
      let url;
      try {
        url = new URL(raw);
      } catch {
        app.ui.toast("\u56FE\u7247\u94FE\u63A5\u683C\u5F0F\u4E0D\u6B63\u786E");
        input?.focus();
        return;
      }
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        app.ui.toast("\u53EA\u652F\u6301 HTTP/HTTPS \u56FE\u7247\u94FE\u63A5");
        input?.focus();
        return;
      }
      closeMenus();
      clearStatus();
      state2.imageLoading = true;
      if (state2.canvas) state2.canvas.style.pointerEvents = "none";
      try {
        const response = await fetch(url.href, {
          mode: "cors",
          credentials: "omit",
          referrerPolicy: "no-referrer"
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const contentLength = Number(response.headers.get("content-length"));
        if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_FILE_BYTES) {
          app.ui.toast("\u56FE\u7247\u6587\u4EF6\u592A\u5927");
          return;
        }
        const blob = await response.blob();
        if (!blob.size) {
          app.ui.toast("\u56FE\u7247\u5185\u5BB9\u4E3A\u7A7A");
          return;
        }
        if (blob.size > MAX_IMAGE_FILE_BYTES) {
          app.ui.toast("\u56FE\u7247\u6587\u4EF6\u592A\u5927");
          return;
        }
        const declaredType = String(blob.type || "").toLowerCase();
        const mime = declaredType.startsWith("image/") ? declaredType : guessImageMime(url.pathname);
        if (mime === "image/svg+xml" || url.pathname.toLowerCase().endsWith(".svg")) {
          app.ui.toast("\u6682\u4E0D\u652F\u6301 SVG \u56FE\u7247");
          return;
        }
        if (!mime.startsWith("image/")) {
          app.ui.toast("\u94FE\u63A5\u4E0D\u662F\u56FE\u7247");
          return;
        }
        let name = "external-image";
        try {
          name = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || name) || name;
        } catch {
        }
        state2.imageLoading = false;
        if (state2.canvas) state2.canvas.style.pointerEvents = "";
        await startImagePlacement(new File([blob], name, { type: mime }));
      } catch (error) {
        console.warn("[FairyPost] external image failed", error);
        app.ui.toast("\u5916\u90E8\u56FE\u7247\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u786E\u8BA4\u94FE\u63A5\u53EF\u8DE8\u57DF\u8BBF\u95EE");
      } finally {
        state2.imageLoading = false;
        if (state2.canvas) state2.canvas.style.pointerEvents = "";
      }
    }
    function fitContainRect(width, height, maxWidth, maxHeight) {
      const scale = Math.min(maxWidth / width, maxHeight / height);
      const w = width * scale;
      const h = height * scale;
      return {
        x: (state2.boardW - w) / 2,
        y: (state2.boardH - h) / 2,
        w,
        h,
        scale
      };
    }
    async function startImagePlacement(file) {
      if (!file || !state2.panel || state2.panel.hidden || state2.textPlacement) return;
      if (state2.placement) cancelImagePlacement();
      clearStatus();
      if (file.size > MAX_IMAGE_FILE_BYTES) {
        app.ui.toast("\u56FE\u7247\u6587\u4EF6\u592A\u5927");
        return;
      }
      const name = String(file.name || "").toLowerCase();
      if (String(file.type || "").toLowerCase().startsWith("image/svg") || name.endsWith(".svg")) {
        app.ui.toast("\u6682\u4E0D\u652F\u6301 SVG \u56FE\u7247");
        return;
      }
      const loadId = ++state2.imageLoadId;
      state2.imageLoading = true;
      state2.canvas.style.pointerEvents = "none";
      closeMenus();
      let source = null;
      let cleanup3 = null;
      try {
        const decoded = await decodeImageSource(file);
        source = decoded.source;
        cleanup3 = decoded.cleanup;
      } catch (error) {
        state2.imageLoading = false;
        state2.canvas.style.pointerEvents = "";
        cleanup3?.();
        console.warn("[FairyPost] image decode failed", error);
        app.ui.toast("\u56FE\u7247\u89E3\u7801\u5931\u8D25");
        return;
      }
      if (!source || loadId !== state2.imageLoadId || !state2.panel || state2.panel.hidden) {
        state2.imageLoading = false;
        state2.canvas.style.pointerEvents = "";
        cleanup3?.();
        return;
      }
      const sourceWidth = Number(source.width || source.naturalWidth || 0);
      const sourceHeight = Number(source.height || source.naturalHeight || 0);
      if (!sourceWidth || !sourceHeight) {
        state2.imageLoading = false;
        state2.canvas.style.pointerEvents = "";
        cleanup3?.();
        app.ui.toast("\u56FE\u7247\u5C3A\u5BF8\u65E0\u6548");
        return;
      }
      if (sourceWidth * sourceHeight > MAX_IMAGE_PIXELS) {
        state2.imageLoading = false;
        state2.canvas.style.pointerEvents = "";
        cleanup3?.();
        app.ui.toast("\u56FE\u7247\u50CF\u7D20\u5C3A\u5BF8\u592A\u5927");
        return;
      }
      const imageRect = fitContainRect(
        sourceWidth,
        sourceHeight,
        state2.boardW - STAGE_PAD * 2,
        state2.boardH - STAGE_PAD * 2
      );
      state2.imageLoading = false;
      state2.placement = {
        source,
        cleanup: cleanup3,
        sourceW: sourceWidth,
        sourceH: sourceHeight,
        stage: 1,
        imageRect,
        crop: { x: imageRect.x, y: imageRect.y, w: imageRect.w, h: imageRect.h },
        croppedCanvas: null,
        croppedW: 0,
        croppedH: 0,
        x: 0,
        y: 0,
        scale: 1,
        minScale: 1,
        maxScale: 1,
        drag: null,
        stageChangedAt: Date.now()
      };
      closeMenus();
      showPlacementUI();
      updatePlacementBar();
      renderStage();
    }
    function disposePlacementSource(placement) {
      if (!placement) return;
      try {
        placement.cleanup?.();
      } catch {
      }
      placement.cleanup = null;
      placement.source = null;
      placement.croppedCanvas = null;
    }
    function showPlacementUI() {
      const bar = state2.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
      state2.panel?.classList.add("fairy-post-placing");
      if (bar) bar.hidden = false;
      if (state2.stage) state2.stage.hidden = false;
      if (state2.canvas) state2.canvas.style.pointerEvents = "none";
      positionPanel();
    }
    function hidePlacementUI() {
      const bar = state2.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
      state2.panel?.classList.remove("fairy-post-placing");
      if (bar) bar.hidden = true;
      if (state2.stage) {
        state2.stage.hidden = true;
        state2.stageCtx?.clearRect(0, 0, state2.boardW, state2.boardH);
      }
      if (state2.canvas) state2.canvas.style.pointerEvents = "";
      positionPanel();
    }
    function updatePlacementBar() {
      const placement = state2.placement;
      const bar = state2.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
      if (!bar || !placement) return;
      const step = bar.querySelector("#fairy-post-placement-step");
      const back = bar.querySelector('[data-place-action="back"]');
      const cancel = bar.querySelector('[data-place-action="cancel"]');
      const confirm = bar.querySelector('[data-place-action="confirm"]');
      if (step) step.textContent = placement.stage === 1 ? "1/2 \u88C1\u526A" : "2/2 \u4F4D\u7F6E\u4E0E\u7F29\u653E";
      if (back) back.hidden = placement.stage !== 2;
      if (cancel) cancel.title = "\u53D6\u6D88\u56FE\u7247\u653E\u7F6E";
      if (confirm) confirm.textContent = placement.stage === 1 ? "\u4E0B\u4E00\u6B65" : "\u786E\u5B9A\u653E\u7F6E";
    }
    function handlePlacementAction(action) {
      if (state2.textPlacement) {
        if (action === "cancel") {
          cancelTextPlacement();
        } else if (action === "confirm") {
          confirmTextStage1();
        }
        return;
      }
      if (!state2.placement) return;
      if (action === "cancel") {
        cancelImagePlacement();
      } else if (action === "back") {
        backToCrop();
      } else if (action === "confirm") {
        if (state2.placement.stage === 1) {
          confirmCrop();
        } else if (Date.now() - state2.placement.stageChangedAt > 350) {
          commitImagePlacement();
        }
      }
    }
    function cancelImagePlacement() {
      if (!state2.placement) return;
      disposePlacementSource(state2.placement);
      state2.placement = null;
      hidePlacementUI();
      clearStatus();
      setDirty(state2.dirty);
    }
    function finishImagePlacement() {
      if (!state2.placement) return;
      disposePlacementSource(state2.placement);
      state2.placement = null;
      hidePlacementUI();
      clearStatus();
      setDirty(true);
      scheduleSizeMeterUpdate();
    }
    function confirmCrop() {
      const placement = state2.placement;
      if (!placement || placement.stage !== 1) return;
      const imageRect = placement.imageRect;
      const crop = placement.crop;
      const sx = clamp((crop.x - imageRect.x) / imageRect.w * placement.sourceW, 0, placement.sourceW - 1);
      const sy = clamp((crop.y - imageRect.y) / imageRect.h * placement.sourceH, 0, placement.sourceH - 1);
      const sw = clamp(crop.w / imageRect.w * placement.sourceW, 1, placement.sourceW - sx);
      const sh = clamp(crop.h / imageRect.h * placement.sourceH, 1, placement.sourceH - sy);
      let cw = Math.max(1, Math.round(sw));
      let ch = Math.max(1, Math.round(sh));
      const cropScale = Math.min(1, MAX_CROP_DIMENSION / Math.max(cw, ch));
      cw = Math.max(1, Math.round(cw * cropScale));
      ch = Math.max(1, Math.round(ch * cropScale));
      const cropped = document.createElement("canvas");
      cropped.width = cw;
      cropped.height = ch;
      const croppedCtx = cropped.getContext("2d");
      if (!croppedCtx) {
        app.ui.toast("\u88C1\u526A\u5931\u8D25");
        return;
      }
      croppedCtx.imageSmoothingEnabled = true;
      croppedCtx.imageSmoothingQuality = "high";
      croppedCtx.drawImage(placement.source, sx, sy, sw, sh, 0, 0, cw, ch);
      placement.croppedCanvas = cropped;
      placement.croppedW = cw;
      placement.croppedH = ch;
      placement.stage = 2;
      placement.stageChangedAt = Date.now();
      initialisePlacementStage();
      updatePlacementBar();
      renderStage();
    }
    function backToCrop() {
      const placement = state2.placement;
      if (!placement || placement.stage !== 2) return;
      placement.stage = 1;
      placement.croppedCanvas = null;
      placement.croppedW = 0;
      placement.croppedH = 0;
      placement.drag = null;
      placement.stageChangedAt = Date.now();
      updatePlacementBar();
      renderStage();
    }
    function initialisePlacementStage() {
      const placement = state2.placement;
      if (!placement || !placement.croppedCanvas) return;
      const maxScale = Math.min(
        state2.boardW / placement.croppedW,
        state2.boardH / placement.croppedH
      );
      placement.maxScale = Math.max(0.01, maxScale);
      placement.minScale = Math.max(0.01, placement.maxScale * 0.2);
      placement.scale = Math.min(1, placement.maxScale);
      placement.x = (state2.boardW - placement.croppedW * placement.scale) / 2;
      placement.y = (state2.boardH - placement.croppedH * placement.scale) / 2;
      placement.drag = null;
    }
    function getPlacementRect() {
      const placement = state2.placement;
      if (!placement) return { x: 0, y: 0, w: 0, h: 0 };
      return {
        x: placement.x,
        y: placement.y,
        w: placement.croppedW * placement.scale,
        h: placement.croppedH * placement.scale
      };
    }
    function renderStage() {
      const placement = state2.placement;
      const stage = state2.stage;
      const ctx = state2.stageCtx;
      if (!placement || !stage || !ctx) return;
      ctx.clearRect(0, 0, state2.boardW, state2.boardH);
      ctx.drawImage(state2.canvas, 0, 0, state2.boardW, state2.boardH);
      if (placement.stage === 1) {
        const imageRect = placement.imageRect;
        ctx.drawImage(
          placement.source,
          imageRect.x,
          imageRect.y,
          imageRect.w,
          imageRect.h
        );
        const crop = placement.crop;
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.fillRect(0, 0, state2.boardW, crop.y);
        ctx.fillRect(0, crop.y + crop.h, state2.boardW, state2.boardH - crop.y - crop.h);
        ctx.fillRect(0, crop.y, crop.x, crop.h);
        ctx.fillRect(crop.x + crop.w, crop.y, state2.boardW - crop.x - crop.w, crop.h);
        drawPlacementHandles(ctx, crop);
      } else {
        const rect = getPlacementRect();
        ctx.drawImage(
          placement.croppedCanvas,
          rect.x,
          rect.y,
          rect.w,
          rect.h
        );
        drawPlacementHandles(ctx, rect);
      }
    }
    function drawPlacementHandles(ctx, rect) {
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.setLineDash([]);
      const corners = [
        [rect.x, rect.y],
        [rect.x + rect.w, rect.y],
        [rect.x, rect.y + rect.h],
        [rect.x + rect.w, rect.y + rect.h]
      ];
      for (const [x, y] of corners) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 1.5;
        ctx.fillRect(x - 5, y - 5, 10, 10);
        ctx.strokeRect(x - 5.5, y - 5.5, 11, 11);
      }
      ctx.restore();
    }
    function getStagePoint(event) {
      const stage = state2.stage;
      if (!stage) return { x: 0, y: 0 };
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: clamp((event.clientX - rect.left) * state2.boardW / rect.width, 0, state2.boardW),
        y: clamp((event.clientY - rect.top) * state2.boardH / rect.height, 0, state2.boardH)
      };
    }
    function hitPlacementCorner(rect, point) {
      const corners = {
        tl: { x: rect.x, y: rect.y },
        tr: { x: rect.x + rect.w, y: rect.y },
        bl: { x: rect.x, y: rect.y + rect.h },
        br: { x: rect.x + rect.w, y: rect.y + rect.h }
      };
      for (const [name, corner] of Object.entries(corners)) {
        if (Math.abs(point.x - corner.x) <= HANDLE_RADIUS && Math.abs(point.y - corner.y) <= HANDLE_RADIUS) {
          return name;
        }
      }
      return null;
    }
    function onStagePointerDown(event) {
      const placement = state2.placement;
      if (!placement) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const point = getStagePoint(event);
      if (placement.stage === 1) {
        const corner = hitPlacementCorner(placement.crop, point);
        if (!corner) return;
        placement.drag = {
          type: "crop",
          corner,
          startCrop: { ...placement.crop }
        };
      } else {
        const rect = getPlacementRect();
        const corner = hitPlacementCorner(rect, point);
        const inside = point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
        if (corner) {
          placement.drag = {
            type: "scale",
            corner,
            startRect: rect,
            startScale: placement.scale
          };
        } else if (inside) {
          placement.drag = {
            type: "pan",
            startX: placement.x,
            startY: placement.y,
            startPoint: point
          };
        } else {
          return;
        }
      }
      clearStatus();
      event.preventDefault();
      event.stopPropagation();
      try {
        state2.stage.setPointerCapture(event.pointerId);
      } catch {
      }
    }
    function onStagePointerMove(event) {
      const placement = state2.placement;
      if (!placement || !placement.drag) return;
      event.preventDefault();
      event.stopPropagation();
      const point = getStagePoint(event);
      const drag = placement.drag;
      if (drag.type === "crop") {
        const imageRect = placement.imageRect;
        const start = drag.startCrop;
        const minW = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.w));
        const minH = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.h));
        let left = start.x;
        let top = start.y;
        let right = start.x + start.w;
        let bottom = start.y + start.h;
        if (drag.corner.includes("l")) {
          left = clamp(point.x, imageRect.x, right - minW);
        }
        if (drag.corner.includes("r")) {
          right = clamp(point.x, left + minW, imageRect.x + imageRect.w);
        }
        if (drag.corner.includes("t")) {
          top = clamp(point.y, imageRect.y, bottom - minH);
        }
        if (drag.corner.includes("b")) {
          bottom = clamp(point.y, top + minH, imageRect.y + imageRect.h);
        }
        placement.crop = {
          x: left,
          y: top,
          w: right - left,
          h: bottom - top
        };
      } else if (drag.type === "pan") {
        const rect = getPlacementRect();
        const maxX = Math.max(0, state2.boardW - rect.w);
        const maxY = Math.max(0, state2.boardH - rect.h);
        placement.x = clamp(
          drag.startX + (point.x - drag.startPoint.x),
          0,
          maxX
        );
        placement.y = clamp(
          drag.startY + (point.y - drag.startPoint.y),
          0,
          maxY
        );
      } else if (drag.type === "scale") {
        const rect = drag.startRect;
        const anchor = {
          tl: { x: rect.x + rect.w, y: rect.y + rect.h },
          tr: { x: rect.x, y: rect.y + rect.h },
          bl: { x: rect.x + rect.w, y: rect.y },
          br: { x: rect.x, y: rect.y }
        }[drag.corner];
        if (anchor) {
          const scaleX = Math.abs(point.x - anchor.x) / placement.croppedW;
          const scaleY = Math.abs(point.y - anchor.y) / placement.croppedH;
          const scale = clamp(
            Math.max(scaleX, scaleY),
            placement.minScale,
            placement.maxScale
          );
          const w = placement.croppedW * scale;
          const h = placement.croppedH * scale;
          let x = anchor.x;
          let y = anchor.y;
          if (drag.corner.includes("l")) x = anchor.x - w;
          if (drag.corner.includes("t")) y = anchor.y - h;
          placement.scale = scale;
          placement.x = clamp(x, 0, Math.max(0, state2.boardW - w));
          placement.y = clamp(y, 0, Math.max(0, state2.boardH - h));
        }
      }
      renderStage();
    }
    function onStagePointerUp(event) {
      const placement = state2.placement;
      if (!placement || !placement.drag) return;
      placement.drag = null;
      try {
        state2.stage.releasePointerCapture(event.pointerId);
      } catch {
      }
    }
    function commitImagePlacement() {
      const placement = state2.placement;
      if (!placement || placement.stage !== 2 || !placement.croppedCanvas) return;
      const rect = getPlacementRect();
      const output = document.createElement("canvas");
      output.width = state2.boardW;
      output.height = state2.boardH;
      const outputCtx = output.getContext("2d");
      if (!outputCtx) {
        app.ui.toast("\u56FE\u7247\u5904\u7406\u5931\u8D25");
        return;
      }
      outputCtx.drawImage(state2.canvas, 0, 0, state2.boardW, state2.boardH);
      outputCtx.drawImage(
        placement.croppedCanvas,
        rect.x,
        rect.y,
        rect.w,
        rect.h
      );
      let dataUrl;
      try {
        dataUrl = output.toDataURL("image/png");
      } catch (error) {
        console.warn("[FairyPost] image encode failed", error);
        app.ui.toast("\u56FE\u7247\u7F16\u7801\u5931\u8D25");
        return;
      }
      const base64 = dataUrl.split(",")[1] || "";
      if (!base64) {
        app.ui.toast("\u56FE\u7247\u7F16\u7801\u5931\u8D25");
        return;
      }
      if (base64.length > MAX_B64_CHARS) {
        app.ui.toast("\u56FE\u7247\u592A\u5927\uFF0C\u8BF7\u7F29\u5C0F\u6216\u91CD\u65B0\u88C1\u526A");
        return;
      }
      pushHistory();
      state2.ctx.clearRect(0, 0, state2.boardW, state2.boardH);
      state2.ctx.drawImage(output, 0, 0);
      finishImagePlacement();
    }
    function clearCanvasWithHistory() {
      if (!state2.ctx) return;
      if (getClearHistoryOnClear()) {
        resetCanvas();
        return;
      }
      pushHistory();
      resetCanvas(true);
    }
    function resetCanvas(preserveHistory = false) {
      if (state2.textPlacement) cancelTextPlacement();
      const ctx = state2.ctx;
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, state2.boardW, state2.boardH);
      ctx.strokeStyle = state2.color;
      ctx.fillStyle = state2.color;
      ctx.lineWidth = state2.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      clearStatus();
      if (!preserveHistory) state2.history.length = 0;
      updateUndoButton();
      setDirty(false);
      scheduleSizeMeterUpdate();
    }
    function updateUndoButton() {
      const limit = getHistoryStepLimit();
      trimHistory(state2.history, limit);
      if (!state2.undoBtn) return;
      const count = state2.history.length;
      state2.undoBtn.textContent = formatUndoButtonText(count, limit);
      state2.undoBtn.disabled = count === 0;
    }
    function pushHistory() {
      if (!state2.ctx || state2.imageLoading) return;
      try {
        const imageData = state2.ctx.getImageData(0, 0, state2.boardW, state2.boardH);
        state2.history.push({
          width: state2.boardW,
          height: state2.boardH,
          imageData,
          dirty: state2.dirty
        });
        updateUndoButton();
      } catch (error) {
        console.warn("[FairyPost] history snapshot failed", error);
      }
    }
    function undoCanvas() {
      if (!state2.ctx || state2.textPlacement || state2.placement || state2.imageLoading) return;
      updateUndoButton();
      const snapshot = state2.history.pop();
      if (!snapshot) {
        updateUndoButton();
        return;
      }
      if (snapshot.width !== state2.boardW || snapshot.height !== state2.boardH) {
        applyBoardSize(snapshot.width, snapshot.height);
      }
      try {
        state2.ctx.putImageData(snapshot.imageData, 0, 0);
      } catch (error) {
        console.warn("[FairyPost] undo failed", error);
      }
      setDirty(snapshot.dirty);
      clearStatus();
      scheduleSizeMeterUpdate();
      updateUndoButton();
    }
    function setDirty(value) {
      state2.dirty = Boolean(value);
      if (state2.sendBtn) {
        state2.sendBtn.disabled = !state2.dirty || app.busy.isSending();
        state2.sendBtn.style.opacity = state2.sendBtn.disabled ? "0.55" : "1";
      }
    }
    function getPoint(event) {
      const canvas = state2.canvas;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: clamp((event.clientX - rect.left) * state2.boardW / rect.width, 0, state2.boardW),
        y: clamp((event.clientY - rect.top) * state2.boardH / rect.height, 0, state2.boardH)
      };
    }
    function drawBrushDot(point) {
      const ctx = state2.ctx;
      if (!ctx) return;
      ctx.beginPath();
      ctx.arc(point.x, point.y, state2.size / 2, 0, Math.PI * 2);
      ctx.fillStyle = state2.color;
      ctx.fill();
    }
    function drawBrushSegment(point) {
      const ctx = state2.ctx;
      if (!ctx) return;
      ctx.beginPath();
      ctx.moveTo(state2.lastX, state2.lastY);
      ctx.lineTo(point.x, point.y);
      ctx.strokeStyle = state2.color;
      ctx.lineWidth = state2.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      state2.lastX = point.x;
      state2.lastY = point.y;
    }
    function drawShape(start, end) {
      const ctx = state2.ctx;
      if (!ctx) return;
      const left = Math.min(start.x, end.x);
      const top = Math.min(start.y, end.y);
      const width = Math.abs(end.x - start.x);
      const height = Math.abs(end.y - start.y);
      ctx.save();
      ctx.strokeStyle = state2.color;
      ctx.fillStyle = state2.color;
      ctx.lineWidth = state2.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (state2.tool === "line") {
        if (width > 0.01 || height > 0.01) {
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();
        }
      } else if (state2.tool === "rect") {
        if (width > 0.01 || height > 0.01) {
          ctx.strokeRect(left, top, width, height);
        }
      } else if (state2.tool === "ellipse") {
        if (width > 0.01 && height > 0.01) {
          const centerX = left + width / 2;
          const centerY = top + height / 2;
          ctx.beginPath();
          ctx.ellipse(centerX, centerY, width / 2, height / 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    function onPointerDown(event) {
      if (!state2.ctx || state2.imageLoading || state2.placement || state2.textPlacement || state2.resizing) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      clearStatus();
      event.preventDefault();
      event.stopPropagation();
      const point = getPoint(event);
      if (state2.tool === "text") {
        startTextPlacement(point);
        return;
      }
      if (state2.tool === "bucket") {
        pushHistory();
        if (floodFill(point.x, point.y, state2.color)) {
          setDirty(true);
          scheduleSizeMeterUpdate();
        }
        return;
      }
      state2.drawing = true;
      state2.startX = point.x;
      state2.startY = point.y;
      state2.lastX = point.x;
      state2.lastY = point.y;
      state2.dirtyAtStart = state2.dirty;
      pushHistory();
      try {
        state2.canvas.setPointerCapture(event.pointerId);
      } catch {
      }
      if (state2.tool === "brush") {
        drawBrushDot(point);
        setDirty(true);
      } else {
        try {
          state2.snapshot = state2.ctx.getImageData(0, 0, state2.boardW, state2.boardH);
        } catch {
          state2.snapshot = null;
          state2.drawing = false;
        }
      }
    }
    function onPointerMove(event) {
      if (!state2.drawing || !state2.ctx) return;
      event.preventDefault();
      event.stopPropagation();
      const events = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : null;
      const points = events && events.length ? events : [event];
      if (state2.tool === "brush") {
        for (const item of points) {
          drawBrushSegment(getPoint(item));
        }
        setDirty(true);
        return;
      }
      if (!state2.snapshot) return;
      const point = getPoint(points[points.length - 1]);
      state2.ctx.putImageData(state2.snapshot, 0, 0);
      drawShape({ x: state2.startX, y: state2.startY }, point);
      if (Math.abs(point.x - state2.startX) > 0.5 || Math.abs(point.y - state2.startY) > 0.5) {
        setDirty(true);
      }
    }
    function onPointerUp(event) {
      if (!state2.drawing) return;
      const cancelled = event.type === "pointercancel";
      if (state2.tool !== "brush") {
        if (state2.ctx && state2.snapshot) {
          state2.ctx.putImageData(state2.snapshot, 0, 0);
          if (!cancelled) {
            const point = getPoint(event);
            drawShape({ x: state2.startX, y: state2.startY }, point);
            const moved = Math.abs(point.x - state2.startX) > 0.5 || Math.abs(point.y - state2.startY) > 0.5;
            setDirty(moved ? true : state2.dirtyAtStart);
          } else {
            setDirty(state2.dirtyAtStart);
          }
        }
        state2.snapshot = null;
      }
      state2.drawing = false;
      try {
        state2.canvas.releasePointerCapture(event.pointerId);
      } catch {
      }
      scheduleSizeMeterUpdate();
    }
    function hexToRgb2(hex) {
      const match = /^#([0-9a-f]{6})$/i.exec(String(hex));
      if (!match) return { r: 0, g: 0, b: 0 };
      const value = Number.parseInt(match[1], 16);
      return {
        r: value >> 16 & 255,
        g: value >> 8 & 255,
        b: value & 255
      };
    }
    function floodFill(startX, startY, hex) {
      const ctx = state2.ctx;
      if (!ctx) return false;
      const x0 = Math.floor(startX);
      const y0 = Math.floor(startY);
      if (x0 < 0 || x0 >= state2.boardW || y0 < 0 || y0 >= state2.boardH) return false;
      let imageData;
      try {
        imageData = ctx.getImageData(0, 0, state2.boardW, state2.boardH);
      } catch {
        return false;
      }
      const data = imageData.data;
      const fill = hexToRgb2(hex);
      const startIndex = (y0 * state2.boardW + x0) * 4;
      const target = [
        data[startIndex],
        data[startIndex + 1],
        data[startIndex + 2],
        data[startIndex + 3]
      ];
      if (Math.abs(target[0] - fill.r) <= 2 && Math.abs(target[1] - fill.g) <= 2 && Math.abs(target[2] - fill.b) <= 2 && target[3] === 255) {
        return false;
      }
      const tolerance = 32;
      const total = state2.boardW * state2.boardH;
      const visited = new Uint8Array(total);
      const stack = [y0 * state2.boardW + x0];
      const matches = (pixelIndex) => {
        const index = pixelIndex * 4;
        return Math.abs(data[index] - target[0]) <= tolerance && Math.abs(data[index + 1] - target[1]) <= tolerance && Math.abs(data[index + 2] - target[2]) <= tolerance && Math.abs(data[index + 3] - target[3]) <= tolerance;
      };
      while (stack.length) {
        const pixelIndex = stack.pop();
        if (visited[pixelIndex]) continue;
        const y = Math.floor(pixelIndex / state2.boardW);
        let left = pixelIndex - y * state2.boardW;
        let right = left;
        while (left > 0 && !visited[y * state2.boardW + left - 1] && matches(y * state2.boardW + left - 1)) {
          left -= 1;
        }
        while (right < state2.boardW - 1 && !visited[y * state2.boardW + right + 1] && matches(y * state2.boardW + right + 1)) {
          right += 1;
        }
        for (let x = left; x <= right; x++) {
          const index = y * state2.boardW + x;
          visited[index] = 1;
          const offset = index * 4;
          data[offset] = fill.r;
          data[offset + 1] = fill.g;
          data[offset + 2] = fill.b;
          data[offset + 3] = 255;
        }
        for (let x = left; x <= right; x++) {
          if (y > 0) {
            const above = (y - 1) * state2.boardW + x;
            if (!visited[above] && matches(above)) stack.push(above);
          }
          if (y < state2.boardH - 1) {
            const below = (y + 1) * state2.boardW + x;
            if (!visited[below] && matches(below)) stack.push(below);
          }
        }
      }
      ctx.putImageData(imageData, 0, 0);
      return true;
    }
    function trimDoodleForSend() {
      const source = state2.canvas;
      if (!source || !state2.ctx) return source;
      let imageData;
      try {
        imageData = state2.ctx.getImageData(0, 0, state2.boardW, state2.boardH);
      } catch {
        return source;
      }
      const data = imageData.data;
      let minX = state2.boardW;
      let minY = state2.boardH;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < state2.boardH; y++) {
        for (let x = 0; x < state2.boardW; x++) {
          const index = (y * state2.boardW + x) * 4;
          if (data[index] === 255 && data[index + 1] === 255 && data[index + 2] === 255 && data[index + 3] === 255) {
            continue;
          }
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
      if (maxX < minX || maxY < minY) return source;
      const contentW = maxX - minX + 1;
      const contentH = maxY - minY + 1;
      const outW = Math.max(MIN_BOARD_W, Math.min(MAX_BOARD_W, contentW + 40));
      const outH = Math.max(MIN_BOARD_H, Math.min(MAX_BOARD_H, contentH + 40));
      const output = document.createElement("canvas");
      output.width = outW;
      output.height = outH;
      const ctx = output.getContext("2d");
      if (!ctx) return source;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(
        source,
        minX,
        minY,
        contentW,
        contentH,
        Math.floor((outW - contentW) / 2),
        Math.floor((outH - contentH) / 2),
        contentW,
        contentH
      );
      return output;
    }
    async function sendDoodle() {
      if (!state2.dirty || app.busy.isSending() || state2.textPlacement || state2.placement) return;
      if (!window.ChatRoomData || typeof ServerSend !== "function") {
        app.ui.toast("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
        return;
      }
      const output = trimDoodleForSend();
      const dataUrl = output?.toDataURL("image/png");
      const prefix = "data:image/png;base64,";
      const base64 = typeof dataUrl === "string" ? dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl.split(",")[1] || "" : "";
      if (!base64) {
        app.ui.toast("\u6D82\u9E26\u7F16\u7801\u5931\u8D25");
        return;
      }
      if (base64.length > MAX_B64_CHARS) {
        app.ui.toast("\u6D82\u9E26\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
        return;
      }
      const chunks = splitBase64(base64);
      if (chunks.length > MAX_CHUNKS) {
        app.ui.toast("\u6D82\u9E26\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
        return;
      }
      const record = {
        id: makeTransferId(),
        kind: "doodle",
        chunks,
        total: base64.length,
        count: chunks.length,
        width: output.width,
        height: output.height,
        createdAt: Date.now(),
        lastResendAt: 0
      };
      rememberOutgoing(record);
      app.busy.setSending(true);
      setDirty(true);
      try {
        const nickname = getNickname(Player);
        await sendChunkedTransfer(record, `${nickname}\u53D1\u9001\u4E86\u4E00\u5F20\u6D82\u9E26`);
        clearStatus();
        closePanel();
      } catch (error) {
        console.error("[FairyPost] send failed", error);
        app.ui.toast("\u6D82\u9E26\u53D1\u9001\u5931\u8D25");
      } finally {
        app.busy.setSending(false);
        setDirty(state2.dirty);
        app.ui.refreshSendingState();
      }
    }
    function loadDoodleImage(src) {
      return new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
      });
    }
    async function continueDrawingFromCard(card) {
      if (!card) return;
      const sourceImage = card.querySelector("img");
      const source = sourceImage?.src || "";
      if (!source) {
        app.ui.toast("\u8BE5\u6D82\u9E26\u5DF2\u88AB\u6E05\u9664");
        return;
      }
      if (app.busy.isSending()) return;
      if (state2.panel) closePanel();
      openPanel();
      if (!state2.panel || !state2.canvas || !state2.ctx) return;
      applyBoardSize(MAX_BOARD_W, MAX_BOARD_H);
      resetCanvas();
      const loadId = ++state2.imageLoadId;
      state2.imageLoading = true;
      state2.canvas.style.pointerEvents = "none";
      try {
        let image = sourceImage;
        if (!image.complete || !image.naturalWidth) {
          image = await loadDoodleImage(source);
        }
        if (!image) {
          app.ui.toast("\u65E0\u6CD5\u8BFB\u53D6\u8BE5\u6D82\u9E26");
          return;
        }
        if (loadId !== state2.imageLoadId || !state2.panel || state2.panel.hidden) return;
        const width = Number(image.naturalWidth || image.width || 0);
        const height = Number(image.naturalHeight || image.height || 0);
        if (!width || !height) {
          app.ui.toast("\u6D82\u9E26\u5185\u5BB9\u65E0\u6548");
          return;
        }
        const scale = Math.min(1, MAX_BOARD_W / width, MAX_BOARD_H / height);
        const drawWidth = width * scale;
        const drawHeight = height * scale;
        const x = (MAX_BOARD_W - drawWidth) / 2;
        const y = (MAX_BOARD_H - drawHeight) / 2;
        state2.ctx.setTransform(1, 0, 0, 1, 0, 0);
        state2.ctx.globalAlpha = 1;
        state2.ctx.globalCompositeOperation = "source-over";
        state2.ctx.drawImage(image, x, y, drawWidth, drawHeight);
        clearStatus();
        setDirty(true);
        scheduleSizeMeterUpdate();
      } catch (error) {
        console.warn("[FairyPost] continue drawing failed", error);
        app.ui.toast("\u65E0\u6CD5\u8BFB\u53D6\u8BE5\u6D82\u9E26");
      } finally {
        if (loadId === state2.imageLoadId) {
          state2.imageLoading = false;
          if (state2.canvas) state2.canvas.style.pointerEvents = "";
        }
      }
    }
    function closeActiveMenuOutside(target) {
      if (!state2.activeMenu) return;
      const menu = getMenu(state2.activeMenu);
      const button = getMenuButton(state2.activeMenu);
      const insideMenu = Boolean(menu?.contains(target) || button?.contains(target));
      if (!insideMenu) closeMenus();
    }
    function escape2() {
      if (!state2.panel || state2.panel.hidden) return false;
      if (state2.textPlacement) {
        cancelTextPlacement();
        return true;
      }
      if (state2.placement) {
        cancelImagePlacement();
        return true;
      }
      if (state2.activeMenu) {
        closeMenus();
        return true;
      }
      closePanel();
      return true;
    }
    function updateTextOverlay() {
      if (state2.textPlacement) updateTextOverlayGeometry(state2.textPlacement);
    }
    function cleanup2() {
      closePanel();
      boardContextMenu2.cleanup();
      if (state2.sizeMeterTimer) {
        clearTimeout(state2.sizeMeterTimer);
        state2.sizeMeterTimer = null;
      }
      state2.panel?.remove();
      state2.panel = null;
      state2.canvas = null;
      state2.ctx = null;
      state2.stage = null;
      state2.stageCtx = null;
      state2.imageInput = null;
      state2.sendBtn = null;
      state2.undoBtn = null;
      state2.history.length = 0;
      state2.resizing = null;
    }
    function getState() {
      return {
        open: Boolean(state2.panel && !state2.panel.hidden),
        boardW: state2.boardW,
        boardH: state2.boardH,
        dirty: state2.dirty,
        imageLoading: state2.imageLoading,
        textSize: state2.textSize,
        texting: Boolean(state2.textPlacement),
        textStage: state2.textPlacement?.stage ?? null,
        placementStage: state2.placement?.stage ?? null
      };
    }
    return {
      panel: {
        isOpen: () => Boolean(state2.panel && !state2.panel.hidden),
        close: closePanel,
        position: positionPanel,
        isTarget: (target) => Boolean(
          state2.panel?.contains(target) || app.ui.getLauncher("doodle")?.contains(target)
        )
      },
      open: openPanel,
      close: closePanel,
      toggle: togglePanel,
      isOpen: () => Boolean(state2.panel && !state2.panel.hidden),
      showStatus,
      closeMenus,
      closeActiveMenuOutside,
      escape: escape2,
      updateTextOverlay,
      resetCanvas,
      sendDoodle,
      continueDrawingFromCard,
      copyBoard: copyBoardToClipboard,
      pasteBoard: importClipboardImage,
      undo: undoCanvas,
      cleanup: cleanup2,
      getState
    };
  }

  // src/feature/share.js
  function createShareFeature(app) {
    let menuRoot = null;
    let toastTimer = null;
    function copyShareTextFallback(text) {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        textarea.style.top = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        textarea.remove();
        return copied;
      } catch {
        return false;
      }
    }
    async function copyShareLink(text) {
      let copied = false;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch {
      }
      if (!copied) copied = copyShareTextFallback(text);
      showShareToast(copied ? "\u94FE\u63A5\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F" : "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u590D\u5236");
    }
    function getShareAnchor() {
      const usable = (element) => {
        if (!element || element.hidden) return false;
        const style = window.getComputedStyle(element);
        return style.display !== "none" && style.visibility !== "hidden";
      };
      if (!app.ui.isEmbedded()) {
        const launcher = app.ui.getLauncher("share");
        if (usable(launcher)) return launcher;
        const moreLauncher = document.getElementById(MORE_LAUNCHER_ID);
        if (usable(moreLauncher)) return moreLauncher;
        return launcher;
      }
      const button = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-share]`);
      if (usable(button)) return button;
      const moreButton = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-more]`);
      if (usable(moreButton)) return moreButton;
      return button;
    }
    function updateShareButtonState(expanded) {
      const v2ShareButton = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-share]`);
      if (v2ShareButton) v2ShareButton.setAttribute("aria-expanded", String(expanded));
      if (app.ui.getLauncher("share")) app.ui.getLauncher("share").setAttribute("aria-expanded", String(expanded));
    }
    function positionShareMenu(anchor = getShareAnchor()) {
      const menu = menuRoot;
      if (!menu || menu.hidden || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width = menu.offsetWidth || uiPx(220);
      const height = menu.offsetHeight || uiPx(96);
      const edge = uiPx(8);
      const gap = uiPx(8);
      const left = Math.max(
        edge,
        Math.min(
          window.innerWidth - width - edge,
          rect.left + rect.width / 2 - width / 2
        )
      );
      let top = rect.top - height - gap;
      if (top < edge) top = Math.min(window.innerHeight - height - edge, rect.bottom + gap);
      menu.style.left = `${Math.round(left)}px`;
      menu.style.top = `${Math.max(edge, Math.round(top))}px`;
    }
    function ensureShareMenu() {
      if (menuRoot) return menuRoot;
      const menu = document.createElement("div");
      menu.id = SHARE_MENU_ID;
      menu.className = "fairy-post-share-menu";
      menu.setAttribute("role", "menu");
      menu.setAttribute("aria-label", "FairyPost \u5206\u4EAB\u94FE\u63A5");
      menu.hidden = true;
      menu.innerHTML = `
	<button type="button" role="menuitem" data-share-link="github">Github\u94FE\u63A5</button>
	<button type="button" role="menuitem" data-share-link="tampermonkey">Tampermonkey\u5B89\u88C5\u94FE\u63A5</button>
	<button type="button" role="menuitem" data-share-link="userscripts">Userscripts\u5B89\u88C5\u94FE\u63A5</button>`;
      menu.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const option = target?.closest("[data-share-link]");
        if (!option) return;
        event.preventDefault();
        event.stopPropagation();
        const text = {
          github: SHARE_GITHUB_TEXT,
          tampermonkey: SHARE_TAMPERMONKEY_TEXT,
          userscripts: SHARE_USERSCRIPTS_TEXT
        }[option.dataset.shareLink];
        if (!text) return;
        closeShareMenu();
        void copyShareLink(text);
      });
      document.body.appendChild(menu);
      menuRoot = menu;
      return menu;
    }
    function closeShareMenu() {
      if (!menuRoot) return;
      const menu = menuRoot;
      menu.hidden = true;
      updateShareButtonState(false);
    }
    function toggleShareMenu(anchor = getShareAnchor()) {
      const menu = ensureShareMenu();
      if (!menu.hidden) {
        closeShareMenu();
        return;
      }
      app.panels.closeAll("share");
      menu.hidden = false;
      updateShareButtonState(true);
      positionShareMenu(anchor);
      requestAnimationFrame(() => positionShareMenu(anchor));
    }
    function showShareToast(text) {
      let toast = document.getElementById("fairy-post-share-toast");
      if (!toast) {
        toast = document.createElement("div");
        toast.id = "fairy-post-share-toast";
        toast.hidden = true;
        document.body.appendChild(toast);
      }
      toast.textContent = text;
      toast.hidden = false;
      const anchor = getShareAnchor();
      if (anchor) {
        const rect = anchor.getBoundingClientRect();
        const edge = uiPx(8);
        const left = Math.max(
          edge,
          Math.min(
            window.innerWidth - toast.offsetWidth - edge,
            rect.left + rect.width / 2 - toast.offsetWidth / 2
          )
        );
        const top = Math.max(edge, rect.top - toast.offsetHeight - edge);
        toast.style.left = `${left}px`;
        toast.style.top = `${top}px`;
      }
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.hidden = true;
        toastTimer = null;
      }, 2e3);
    }
    function hideShareToast() {
      clearTimeout(toastTimer);
      toastTimer = null;
      const toast = document.getElementById("fairy-post-share-toast");
      if (toast) toast.hidden = true;
    }
    function isOpen() {
      return Boolean(menuRoot && !menuRoot.hidden);
    }
    function isTarget(target) {
      return Boolean(
        app.ui.getLauncher("share")?.contains(target) || menuRoot?.contains(target) || target instanceof Element && target.closest("[data-v2-share]")
      );
    }
    function closeIfOutside(target) {
      if (!menuRoot || menuRoot.hidden) return;
      if (!isTarget(target)) closeShareMenu();
    }
    function cleanup2() {
      clearTimeout(toastTimer);
      toastTimer = null;
      const toast = document.getElementById("fairy-post-share-toast");
      if (toast) toast.remove();
      menuRoot?.remove();
      menuRoot = null;
    }
    return {
      panel: {
        isOpen,
        close: closeShareMenu,
        position: () => positionShareMenu(),
        isTarget
      },
      toggle: toggleShareMenu,
      close: closeShareMenu,
      isOpen,
      isTarget,
      closeIfOutside,
      hideToast: hideShareToast,
      cleanup: cleanup2
    };
  }

  // src/feature/cache.js
  function createCacheFeature(app, cleanup2) {
    let modalRoot = null;
    function createCacheModal() {
      if (modalRoot) return;
      const modal = document.createElement("div");
      modal.id = CACHE_MODAL_ID;
      modal.hidden = true;
      modal.innerHTML = `
	<div class="fairy-post-cache-box">
	<div class="fairy-post-cache-title">\u6E05\u9664\u7F13\u5B58</div>
	<div class="fairy-post-cache-message">\u662F\u5426\u6E05\u9664\u6240\u6709\u8D85\u8FC72\u5206\u949F\u524D\u7684\u6D82\u9E26\u3001\u8BED\u97F3\u3001\u6587\u4EF6\u548C\u6536\u5230\u7684\u793C\u7269\uFF0C\u5E76\u6E05\u7406\u5176\u4ED6\u89D2\u8272\u7684\u6C14\u6CE1\u56FE\u7247\u7F13\u5B58\uFF1F</div>
	<div class="fairy-post-cache-actions">
		<button type="button" data-cache-action="cancel">\u53D6\u6D88</button>
		<button type="button" data-cache-action="confirm">\u786E\u5B9A</button>
	</div>
	</div>`;
      modal.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const button = target?.closest("[data-cache-action]");
        if (button) {
          if (button.dataset.cacheAction === "confirm") {
            confirmClearCache();
          } else {
            closeCacheModal();
          }
          return;
        }
        if (target === modal) closeCacheModal();
      });
      document.body.appendChild(modal);
      modalRoot = modal;
    }
    function openCacheModal() {
      createCacheModal();
      if (!modalRoot) return;
      app.ui.closeMenus();
      modalRoot.hidden = false;
      app.ui.getLauncher("cache")?.setAttribute("aria-expanded", "true");
      requestAnimationFrame(() => {
        const cancel = modalRoot?.querySelector('[data-cache-action="cancel"]');
        cancel?.focus();
      });
    }
    function closeCacheModal() {
      if (!modalRoot) return;
      modalRoot.hidden = true;
      app.ui.getLauncher("cache")?.setAttribute("aria-expanded", "false");
    }
    function confirmClearCache() {
      closeCacheModal();
      cleanup2.clearOldMedia(2 * 60 * 1e3);
      cleanup2.purgeOldGifts();
      cleanup2.cleanupBubbleImageCache();
    }
    function isOpen() {
      return Boolean(modalRoot && !modalRoot.hidden);
    }
    function dispose() {
      modalRoot?.remove();
      modalRoot = null;
    }
    return {
      open: openCacheModal,
      close: closeCacheModal,
      isOpen,
      cleanup: dispose
    };
  }

  // src/feature/preference-settings.js
  var SETTING_IDENTIFIER = "FairyPost";
  var REGISTER_RETRY_MS = 250;
  var MAX_REGISTER_ATTEMPTS = 240;
  var OPTION_START_X = 300;
  var OPTION_STRIDE = 300;
  var OPTION_HEIGHT = 64;
  var INPUT_WIDTH_REFERENCE = 240;
  var TAB_DEFS = [
    { key: "display", label: "\u754C\u9762\u4E0E\u663E\u793A" },
    { key: "board", label: "\u753B\u677F\u8BBE\u7F6E" }
  ];
  var TAB_BUTTON_Y = 150;
  var TAB_BUTTON_WIDTH = 280;
  var TAB_BUTTON_HEIGHT = 60;
  var TAB_BUTTON_GAP = 20;
  var RESET_BUTTON = Object.freeze({
    x: 1500,
    y: TAB_BUTTON_Y,
    width: 280,
    height: TAB_BUTTON_HEIGHT
  });
  var RESET_CONFIRM_MESSAGE = "\u662F\u5426\u91CD\u7F6EFairyPost\u7684\u6240\u6709\u504F\u597D\u8BBE\u7F6E\uFF1F";
  var RESET_DIALOG = Object.freeze({
    width: 820,
    height: 230,
    buttonWidth: 180,
    buttonHeight: 60,
    buttonGap: 40,
    messageY: 95,
    buttonY: 145
  });
  var CONTENT_VIEW_TOP = 230;
  var CONTENT_BOTTOM_GAP = 50;
  var CONTENT_ERROR_BOTTOM_PADDING = 24;
  var SETTINGS_PANEL_BOTTOM = 940;
  var SETTINGS_PANEL_RIGHT = 1950;
  var SCROLLBAR_WIDTH = 20;
  var SCROLLBAR_RIGHT_MARGIN = 24;
  var SCROLLBAR_MIN_THUMB = 48;
  var SCROLLBAR_HIT_PADDING = 6;
  var FUNCTION_VISIBILITY_SECTION = {
    title: "\u663E\u793A\u7684\u529F\u80FD\u56FE\u6807",
    description: "(\u5C06\u54EA\u4E9B\u529F\u80FD\u663E\u793A\u5728\u804A\u5929\u5FEB\u6377\u680F\u4E2D)",
    titleY: 870,
    descriptionY: 902,
    gridY: 926,
    rowGap: 76,
    columns: 5,
    hitWidth: 280,
    errorY: 1100
  };
  var DEFAULT_UI_SECTION = {
    key: "defaultUiMode",
    title: "\u9ED8\u8BA4UI\u6837\u5F0F",
    description: "\u767B\u9646\u65F6\u9ED8\u8BA4\u7684UI\u6837\u5F0F\uFF0C\u5237\u65B0\u751F\u6548",
    titleY: 270,
    descriptionY: 302,
    optionY: 326,
    errorY: 420,
    options: [
      { label: "\u5D4C\u5165UI", value: UI_MODES.embedded },
      { label: "\u60AC\u6D6EUI", value: UI_MODES.floating }
    ],
    hitWidths: [280, 280],
    defaultValue: DEFAULT_UI_MODE,
    read(settings) {
      return settings.defaultUiMode;
    },
    save(value) {
      return updateFairyPostDefaultUiMode(value);
    }
  };
  var EMOJI_MAX_HEIGHT_OPTIONS = [
    { mode: "unlimited", label: "\u65E0\u9650\u5236" },
    { mode: "small", label: "\u5C0F(64px)" },
    { mode: "medium", label: "\u4E2D(128px)" },
    { mode: "large", label: "\u5927(256px)" },
    { mode: "custom", label: "\u81EA\u5B9A\u4E49" }
  ];
  var DOODLE_SCALE_OPTIONS = [
    { mode: "original", label: "\u539F\u59CB(100%)" },
    { mode: "half", label: "\u4E00\u534A(50%)" },
    { mode: "custom", label: "\u81EA\u5B9A\u4E49" }
  ];
  var SETTING_SECTIONS = [
    {
      key: "emoji",
      title: "\u8868\u60C5\u5305\u56FE\u7247\u6700\u5927\u9AD8\u5EA6",
      description: "(\u53EA\u5F71\u54CD\u672C\u5730\u804A\u5929\u6846\u4E2D\u8868\u60C5\u5305\u7684\u663E\u793A\u9AD8\u5EA6)",
      titleY: 470,
      descriptionY: 502,
      optionY: 526,
      errorY: 620,
      options: EMOJI_MAX_HEIGHT_OPTIONS,
      hitWidths: [280, 280, 280, 280, 210],
      inputId: "fairy-post-emoji-max-height-input",
      inputCenterX: 1765,
      inputUnit: "px",
      inputUnitX: 1820,
      defaultMode: "large",
      defaultDraft: DEFAULT_EMOJI_MAX_HEIGHT,
      invalidMessage: "\u8BF7\u8F93\u5165\u5927\u4E8E 0 \u7684\u6574\u6570\u50CF\u7D20\u503C",
      read(settings) {
        return {
          mode: settings.emojiMaxHeightMode,
          value: settings.emojiMaxHeight
        };
      },
      save(mode, value) {
        return updateFairyPostEmojiMaxHeight(mode, value);
      }
    },
    {
      key: "doodle",
      title: "\u6D82\u9E26\u663E\u793A\u5927\u5C0F",
      description: "(\u53EA\u5F71\u54CD\u672C\u5730\u804A\u5929\u6846\u4E2D\u6D82\u9E26\u7684\u5927\u5C0F)",
      titleY: 670,
      descriptionY: 702,
      optionY: 726,
      errorY: 820,
      options: DOODLE_SCALE_OPTIONS,
      hitWidths: [280, 280, 210],
      inputId: "fairy-post-doodle-scale-input",
      inputCenterX: 1165,
      inputUnit: "%",
      inputUnitX: 1220,
      defaultMode: "original",
      defaultDraft: DEFAULT_DOODLE_SCALE_PERCENT,
      invalidMessage: "\u8BF7\u8F93\u5165\u5927\u4E8E 0 \u7684\u6574\u6570\u767E\u5206\u6BD4",
      read(settings) {
        return {
          mode: settings.doodleScaleMode,
          value: settings.doodleScalePercent
        };
      },
      save(mode, value) {
        return updateFairyPostDoodleScale(mode, value);
      }
    }
  ];
  var SIZE_CONTROL_SECTION = {
    key: "sizeControlMode",
    title: "\u7B14\u5C16\u4E0E\u5B57\u53F7\u529F\u80FD",
    description: "\u7B80\u6613\u7248\u63D0\u4F9B\u9884\u5236\u6570\u503C\uFF0C\u9AD8\u7EA7\u7248\u53EF\u81EA\u7531\u8C03\u8282",
    titleY: 270,
    descriptionY: 302,
    optionY: 326,
    errorY: 420,
    options: [
      { label: "\u7B80\u6613", value: SIZE_CONTROL_MODES.simple },
      { label: "\u9AD8\u7EA7", value: SIZE_CONTROL_MODES.advanced }
    ],
    hitWidths: [280, 280],
    defaultValue: DEFAULT_SIZE_CONTROL_MODE,
    read(settings) {
      return settings.sizeControlMode;
    },
    save(value) {
      return updateFairyPostSizeControlMode(value);
    }
  };
  var CLEAR_HISTORY_SECTION = {
    key: "clearHistory",
    title: "\u6E05\u7A7A\u529F\u80FD",
    description: "\u6E05\u7A7A\u753B\u677F\u65F6\u662F\u5426\u6E05\u7A7A\u5386\u53F2\u8BB0\u5F55",
    titleY: 870,
    descriptionY: 902,
    optionY: 926,
    errorY: 1020,
    options: [
      { label: "\u6E05\u7A7A\u5386\u53F2", value: true },
      { label: "\u53EA\u6E05\u7A7A\u753B\u677F", value: false }
    ],
    hitWidths: [280, 280],
    defaultValue: DEFAULT_CLEAR_HISTORY_ON_CLEAR,
    read(settings) {
      return settings.clearHistoryOnClear !== false;
    },
    save(value) {
      return updateFairyPostClearHistoryOnClear(value);
    }
  };
  var UNDO_FUNCTION_SECTION = {
    key: "historyLimitMode",
    title: "\u64A4\u9500\u529F\u80FD",
    description: "\u8BB0\u5F55\u7684\u5386\u53F2\u6B65\u6570\uFF0C\u53EF\u80FD\u5BFC\u81F4\u5185\u5B58\u5360\u7528\u589E\u52A0",
    titleY: 670,
    descriptionY: 702,
    optionY: 726,
    errorY: 820,
    options: [
      { label: "\u65E0\u9650\u5236", value: HISTORY_LIMIT_MODES.unlimited },
      { label: "10\u6B21", value: HISTORY_LIMIT_MODES.ten },
      { label: "3\u6B21", value: HISTORY_LIMIT_MODES.three }
    ],
    hitWidths: [280, 280, 280],
    defaultValue: DEFAULT_HISTORY_LIMIT_MODE,
    read(settings) {
      return settings.historyLimitMode;
    },
    save(value) {
      return updateFairyPostHistoryLimitMode(value);
    }
  };
  var PALETTE_FUNCTION_SECTION = {
    key: "paletteMode",
    title: "\u8C03\u8272\u677F\u529F\u80FD",
    description: "\u7B80\u6613\u7248\u63D0\u4F9B\u9884\u5236\u989C\u8272\uFF0C\u9AD8\u7EA7\u7248\u53EF\u81EA\u7531\u8C03\u8282",
    titleY: 470,
    descriptionY: 502,
    optionY: 526,
    errorY: 620,
    options: [
      { label: "\u7B80\u6613", value: PALETTE_MODES.simple },
      { label: "\u9AD8\u7EA7", value: PALETTE_MODES.advanced }
    ],
    hitWidths: [280, 280],
    defaultValue: DEFAULT_PALETTE_MODE,
    read(settings) {
      return settings.paletteMode;
    },
    save(value) {
      return updateFairyPostPaletteMode(value);
    }
  };
  function parsePositiveInteger(value) {
    const text = String(value ?? "").trim();
    if (!/^\d+$/.test(text)) return null;
    const number = Number(text);
    return Number.isSafeInteger(number) && number > 0 ? number : null;
  }
  function getSmallerFont(currentFont) {
    const font = String(currentFont || "");
    const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(font);
    if (!sizeMatch) return font;
    const size = Math.max(1, Math.round(Number(sizeMatch[1]) * (30 / 36)));
    return font.replace(sizeMatch[0], `${size}px`);
  }
  function getExtensionSettingsRegistry() {
    try {
      if (typeof PreferenceExtensionsSettings !== "undefined" && PreferenceExtensionsSettings && typeof PreferenceExtensionsSettings === "object") {
        return PreferenceExtensionsSettings;
      }
    } catch {
    }
    return null;
  }
  function getContentViewport() {
    const height = Number(MainCanvas?.height) || 1e3;
    const top = CONTENT_VIEW_TOP;
    const bottom = Math.max(top, height - CONTENT_BOTTOM_GAP);
    return { top, bottom, height: bottom - top };
  }
  function getSectionContentBottom(section) {
    const config = section?.config || {};
    let bottom = 0;
    if (Number.isFinite(config.optionY)) {
      bottom = Math.max(bottom, config.optionY + OPTION_HEIGHT);
    }
    if (Number.isFinite(config.gridY)) {
      const columns = Math.max(1, Number(config.columns) || 1);
      const rows = Math.max(1, Math.ceil(FUNCTION_ICONS.length / columns));
      const rowGap = Number(config.rowGap) || 0;
      bottom = Math.max(bottom, config.gridY + (rows - 1) * rowGap + OPTION_HEIGHT);
    }
    if (Number.isFinite(config.errorY)) {
      bottom = Math.max(bottom, config.errorY + CONTENT_ERROR_BOTTOM_PADDING);
    }
    return bottom;
  }
  function getSectionsContentBottom(sections) {
    let bottom = 0;
    for (const section of sections) {
      bottom = Math.max(bottom, getSectionContentBottom(section));
    }
    return bottom;
  }
  function isMouseInContentRect(x, y, width, height, scrollOffset = 0) {
    const contentY = MouseY + (Number(scrollOffset) || 0);
    return MouseX >= x && MouseX <= x + width && contentY >= y && contentY <= y + height;
  }
  function getCanvasPoint(event) {
    const canvas = MainCanvas?.canvas;
    const rect = canvas?.getBoundingClientRect?.();
    if (rect && rect.width > 0 && rect.height > 0) {
      const width = Number(MainCanvas.width) || 2e3;
      const height = Number(MainCanvas.height) || 1e3;
      return {
        x: (event.clientX - rect.left) / rect.width * width,
        y: (event.clientY - rect.top) / rect.height * height
      };
    }
    if (typeof MouseX === "number" && typeof MouseY === "number") {
      return { x: MouseX, y: MouseY };
    }
    return null;
  }
  function normalizeWheelDelta(event) {
    const delta = Number(event?.deltaY) || 0;
    if (!delta) return 0;
    if (event.deltaMode === 1) return delta * 32;
    if (event.deltaMode === 2) return delta * 600;
    return delta;
  }
  function createSettingSection(config) {
    let input = null;
    let scrollOffset = 0;
    const state2 = {
      mode: config.defaultMode,
      customDraft: config.defaultDraft,
      error: ""
    };
    function applyInputWidth() {
      if (!input) return;
      input.style.width = "4ch";
      input.style.minWidth = "0";
      input.style.boxSizing = "content-box";
      input.style.paddingLeft = "0";
      input.style.paddingRight = "0";
    }
    function positionInput() {
      if (!input) return;
      const viewport = getContentViewport();
      const rowTop = config.optionY - scrollOffset;
      const rowBottom = rowTop + OPTION_HEIGHT;
      const visible = rowTop >= viewport.top && rowBottom <= viewport.bottom;
      if (typeof ElementPosition === "function") {
        if (visible) {
          ElementPosition(
            config.inputId,
            config.inputCenterX,
            config.optionY + OPTION_HEIGHT / 2 - scrollOffset,
            INPUT_WIDTH_REFERENCE
          );
        } else {
          ElementPosition(config.inputId, -999, -999, INPUT_WIDTH_REFERENCE);
        }
      }
      applyInputWidth();
    }
    function setInputVisible(visible) {
      if (!input) return;
      input.hidden = !visible;
      input.style.display = visible ? "" : "none";
      if (visible) {
        positionInput();
      } else if (typeof ElementPosition === "function") {
        ElementPosition(config.inputId, -999, -999, INPUT_WIDTH_REFERENCE);
      }
      applyInputWidth();
    }
    function removeInput() {
      if (!input) return;
      input.removeEventListener("input", onInputDraft);
      input.removeEventListener("change", onInputChange);
      input.removeEventListener("keydown", onInputKeyDown);
      if (typeof ElementRemove === "function") {
        ElementRemove(config.inputId);
      } else {
        input.remove();
      }
      input = null;
    }
    function createInput() {
      removeInput();
      if (typeof ElementRemove === "function") {
        ElementRemove(config.inputId);
      } else {
        document.getElementById(config.inputId)?.remove();
      }
      try {
        if (typeof ElementCreateInput === "function") {
          input = ElementCreateInput(config.inputId, "text", String(state2.customDraft));
        } else {
          input = document.createElement("input");
          input.id = config.inputId;
          input.type = "text";
          input.value = String(state2.customDraft);
          input.className = "HideOnPopup";
          document.body.appendChild(input);
        }
      } catch (error) {
        console.warn(`[FairyPost] failed to create ${config.key} setting input`, error);
        input = null;
        return;
      }
      if (!input) return;
      input.setAttribute("inputmode", "numeric");
      input.setAttribute("autocomplete", "off");
      input.addEventListener("input", onInputDraft);
      input.addEventListener("change", onInputChange);
      input.addEventListener("keydown", onInputKeyDown);
      setInputVisible(state2.mode === "custom");
    }
    function onInputDraft() {
      if (!input || state2.mode !== "custom") return;
      const value = parsePositiveInteger(input.value);
      if (value != null) {
        state2.customDraft = value;
        state2.error = "";
      }
    }
    function onInputChange() {
      if (state2.mode !== "custom") return;
      applyCustomInput();
    }
    function onInputKeyDown(event) {
      if (event.key !== "Enter") return;
      event.preventDefault();
      event.stopPropagation();
      applyCustomInput();
      input?.blur();
    }
    function applyCustomInput() {
      if (!input) return false;
      const value = parsePositiveInteger(input.value);
      if (value == null) {
        state2.error = config.invalidMessage;
        return false;
      }
      state2.mode = "custom";
      state2.customDraft = value;
      state2.error = "";
      input.value = String(value);
      if (!config.save("custom", value)) {
        state2.error = "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25";
        return false;
      }
      return true;
    }
    function selectMode(mode) {
      state2.error = "";
      if (mode === "custom") {
        if (state2.mode === "custom") {
          input?.focus?.();
          return;
        }
        state2.mode = "custom";
        if (input) {
          input.value = String(state2.customDraft);
          setInputVisible(true);
          input.focus?.();
          input.select?.();
        }
        if (!config.save("custom", state2.customDraft)) {
          state2.error = "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25";
        }
        return;
      }
      state2.mode = mode;
      setInputVisible(false);
      if (input && document.activeElement === input) input.blur();
      if (!config.save(mode)) {
        state2.error = "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25";
      }
    }
    function load(settings) {
      const current = config.read(settings);
      state2.mode = current.mode;
      if (current.mode === "custom") {
        state2.customDraft = current.value;
      } else {
        state2.customDraft = current.value > 0 ? current.value : config.defaultDraft;
      }
      state2.error = "";
      createInput();
    }
    function draw(previousFont) {
      DrawText(config.title, OPTION_START_X, config.titleY, "Black", "Gray");
      MainCanvas.font = getSmallerFont(previousFont);
      DrawText(config.description, OPTION_START_X, config.descriptionY, "Gray", "Silver");
      MainCanvas.font = previousFont;
      for (let index = 0; index < config.options.length; index++) {
        const option = config.options[index];
        const x = OPTION_START_X + index * OPTION_STRIDE;
        DrawCheckbox(
          x,
          config.optionY,
          OPTION_HEIGHT,
          OPTION_HEIGHT,
          option.label,
          state2.mode === option.mode
        );
      }
      if (state2.mode === "custom" && input && !input.hidden) {
        DrawText(
          config.inputUnit,
          config.inputUnitX,
          config.optionY + OPTION_HEIGHT / 2,
          "Black",
          "Gray"
        );
      }
      if (state2.error) {
        DrawText(state2.error, OPTION_START_X, config.errorY, "Red", "Gray");
      }
    }
    function click(scrollOffsetValue = 0) {
      for (let index = 0; index < config.options.length; index++) {
        const x = OPTION_START_X + index * OPTION_STRIDE;
        if (isMouseInContentRect(x, config.optionY, config.hitWidths[index], OPTION_HEIGHT, scrollOffsetValue)) {
          selectMode(config.options[index].mode);
          return true;
        }
      }
      return false;
    }
    function exit() {
      if (state2.mode === "custom") applyCustomInput();
    }
    function unload() {
      removeInput();
    }
    function resize() {
      if (state2.mode === "custom") positionInput();
    }
    function setScrollOffset(value) {
      scrollOffset = Number(value) || 0;
      if (state2.mode === "custom") positionInput();
    }
    return {
      config,
      state: state2,
      load,
      draw,
      click,
      exit,
      unload,
      resize,
      setScrollOffset
    };
  }
  function createFunctionVisibilitySection(config) {
    const state2 = {
      visibility: {},
      error: ""
    };
    function itemPosition(index) {
      return {
        x: OPTION_START_X + index % config.columns * OPTION_STRIDE,
        y: config.gridY + Math.floor(index / config.columns) * config.rowGap
      };
    }
    function load(settings) {
      state2.visibility = { ...settings.functionIcons };
      state2.error = "";
    }
    function draw(previousFont) {
      DrawText(config.title, OPTION_START_X, config.titleY, "Black", "Gray");
      MainCanvas.font = getSmallerFont(previousFont);
      DrawText(config.description, OPTION_START_X, config.descriptionY, "Gray", "Silver");
      MainCanvas.font = previousFont;
      FUNCTION_ICONS.forEach((item, index) => {
        const { x, y } = itemPosition(index);
        DrawCheckbox(
          x,
          y,
          OPTION_HEIGHT,
          OPTION_HEIGHT,
          item.label,
          state2.visibility[item.key] !== false
        );
      });
      if (state2.error) {
        DrawText(state2.error, OPTION_START_X, config.errorY, "Red", "Gray");
      }
    }
    function click(scrollOffsetValue = 0) {
      for (let index = 0; index < FUNCTION_ICONS.length; index++) {
        const item = FUNCTION_ICONS[index];
        const { x, y } = itemPosition(index);
        if (!isMouseInContentRect(x, y, config.hitWidth, OPTION_HEIGHT, scrollOffsetValue)) continue;
        state2.error = "";
        const next = state2.visibility[item.key] === false;
        const saved = updateFairyPostFunctionIcon(item.key, next);
        if (!saved) {
          state2.error = "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25";
          return true;
        }
        state2.visibility = { ...saved.functionIcons };
        return true;
      }
      return false;
    }
    function exit() {
    }
    function unload() {
    }
    function resize() {
    }
    return {
      config,
      state: state2,
      load,
      draw,
      click,
      exit,
      unload,
      resize
    };
  }
  function createBoardOptionSection(config) {
    const state2 = {
      selected: config.defaultValue,
      error: ""
    };
    function load(settings) {
      state2.selected = config.read(settings);
      state2.error = "";
    }
    function draw(previousFont) {
      DrawText(config.title, OPTION_START_X, config.titleY, "Black", "Gray");
      MainCanvas.font = getSmallerFont(previousFont);
      DrawText(config.description, OPTION_START_X, config.descriptionY, "Gray", "Silver");
      MainCanvas.font = previousFont;
      config.options.forEach((option, index) => {
        DrawCheckbox(
          OPTION_START_X + index * OPTION_STRIDE,
          config.optionY,
          OPTION_HEIGHT,
          OPTION_HEIGHT,
          option.label,
          state2.selected === option.value
        );
      });
      if (state2.error) {
        DrawText(state2.error, OPTION_START_X, config.errorY, "Red", "Gray");
      }
    }
    function click(scrollOffsetValue = 0) {
      for (let index = 0; index < config.options.length; index++) {
        const hit = isMouseInContentRect(
          OPTION_START_X + index * OPTION_STRIDE,
          config.optionY,
          config.hitWidths[index],
          OPTION_HEIGHT,
          scrollOffsetValue
        );
        if (!hit) continue;
        state2.error = "";
        const saved = config.save(config.options[index].value);
        if (!saved) {
          state2.error = "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25";
          return true;
        }
        state2.selected = config.read(saved);
        return true;
      }
      return false;
    }
    function exit() {
    }
    function unload() {
    }
    function resize() {
    }
    return {
      config,
      state: state2,
      load,
      draw,
      click,
      exit,
      unload,
      resize
    };
  }
  function createPreferenceSettingsFeature(app) {
    let registeredSetting = null;
    let registerTimer = null;
    let registerAttempts = 0;
    const displaySections = [
      createBoardOptionSection(DEFAULT_UI_SECTION),
      ...SETTING_SECTIONS.map((config) => createSettingSection(config)),
      createFunctionVisibilitySection(FUNCTION_VISIBILITY_SECTION)
    ];
    const boardSections = [
      createBoardOptionSection(SIZE_CONTROL_SECTION),
      createBoardOptionSection(PALETTE_FUNCTION_SECTION),
      createBoardOptionSection(UNDO_FUNCTION_SECTION),
      createBoardOptionSection(CLEAR_HISTORY_SECTION)
    ];
    const sectionsByTab = {
      display: displaySections,
      board: boardSections
    };
    const allSections = [...displaySections, ...boardSections];
    let activeTab = TAB_DEFS[0].key;
    let resetConfirmOpen = false;
    const scrollByTab = Object.fromEntries(TAB_DEFS.map((tab) => [tab.key, 0]));
    let interactionBound = false;
    let scrollbarDrag = null;
    let suppressScrollbarClick = false;
    function getTabRect(index) {
      return {
        x: OPTION_START_X + index * (TAB_BUTTON_WIDTH + TAB_BUTTON_GAP),
        y: TAB_BUTTON_Y,
        width: TAB_BUTTON_WIDTH,
        height: TAB_BUTTON_HEIGHT
      };
    }
    function getActiveSections() {
      return sectionsByTab[activeTab] || [];
    }
    function getMaxScroll(tabKey) {
      const sections = sectionsByTab[tabKey] || [];
      const contentBottom = getSectionsContentBottom(sections);
      return Math.max(0, contentBottom - getContentViewport().bottom);
    }
    function clampScroll(tabKey, value) {
      const max = getMaxScroll(tabKey);
      return Math.max(0, Math.min(max, Number(value) || 0));
    }
    function applyScrollToActiveSections() {
      const offset = scrollByTab[activeTab] || 0;
      for (const section of getActiveSections()) {
        section.setScrollOffset?.(offset);
      }
    }
    function getScrollbarMetrics() {
      const maxScroll = getMaxScroll(activeTab);
      if (maxScroll <= 0) return null;
      const viewport = getContentViewport();
      const contentBottom = getSectionsContentBottom(getActiveSections());
      const contentHeight = Math.max(viewport.height, contentBottom - viewport.top);
      const trackTop = viewport.top + 8;
      const trackBottom = Math.max(
        trackTop,
        Math.min(viewport.bottom, SETTINGS_PANEL_BOTTOM) - 8
      );
      const trackHeight = trackBottom - trackTop;
      const thumbHeight = Math.min(
        trackHeight,
        Math.max(
          SCROLLBAR_MIN_THUMB,
          Math.round(trackHeight * (viewport.height / contentHeight))
        )
      );
      const scroll = scrollByTab[activeTab] || 0;
      const thumbTop = trackTop + Math.round(scroll / maxScroll * (trackHeight - thumbHeight));
      return {
        x: SETTINGS_PANEL_RIGHT - SCROLLBAR_RIGHT_MARGIN - SCROLLBAR_WIDTH,
        trackTop,
        trackHeight,
        thumbTop,
        thumbHeight,
        width: SCROLLBAR_WIDTH
      };
    }
    function drawContentScrollbar() {
      const metrics = getScrollbarMetrics();
      if (!metrics) return;
      DrawRect(metrics.x, metrics.trackTop, metrics.width, metrics.trackHeight, "#cccccc");
      DrawRect(metrics.x, metrics.thumbTop, metrics.width, metrics.thumbHeight, "#555555");
    }
    function onWheel(event) {
      if (resetConfirmOpen) return;
      const maxScroll = getMaxScroll(activeTab);
      if (maxScroll <= 0) return;
      const point = getCanvasPoint(event);
      if (!point) return;
      const viewport = getContentViewport();
      if (point.y < viewport.top || point.y > viewport.bottom) return;
      const delta = normalizeWheelDelta(event);
      if (!delta) return;
      event.preventDefault();
      event.stopPropagation();
      const next = clampScroll(activeTab, (scrollByTab[activeTab] || 0) + delta);
      if (next === scrollByTab[activeTab]) return;
      scrollByTab[activeTab] = next;
      applyScrollToActiveSections();
    }
    function isPointInScrollbar(point, metrics) {
      return point.x >= metrics.x - SCROLLBAR_HIT_PADDING && point.x <= metrics.x + metrics.width + SCROLLBAR_HIT_PADDING && point.y >= metrics.trackTop && point.y <= metrics.trackTop + metrics.trackHeight;
    }
    function updateScrollbarFromDrag(point) {
      if (!scrollbarDrag) return;
      const metrics = getScrollbarMetrics();
      const maxScroll = getMaxScroll(activeTab);
      if (!metrics || maxScroll <= 0) {
        scrollbarDrag = null;
        return;
      }
      const range = metrics.trackHeight - metrics.thumbHeight;
      if (range <= 0) return;
      const thumbTop = Math.max(
        metrics.trackTop,
        Math.min(metrics.trackTop + range, point.y - scrollbarDrag.offsetY)
      );
      const next = clampScroll(
        activeTab,
        Math.round((thumbTop - metrics.trackTop) / range * maxScroll)
      );
      if (next === scrollByTab[activeTab]) return;
      scrollByTab[activeTab] = next;
      applyScrollToActiveSections();
    }
    function onPointerDown(event) {
      if (resetConfirmOpen) return;
      if (event.button !== 0) return;
      const metrics = getScrollbarMetrics();
      const point = getCanvasPoint(event);
      if (!metrics || !point || !isPointInScrollbar(point, metrics)) {
        suppressScrollbarClick = false;
        return;
      }
      const maxScroll = getMaxScroll(activeTab);
      if (maxScroll <= 0) return;
      const onThumb = point.y >= metrics.thumbTop && point.y <= metrics.thumbTop + metrics.thumbHeight;
      scrollbarDrag = {
        pointerId: event.pointerId,
        offsetY: onThumb ? point.y - metrics.thumbTop : metrics.thumbHeight / 2
      };
      suppressScrollbarClick = true;
      event.preventDefault();
      event.stopPropagation();
      if (!onThumb) updateScrollbarFromDrag(point);
    }
    function onPointerMove(event) {
      if (!scrollbarDrag || event.pointerId !== scrollbarDrag.pointerId) return;
      if (resetConfirmOpen) {
        scrollbarDrag = null;
        return;
      }
      const point = getCanvasPoint(event);
      if (!point) return;
      event.preventDefault();
      event.stopPropagation();
      updateScrollbarFromDrag(point);
    }
    function onPointerUp(event) {
      if (!scrollbarDrag || event.pointerId !== scrollbarDrag.pointerId) return;
      scrollbarDrag = null;
      event.preventDefault();
      event.stopPropagation();
    }
    function onSuppressScrollbarClick(event) {
      if (!suppressScrollbarClick) return;
      suppressScrollbarClick = false;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }
    function bindInteractionListeners() {
      if (interactionBound) return;
      window.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("pointerdown", onPointerDown, true);
      window.addEventListener("pointermove", onPointerMove, true);
      window.addEventListener("pointerup", onPointerUp, true);
      window.addEventListener("pointercancel", onPointerUp, true);
      window.addEventListener("click", onSuppressScrollbarClick, true);
      interactionBound = true;
    }
    function unbindInteractionListeners() {
      if (!interactionBound) return;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", onPointerUp, true);
      window.removeEventListener("pointercancel", onPointerUp, true);
      window.removeEventListener("click", onSuppressScrollbarClick, true);
      interactionBound = false;
      scrollbarDrag = null;
      suppressScrollbarClick = false;
    }
    function getResetDialogLayout() {
      const width = Number(MainCanvas?.width) || 2e3;
      const height = Number(MainCanvas?.height) || 1e3;
      const left = Math.round((width - RESET_DIALOG.width) / 2);
      const top = Math.round((height - RESET_DIALOG.height) / 2);
      const buttonsWidth = RESET_DIALOG.buttonWidth * 2 + RESET_DIALOG.buttonGap;
      const buttonLeft = Math.round((width - buttonsWidth) / 2);
      const buttonTop = top + RESET_DIALOG.buttonY;
      return {
        width,
        height,
        left,
        top,
        cancel: {
          x: buttonLeft,
          y: buttonTop,
          width: RESET_DIALOG.buttonWidth,
          height: RESET_DIALOG.buttonHeight
        },
        confirm: {
          x: buttonLeft + RESET_DIALOG.buttonWidth + RESET_DIALOG.buttonGap,
          y: buttonTop,
          width: RESET_DIALOG.buttonWidth,
          height: RESET_DIALOG.buttonHeight
        }
      };
    }
    function drawCenteredButton(x, y, width, height, label, color) {
      const previousAlign = MainCanvas.textAlign;
      const previousFont = MainCanvas.font;
      MainCanvas.textAlign = "center";
      try {
        DrawButton(x, y, width, height, label, color);
      } finally {
        MainCanvas.textAlign = previousAlign;
        MainCanvas.font = previousFont;
      }
    }
    function drawResetButton() {
      drawCenteredButton(
        RESET_BUTTON.x,
        RESET_BUTTON.y,
        RESET_BUTTON.width,
        RESET_BUTTON.height,
        "\u91CD\u7F6E\u6240\u6709\u8BBE\u7F6E",
        "#e53935"
      );
    }
    function drawResetConfirmation(previousFont) {
      const layout = getResetDialogLayout();
      const previousAlign = MainCanvas.textAlign;
      const previousFontNow = MainCanvas.font;
      try {
        DrawRect(0, 0, layout.width, layout.height, "rgba(0, 0, 0, 0.5)");
        DrawRect(layout.left, layout.top, RESET_DIALOG.width, RESET_DIALOG.height, "White");
        DrawEmptyRect(layout.left, layout.top, RESET_DIALOG.width, RESET_DIALOG.height, "Black", 2);
        MainCanvas.textAlign = "center";
        MainCanvas.font = previousFont;
        DrawText(RESET_CONFIRM_MESSAGE, layout.width / 2, layout.top + RESET_DIALOG.messageY, "Black", null);
        DrawButton(
          layout.cancel.x,
          layout.cancel.y,
          layout.cancel.width,
          layout.cancel.height,
          "\u53D6\u6D88",
          "White"
        );
        DrawButton(
          layout.confirm.x,
          layout.confirm.y,
          layout.confirm.width,
          layout.confirm.height,
          "\u786E\u5B9A",
          "#e53935"
        );
      } finally {
        MainCanvas.textAlign = previousAlign;
        MainCanvas.font = previousFontNow;
      }
    }
    function reloadActiveSections() {
      const settings = getFairyPostSettings();
      const offset = clampScroll(activeTab, scrollByTab[activeTab] || 0);
      scrollByTab[activeTab] = offset;
      for (const section of getActiveSections()) {
        section.unload();
        section.load(settings);
      }
      applyScrollToActiveSections();
    }
    function confirmResetAllSettings() {
      resetFairyPostSettings();
      resetConfirmOpen = false;
      reloadActiveSections();
    }
    function drawTabs() {
      const previousAlign = MainCanvas.textAlign;
      const previousFont = MainCanvas.font;
      MainCanvas.textAlign = "center";
      try {
        TAB_DEFS.forEach((tab, index) => {
          const rect = getTabRect(index);
          const selected = tab.key === activeTab;
          DrawButton(
            rect.x,
            rect.y,
            rect.width,
            rect.height,
            tab.label,
            selected ? "White" : "#cfcfcf",
            null,
            null,
            selected
          );
        });
      } finally {
        MainCanvas.textAlign = previousAlign;
        MainCanvas.font = previousFont;
      }
    }
    function switchTab(key) {
      if (key === activeTab || !sectionsByTab[key]) return false;
      for (const section of getActiveSections()) {
        section.exit();
        section.unload();
      }
      activeTab = key;
      scrollByTab[key] = clampScroll(key, scrollByTab[key] || 0);
      const settings = getFairyPostSettings();
      for (const section of getActiveSections()) {
        section.load(settings);
      }
      applyScrollToActiveSections();
      return true;
    }
    function clickTabs() {
      for (let index = 0; index < TAB_DEFS.length; index++) {
        const rect = getTabRect(index);
        if (!MouseIn(rect.x, rect.y, rect.width, rect.height)) continue;
        switchTab(TAB_DEFS[index].key);
        return true;
      }
      return false;
    }
    function load() {
      app.panels?.closeAll?.();
      app.ui?.closeMenus?.();
      resetConfirmOpen = false;
      for (const section of allSections) {
        section.unload();
      }
      for (const tab of TAB_DEFS) {
        scrollByTab[tab.key] = 0;
      }
      activeTab = TAB_DEFS[0].key;
      const settings = getFairyPostSettings();
      for (const section of getActiveSections()) {
        section.load(settings);
      }
      applyScrollToActiveSections();
      bindInteractionListeners();
    }
    function run() {
      if (typeof MainCanvas === "undefined" || !MainCanvas) return;
      const previousAlign = MainCanvas.textAlign;
      const previousFont = MainCanvas.font;
      try {
        MainCanvas.textAlign = "left";
        DrawText("FairyPost \u8BBE\u7F6E", OPTION_START_X, 125, "Black", "Gray");
        drawTabs();
        drawResetButton();
        const viewport = getContentViewport();
        const canvasWidth = Number(MainCanvas.width) || 2e3;
        MainCanvas.save();
        try {
          MainCanvas.beginPath();
          MainCanvas.rect(0, viewport.top, canvasWidth, viewport.height);
          MainCanvas.clip();
          MainCanvas.translate(0, -(scrollByTab[activeTab] || 0));
          for (const section of getActiveSections()) {
            section.draw(previousFont);
          }
        } finally {
          MainCanvas.restore();
        }
        drawContentScrollbar();
        DrawButton(1815, 75, 90, 90, "", "White", "Icons/Exit.png", "\u8FD4\u56DE");
        if (resetConfirmOpen) drawResetConfirmation(previousFont);
      } finally {
        MainCanvas.font = previousFont;
        MainCanvas.textAlign = previousAlign;
      }
    }
    function click() {
      if (resetConfirmOpen) {
        const layout = getResetDialogLayout();
        if (MouseIn(layout.confirm.x, layout.confirm.y, layout.confirm.width, layout.confirm.height)) {
          confirmResetAllSettings();
          return;
        }
        if (MouseIn(layout.cancel.x, layout.cancel.y, layout.cancel.width, layout.cancel.height)) {
          resetConfirmOpen = false;
        }
        return;
      }
      if (suppressScrollbarClick) {
        suppressScrollbarClick = false;
        return;
      }
      if (MouseIn(RESET_BUTTON.x, RESET_BUTTON.y, RESET_BUTTON.width, RESET_BUTTON.height)) {
        resetConfirmOpen = true;
        return;
      }
      if (MouseIn(1815, 75, 90, 90)) {
        PreferenceExit();
        return;
      }
      if (clickTabs()) return;
      const viewport = getContentViewport();
      if (MouseY >= viewport.top && MouseY <= viewport.bottom) {
        const offset = scrollByTab[activeTab] || 0;
        for (const section of getActiveSections()) {
          if (section.click(offset)) return;
        }
      }
    }
    function exit() {
      if (resetConfirmOpen) {
        resetConfirmOpen = false;
        return false;
      }
      for (const section of allSections) {
        section.exit();
      }
      unbindInteractionListeners();
    }
    function unload() {
      resetConfirmOpen = false;
      unbindInteractionListeners();
      for (const section of allSections) {
        section.unload();
      }
    }
    function resize() {
      const offset = clampScroll(activeTab, scrollByTab[activeTab] || 0);
      scrollByTab[activeTab] = offset;
      applyScrollToActiveSections();
      for (const section of allSections) {
        section.resize();
      }
    }
    function createSetting() {
      return {
        Identifier: SETTING_IDENTIFIER,
        ButtonText: "FairyPost \u8BBE\u7F6E",
        Image: "Icons/Preference.png",
        load,
        run,
        click,
        exit,
        unload,
        resize
      };
    }
    function register() {
      if (registeredSetting) return;
      if (typeof PreferenceRegisterExtensionSetting !== "function") {
        if (registerAttempts >= MAX_REGISTER_ATTEMPTS) {
          console.warn("[FairyPost] PreferenceRegisterExtensionSetting not found; settings page disabled");
          return;
        }
        registerAttempts += 1;
        registerTimer = window.setTimeout(register, REGISTER_RETRY_MS);
        return;
      }
      registerAttempts = 0;
      const registry = getExtensionSettingsRegistry();
      if (registry && registry[SETTING_IDENTIFIER]) {
        try {
          delete registry[SETTING_IDENTIFIER];
        } catch {
        }
      }
      const setting = createSetting();
      try {
        PreferenceRegisterExtensionSetting(setting);
        registeredSetting = setting;
      } catch (error) {
        console.warn("[FairyPost] failed to register extension settings", error);
      }
    }
    function cleanup2() {
      if (registerTimer != null) {
        window.clearTimeout(registerTimer);
        registerTimer = null;
      }
      resetConfirmOpen = false;
      unbindInteractionListeners();
      for (const section of allSections) {
        section.unload();
      }
      if (!registeredSetting) return;
      const registry = getExtensionSettingsRegistry();
      try {
        if (registry && registry[SETTING_IDENTIFIER] === registeredSetting) {
          delete registry[SETTING_IDENTIFIER];
        }
      } catch {
      }
      registeredSetting = null;
    }
    return {
      register,
      cleanup: cleanup2
    };
  }

  // src/ui/styles/base.css
  var base_default = '#fairy-post-toggle-launcher,\n#fairy-post-emoji-launcher,\n#fairy-post-bubble-launcher,\n#fairy-post-share-launcher,\n#fairy-post-launcher,\n#fairy-post-file-launcher,\n#fairy-post-voice-launcher,\n#fairy-post-redpacket-launcher,\n#fairy-post-scratchcard-launcher,\n#fairy-post-gift-launcher,\n#fairy-post-received-gift-launcher,\n#fairy-post-ui-switch-launcher,\n#fairy-post-cache-launcher,\n#fairy-post-more-launcher {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 1.0625rem;\n	height: 1.0625rem;\n	padding: 0;\n	margin: 0;\n	border: 0.03125rem solid #666;\n	border-radius: 0.1875rem;\n	background: rgba(30, 30, 38, 0.92);\n	color: #fff;\n	cursor: pointer;\n	display: none;\n	align-items: center;\n	justify-content: center;\n	z-index: 40;\n	pointer-events: auto;\n	box-shadow: 0 0.0625rem 0.25rem rgba(0, 0, 0, 0.4);\n	opacity: 0.92;\n	visibility: hidden;\n}\n#fairy-post-toggle-launcher:hover,\n#fairy-post-emoji-launcher:hover,\n#fairy-post-bubble-launcher:hover,\n#fairy-post-share-launcher:hover,\n#fairy-post-launcher:hover,\n#fairy-post-file-launcher:hover,\n#fairy-post-voice-launcher:hover,\n#fairy-post-redpacket-launcher:hover,\n#fairy-post-scratchcard-launcher:hover,\n#fairy-post-gift-launcher:hover,\n#fairy-post-received-gift-launcher:hover,\n#fairy-post-ui-switch-launcher:hover,\n#fairy-post-cache-launcher:hover,\n#fairy-post-more-launcher:hover {\n	background: #3a3a46;\n	opacity: 1;\n}\n#fairy-post-launcher[aria-expanded="true"],\n#fairy-post-file-launcher[aria-expanded="true"],\n#fairy-post-voice-launcher[aria-expanded="true"],\n#fairy-post-redpacket-launcher[aria-expanded="true"],\n#fairy-post-scratchcard-launcher[aria-expanded="true"],\n#fairy-post-cache-launcher[aria-expanded="true"],\n#fairy-post-more-launcher[aria-expanded="true"] {\n	background: #3d6df0;\n	border-color: #7a9cff;\n	opacity: 1;\n}\n#fairy-post-toggle-launcher svg,\n#fairy-post-emoji-launcher svg,\n#fairy-post-bubble-launcher svg,\n#fairy-post-share-launcher svg,\n#fairy-post-launcher svg,\n#fairy-post-file-launcher svg,\n#fairy-post-voice-launcher svg,\n#fairy-post-redpacket-launcher svg,\n#fairy-post-scratchcard-launcher svg,\n#fairy-post-gift-launcher svg,\n#fairy-post-received-gift-launcher svg,\n#fairy-post-ui-switch-launcher svg,\n#fairy-post-cache-launcher svg,\n#fairy-post-more-launcher svg {\n	display: block;\n	width: 0.6875rem;\n	height: 0.6875rem;\n	pointer-events: none;\n}\n#fairy-post-toggle-launcher svg {\n	transition: transform 0.15s ease;\n}\n#fairy-post-toggle-launcher.collapsed svg {\n	transform: rotate(180deg);\n}\n';

  // src/ui/styles/doodle-panel.css
  var doodle_panel_default = "#fairy-post-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 18.75rem;\n	max-width: calc(100vw - 0.5rem);\n	background: transparent;\n	border: none;\n	box-shadow: none;\n	overflow: visible;\n	z-index: 100000;\n	font-family: Arial, Helvetica, sans-serif;\n	visibility: visible;\n	display: flow-root;\n}\n#fairy-post-panel[hidden] {\n	display: none !important;\n}";

  // src/ui/styles/file-panel.css
  var file_panel_default = "#fairy-post-file-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 14.375rem;\n	max-width: calc(100vw - 0.5rem);\n	padding: 0.3125rem;\n	background: #2b2b34;\n	border: 0.03125rem solid #555;\n	border-radius: 0.25rem;\n	box-shadow: 0 0.3125rem 0.9375rem rgba(0, 0, 0, 0.6);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100000;\n	display: block;\n}\n#fairy-post-file-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-file-panel .fairy-post-file-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	font-size: 0.40625rem;\n	font-weight: bold;\n	color: #fff;\n	margin-bottom: 0.25rem;\n}\n#fairy-post-file-panel .fairy-post-file-close {\n	width: 0.8125rem;\n	height: 0.75rem;\n	padding: 0;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font-size: 0.5rem;\n	line-height: 1;\n}\n#fairy-post-file-panel .fairy-post-file-preview {\n	min-height: 1.6875rem;\n	padding: 0.25rem;\n	background: #222229;\n	border: 0.03125rem solid #444;\n	border-radius: 0.15625rem;\n	box-sizing: border-box;\n}\n#fairy-post-file-panel .fairy-post-file-name {\n	font-size: 0.40625rem;\n	font-weight: bold;\n	color: #fff;\n	word-break: break-all;\n}\n#fairy-post-file-panel .fairy-post-file-meta {\n	margin-top: 0.125rem;\n	font-size: 0.34375rem;\n	color: #aaa;\n	word-break: break-word;\n}\n#fairy-post-file-panel .fairy-post-file-actions {\n	display: flex;\n	align-items: center;\n	gap: 0.25rem;\n	margin-top: 0.3125rem;\n}\n#fairy-post-file-panel .fairy-post-file-actions button {\n	height: 0.9375rem;\n	padding: 0 0.34375rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-file-panel .fairy-post-file-actions button:hover {\n	background: #4a4a58;\n}\n#fairy-post-file-panel .fairy-post-file-actions button:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-file-panel #fairy-post-file-send {\n	margin-left: 0;\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-file-panel #fairy-post-file-send:hover {\n	background: #4f7df5;\n}\n#fairy-post-file-panel .fairy-post-file-status {\n	margin-top: 0.25rem;\n	font-size: 0.34375rem;\n	line-height: 1.3;\n	color: #ffb3b3;\n	white-space: pre-wrap;\n	word-break: break-word;\n}\n#fairy-post-file-panel .fairy-post-file-status[hidden] {\n	display: none !important;\n}\n#fairy-post-file-panel .fairy-post-file-size-meter {\n	flex: 0 1 3.5rem;\n	display: flex;\n	flex-direction: column;\n	justify-content: center;\n	gap: 0.09375rem;\n	width: 3.5rem;\n	min-width: 3rem;\n	margin-left: auto;\n	box-sizing: border-box;\n}\n.fairy-post-file-size-track {\n	width: 100%;\n	height: 0.1875rem;\n	background: #17171d;\n	border: 0.03125rem solid #555;\n	border-radius: 0.09375rem;\n	overflow: hidden;\n	box-sizing: border-box;\n}\n.fairy-post-file-size-fill {\n	width: 0%;\n	height: 100%;\n	background: #43a047;\n	transition: width 0.15s linear, background-color 0.15s linear;\n}\n.fairy-post-file-size-text {\n	color: #bbb;\n	font: 0.3125rem/1.1 Arial, Helvetica, sans-serif;\n	text-align: right;\n	white-space: nowrap;\n}\n#fairy-post-file-input {\n	position: fixed;\n	left: -312.5rem;\n	top: 0;\n	width: 0.03125rem;\n	height: 0.03125rem;\n	opacity: 0;\n	pointer-events: none;\n}";

  // src/ui/styles/doodle-board.css
  var doodle_board_default = '#fairy-post-board {\n	position: relative;\n	width: 100%;\n	max-width: 100%;\n	aspect-ratio: 600 / 360;\n}\n#fairy-post-resize-handle {\n	position: absolute;\n	top: 0;\n	right: 0;\n	width: 0.625rem;\n	height: 0.625rem;\n	z-index: 8;\n	cursor: nesw-resize;\n	touch-action: none;\n	border-top-right-radius: 0.1875rem;\n	background: linear-gradient(135deg, transparent 0%, transparent 52%, rgba(61, 109, 240, 0.9) 53%, rgba(61, 109, 240, 0.9) 100%);\n	opacity: 0.75;\n}\n#fairy-post-resize-handle:hover {\n	opacity: 1;\n}\n#fairy-post-resize-handle::after {\n	content: "";\n	position: absolute;\n	top: 0.125rem;\n	right: 0.125rem;\n	width: 0.25rem;\n	height: 0.25rem;\n	border-top: 0.0625rem solid #fff;\n	border-right: 0.0625rem solid #fff;\n	box-sizing: border-box;\n}\n#fairy-post-panel.fairy-post-placing #fairy-post-resize-handle {\n	display: none;\n}\n#fairy-post-panel.fairy-post-resizing {\n	user-select: none;\n}\n#fairy-post-text-overlay {\n	position: absolute;\n	z-index: 10;\n	box-sizing: border-box;\n	border: 0.03125rem dashed #7a9cff;\n	background: rgba(61, 109, 240, 0.08);\n	transform-origin: center center;\n	touch-action: none;\n	overflow: visible;\n}\n#fairy-post-text-overlay[hidden] {\n	display: none !important;\n}\n#fairy-post-text-overlay.stage2 {\n	border-color: #ffd166;\n	cursor: grab;\n}\n#fairy-post-text-overlay.stage2.rotating {\n	cursor: grabbing;\n}\n#fairy-post-text-content {\n	width: 100%;\n	height: 100%;\n	box-sizing: border-box;\n	outline: none;\n	overflow: hidden;\n	white-space: pre;\n	word-break: normal;\n	cursor: text;\n}\n#fairy-post-text-overlay.stage2 #fairy-post-text-content {\n	cursor: grab;\n	user-select: none;\n}\n#fairy-post-text-content:empty::before {\n	content: attr(data-placeholder);\n	color: rgba(160, 160, 170, 0.85);\n	pointer-events: none;\n}\n#fairy-post-text-drag {\n	position: absolute;\n	left: 0;\n	top: -0.71875rem;\n	height: 0.5625rem;\n	padding: 0 0.21875rem;\n	border: 0.03125rem solid #5b86ff;\n	border-radius: 0.125rem;\n	background: #2b2b34;\n	color: #dbe6ff;\n	cursor: move;\n	font: 0.34375rem/0.5rem Arial, Helvetica, sans-serif;\n	user-select: none;\n	white-space: nowrap;\n}\n#fairy-post-text-rotate {\n	position: absolute;\n	right: -0.375rem;\n	top: -0.375rem;\n	width: 0.75rem;\n	height: 0.75rem;\n	border: 0.03125rem solid #ffd166;\n	border-radius: 50%;\n	background: #2b2b34;\n	color: #ffd166;\n	cursor: grab;\n	font: 0.5rem/0.6875rem Arial, Helvetica, sans-serif;\n	text-align: center;\n	user-select: none;\n}\n#fairy-post-text-rotate[hidden] {\n	display: none !important;\n}\n#fairy-post-toolbar button[hidden] {\n	display: none !important;\n}\n#fairy-post-canvas {\n	display: block;\n	position: absolute;\n	inset: 0;\n	width: 100%;\n	height: 100%;\n	background: #fff;\n	cursor: crosshair;\n	touch-action: none;\n	border: none;\n	border-radius: 0.1875rem;\n	box-shadow: 0 0 0 0.03125rem #666, 0 0.25rem 0.9375rem rgba(0, 0, 0, 0.55);\n}\n#fairy-post-stage {\n	display: block;\n	position: absolute;\n	inset: 0;\n	width: 100%;\n	height: 100%;\n	z-index: 5;\n	cursor: default;\n	touch-action: none;\n	border-radius: 0.1875rem;\n}\n#fairy-post-stage[hidden],\n#fairy-post-toolbar[hidden],\n#fairy-post-placement-bar[hidden] {\n	display: none !important;\n}\n#fairy-post-image-input {\n	position: fixed;\n	left: -312.5rem;\n	top: 0;\n	width: 0.03125rem;\n	height: 0.03125rem;\n	opacity: 0;\n	pointer-events: none;\n}\n#fairy-post-toolbar {\n	display: flex;\n	position: relative;\n	align-items: center;\n	gap: 0.25rem;\n	width: 100%;\n	height: 1.375rem;\n	padding: 0 0.3125rem;\n	margin-top: 0.25rem;\n	background: #2b2b34;\n	color: #ddd;\n	box-sizing: border-box;\n	border: 0.03125rem solid #555;\n	border-radius: 0.1875rem;\n	box-shadow: 0 0.1875rem 0.625rem rgba(0, 0, 0, 0.45);\n}\n#fairy-post-toolbar button {\n	height: 0.875rem;\n	padding: 0 0.3125rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-toolbar button:hover {\n	background: #4a4a58;\n}\n#fairy-post-toolbar button:active {\n	transform: translateY(0.03125rem);\n}\n#fairy-post-toolbar button[data-action="close"] {\n	width: 0.875rem;\n	padding: 0;\n	font-size: 0.5625rem;\n	line-height: 1;\n}\n#fairy-post-toolbar button[data-action="image"] {\n	width: 1.0625rem;\n	padding: 0;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n}\n#fairy-post-toolbar button[data-action="image"] svg {\n	display: block;\n	width: 0.625rem;\n	height: 0.625rem;\n	pointer-events: none;\n}\n#fairy-post-toolbar button[data-action="send"] {\n	margin-left: 0;\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-toolbar button[data-action="send"]:hover {\n	background: #4f7df5;\n}\n#fairy-post-toolbar button:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n	transform: none;\n}\n#fairy-post-toolbar button[data-menu] {\n	display: flex;\n	align-items: center;\n	gap: 0.1875rem;\n	white-space: nowrap;\n}\n#fairy-post-toolbar button[data-menu][aria-expanded="true"] {\n	background: #3d6df0;\n	border-color: #7a9cff;\n}\n#fairy-post-size-meter {\n	margin-left: auto;\n	display: flex;\n	flex-direction: column;\n	justify-content: center;\n	gap: 0.09375rem;\n	width: 3.5rem;\n	min-width: 3rem;\n	box-sizing: border-box;\n}\n#fairy-post-size-track {\n	width: 100%;\n	height: 0.1875rem;\n	background: #17171d;\n	border: 0.03125rem solid #555;\n	border-radius: 0.09375rem;\n	overflow: hidden;\n	box-sizing: border-box;\n}\n#fairy-post-size-fill {\n	width: 0%;\n	height: 100%;\n	background: #43a047;\n	transition: width 0.15s linear, background-color 0.15s linear;\n}\n#fairy-post-size-text {\n	color: #bbb;\n	font: 0.3125rem/1.1 Arial, Helvetica, sans-serif;\n	text-align: right;\n	white-space: nowrap;\n}\n#fairy-post-panel.fairy-post-placing #fairy-post-toolbar button {\n	pointer-events: none;\n	opacity: 0.35;\n}\n#fairy-post-status {\n	display: flex;\n	justify-content: flex-end;\n	margin-top: 0.125rem;\n	padding-right: 1.875rem;\n	pointer-events: none;\n	box-sizing: border-box;\n}\n#fairy-post-status[hidden] {\n	display: none !important;\n}\n#fairy-post-status > span {\n	max-width: 100%;\n	padding: 0.09375rem 0.21875rem;\n	background: rgba(30, 30, 38, 0.94);\n	border: 0.03125rem solid #7a3b3b;\n	border-radius: 0.125rem;\n	color: #ffb3b3;\n	font: 0.34375rem/1.3 Arial, Helvetica, sans-serif;\n	text-align: right;\n	white-space: pre-wrap;\n	word-break: break-word;\n	box-sizing: border-box;\n}';

  // src/ui/styles/file-cards.css
  var file_cards_default = ".fairy-post-file-row {\n	display: flex;\n	align-items: center;\n	gap: 0.28125rem;\n	max-width: 100%;\n}\n.fairy-post-file-icon {\n	flex: 0 0 auto;\n	width: 1.0625rem;\n	height: 1.0625rem;\n	border-radius: 0.15625rem;\n	background: #2f3a55;\n	color: #9bb7ff;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	font-size: 0.5625rem;\n}\n.fairy-post-file-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-file-card-name {\n	font-size: 0.95em;\n	font-weight: bold;\n	color: #000;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-file-card-meta {\n	margin-top: 0.0625rem;\n	font-size: 0.82em;\n	color: #aaa;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-file-download {\n	flex: 0 0 auto;\n	padding: 0.125rem 0.3125rem;\n	border: 0.03125rem solid #5b86ff;\n	border-radius: 0.125rem;\n	background: #3d6df0;\n	color: #fff;\n	cursor: pointer;\n	font: 0.375rem/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-file-download:hover {\n	background: #4f7df5;\n}";

  // src/ui/styles/media.css
  var media_default = ".fairy-post-media-actions {\n	display: flex;\n	justify-content: flex-end;\n	margin-top: 0.125rem;\n}\n.fairy-post-media-clear {\n	padding: 0.09375rem 0.28125rem;\n	border: 0.03125rem solid #775;\n	border-radius: 0.125rem;\n	background: #302b23;\n	color: #ffd9a6;\n	cursor: pointer;\n	font: 0.34375rem/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-media-clear:hover {\n	background: #473b2c;\n}\n.fairy-post-file-clear {\n	margin-left: 0.1875rem;\n}\n.fairy-post-cleared {\n	margin-top: 0.125rem;\n	padding: 0.15625rem 0;\n	color: #999;\n	font: italic 0.9em/1.3 Arial, Helvetica, sans-serif;\n}";

  // src/ui/styles/voice.css
  var voice_default = "#fairy-post-voice-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 13.125rem;\n	max-width: calc(100vw - 0.5rem);\n	padding: 0.3125rem;\n	background: #2b2b34;\n	border: 0.03125rem solid #555;\n	border-radius: 0.25rem;\n	box-shadow: 0 0.3125rem 0.9375rem rgba(0, 0, 0, 0.6);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100000;\n}\n#fairy-post-voice-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-voice-panel .fairy-post-voice-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	margin-bottom: 0.25rem;\n	font-size: 0.40625rem;\n	font-weight: bold;\n	color: #fff;\n}\n#fairy-post-voice-panel .fairy-post-voice-close {\n	width: 0.8125rem;\n	height: 0.75rem;\n	padding: 0;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font-size: 0.5rem;\n	line-height: 1;\n}\n#fairy-post-voice-panel .fairy-post-voice-preview {\n	min-height: 2.4375rem;\n	padding: 0.25rem;\n	background: #222229;\n	border: 0.03125rem solid #444;\n	border-radius: 0.15625rem;\n	box-sizing: border-box;\n}\n#fairy-post-voice-time {\n	font-size: 0.375rem;\n	color: #bbb;\n	margin-bottom: 0.21875rem;\n}\n#fairy-post-voice-audio {\n	width: 100%;\n	height: 1rem;\n}\n#fairy-post-voice-audio[hidden] {\n	display: none !important;\n}\n#fairy-post-voice-panel .fairy-post-voice-actions {\n	display: flex;\n	align-items: center;\n	gap: 0.25rem;\n	margin-top: 0.3125rem;\n}\n#fairy-post-voice-panel .fairy-post-voice-actions button {\n	height: 0.9375rem;\n	padding: 0 0.34375rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-voice-panel .fairy-post-voice-actions button:hover {\n	background: #4a4a58;\n}\n#fairy-post-voice-panel .fairy-post-voice-actions button:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-voice-panel #fairy-post-voice-send {\n	margin-left: auto;\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-voice-panel #fairy-post-voice-send:hover {\n	background: #4f7df5;\n}\n#fairy-post-voice-panel #fairy-post-voice-record.recording {\n	background: #8e2f2f;\n	border-color: #d05a5a;\n}\n#fairy-post-voice-panel .fairy-post-voice-status {\n	margin-top: 0.25rem;\n	font-size: 0.34375rem;\n	line-height: 1.3;\n	color: #ffb3b3;\n	white-space: pre-wrap;\n	word-break: break-word;\n}\n#fairy-post-voice-panel .fairy-post-voice-status[hidden] {\n	display: none !important;\n}\n.fairy-post-voice-row {\n	display: flex;\n	align-items: center;\n	gap: 0.28125rem;\n	max-width: 100%;\n}\n.fairy-post-voice-icon {\n	flex: 0 0 auto;\n	width: 1.0625rem;\n	height: 1.0625rem;\n	border-radius: 0.15625rem;\n	background: #3b2f4f;\n	color: #d6b8ff;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	font-size: 0.5625rem;\n}\n.fairy-post-voice-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-voice-title {\n	font-size: 0.95em;\n	font-weight: bold;\n	color: #000;\n}\n.fairy-post-voice-meta {\n	margin-top: 0.0625rem;\n	font-size: 0.82em;\n	color: #aaa;\n}\n.fairy-post-voice-card-audio {\n	display: block;\n	width: 100%;\n	max-width: 16.25rem;\n	height: 1rem;\n	margin-top: 0.15625rem;\n}";

  // src/ui/styles/redpacket.css
  var redpacket_default = "#fairy-post-redpacket-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 11.25rem;\n	max-width: calc(100vw - 0.5rem);\n	padding: 0.3125rem;\n	background: #2b2b34;\n	border: 0.03125rem solid #8a3434;\n	border-radius: 0.25rem;\n	box-shadow: 0 0.3125rem 0.9375rem rgba(0, 0, 0, 0.6);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100000;\n}\n#fairy-post-redpacket-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	margin-bottom: 0.25rem;\n	font-size: 0.40625rem;\n	font-weight: bold;\n	color: #ffd9d9;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-close {\n	width: 0.8125rem;\n	height: 0.75rem;\n	padding: 0;\n	border: 0.03125rem solid #6b3a3a;\n	border-radius: 0.125rem;\n	background: #3a2a2a;\n	color: #eee;\n	cursor: pointer;\n	font-size: 0.5rem;\n	line-height: 1;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-field {\n	display: flex;\n	align-items: center;\n	gap: 0.25rem;\n	margin-top: 0.21875rem;\n	font-size: 0.375rem;\n	color: #ddd;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-field label {\n	flex: 0 0 2.125rem;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-field input {\n	flex: 1 1 auto;\n	min-width: 0;\n	height: 0.9375rem;\n	padding: 0 0.25rem;\n	border: 0.03125rem solid #5a4242;\n	border-radius: 0.125rem;\n	background: #222229;\n	color: #fff;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-available {\n	margin-top: 0.25rem;\n	font-size: 0.34375rem;\n	color: #b9b9b9;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-actions {\n	display: flex;\n	align-items: center;\n	gap: 0.25rem;\n	margin-top: 0.3125rem;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-send {\n	margin-left: auto;\n	height: 0.9375rem;\n	padding: 0 0.4375rem;\n	border: 0.03125rem solid #d05a5a;\n	border-radius: 0.125rem;\n	background: #b33a3a;\n	color: #fff;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-send:hover {\n	background: #c94646;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-send:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-status {\n	margin-top: 0.25rem;\n	font-size: 0.34375rem;\n	line-height: 1.3;\n	color: #ffb3b3;\n	white-space: pre-wrap;\n	word-break: break-word;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-status[hidden] {\n	display: none !important;\n}\n.fairy-post-redpacket-row {\n	display: flex;\n	align-items: center;\n	gap: 0.28125rem;\n	max-width: 100%;\n}\n.fairy-post-redpacket-icon {\n	flex: 0 0 auto;\n	width: 1.0625rem;\n	height: 1.0625rem;\n	border-radius: 0.15625rem;\n	background: linear-gradient(145deg, #b93434, #7f1f1f);\n	color: #ffd9a0;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	font-size: 0.53125rem;\n	font-weight: bold;\n	box-shadow: inset 0 0 0 0.03125rem rgba(255, 220, 160, 0.35);\n}\n.fairy-post-redpacket-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-redpacket-title {\n	font-size: 0.95em;\n	font-weight: bold;\n	color: #ffd9a0;\n}\n.fairy-post-redpacket-meta {\n	margin-top: 0.0625rem;\n	font-size: 0.82em;\n	color: #aaa;\n}\n.fairy-post-redpacket-claim {\n	flex: 0 0 auto;\n	height: 0.875rem;\n	padding: 0 0.34375rem;\n	border: 0.03125rem solid #d05a5a;\n	border-radius: 0.125rem;\n	background: #b33a3a;\n	color: #fff;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n.fairy-post-redpacket-claim:hover:not(:disabled) {\n	background: #c94646;\n}\n.fairy-post-redpacket-claim:disabled {\n	opacity: 0.6;\n	cursor: default;\n}\n.fairy-post-redpacket-note {\n	margin-top: 0.125rem;\n	font-size: 0.82em;\n	color: #ffb3b3;\n}";

  // src/ui/styles/scratchcard.css
  var scratchcard_default = "#fairy-post-scratchcard-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 14.375rem;\n	max-width: calc(100vw - 0.5rem);\n	max-height: calc(100vh - 0.5rem);\n	padding: 0.3125rem;\n	background: #2b2b34;\n	border: 0.03125rem solid #7a632f;\n	border-radius: 0.25rem;\n	box-shadow: 0 0.3125rem 0.9375rem rgba(0, 0, 0, 0.6);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100000;\n	overflow-y: auto;\n}\n#fairy-post-scratchcard-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	margin-bottom: 0.25rem;\n	font-size: 0.40625rem;\n	font-weight: bold;\n	color: #ffe8ad;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-close {\n	width: 0.8125rem;\n	height: 0.75rem;\n	padding: 0;\n	border: 0.03125rem solid #6b5628;\n	border-radius: 0.125rem;\n	background: #3a3221;\n	color: #eee;\n	cursor: pointer;\n	font-size: 0.5rem;\n	line-height: 1;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-rows {\n	display: flex;\n	flex-direction: column;\n	gap: 0.1875rem;\n	max-height: 9.375rem;\n	padding-right: 0.0625rem;\n	overflow-y: auto;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-row {\n	display: flex;\n	align-items: center;\n	gap: 0.1875rem;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-label,\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-mode-label {\n	flex: 0 0 auto;\n	color: #cfc6ac;\n	font-size: 0.375rem;\n	line-height: 1.2;\n	white-space: nowrap;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-text,\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-count,\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-mode {\n	height: 0.9375rem;\n	padding: 0 0.25rem;\n	border: 0.03125rem solid #5a4d32;\n	border-radius: 0.125rem;\n	background: #222229;\n	color: #fff;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-text {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-count {\n	flex: 0 0 2.5625rem;\n	width: 2.5625rem;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-remove {\n	flex: 0 0 auto;\n	width: 0.9375rem;\n	height: 0.9375rem;\n	padding: 0;\n	border: 0.03125rem solid #5a4d32;\n	border-radius: 0.125rem;\n	background: #3a3221;\n	color: #eee;\n	cursor: pointer;\n	font-size: 0.5rem;\n	line-height: 1;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-remove:hover {\n	background: #4b4029;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-add {\n	margin-top: 0.25rem;\n	height: 0.875rem;\n	padding: 0 0.375rem;\n	border: 0.03125rem solid #6b5628;\n	border-radius: 0.125rem;\n	background: #3a3221;\n	color: #ffe8ad;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-add:hover:not(:disabled) {\n	background: #4b4029;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-add:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-footer {\n	display: flex;\n	align-items: center;\n	gap: 0.25rem;\n	margin-top: 0.3125rem;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-mode {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-send {\n	flex: 0 0 auto;\n	height: 0.9375rem;\n	padding: 0 0.4375rem;\n	border: 0.03125rem solid #c9a84a;\n	border-radius: 0.125rem;\n	background: #8a6d2f;\n	color: #fff;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-send:hover:not(:disabled) {\n	background: #a3833b;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-send:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-status {\n	margin-top: 0.25rem;\n	font-size: 0.34375rem;\n	line-height: 1.3;\n	color: #ffb3b3;\n	white-space: pre-wrap;\n	word-break: break-word;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-status[hidden] {\n	display: none !important;\n}\n.fairy-post-scratchcard-card-row {\n	display: flex;\n	align-items: center;\n	gap: 0.28125rem;\n	max-width: 100%;\n}\n.fairy-post-scratchcard-icon {\n	flex: 0 0 auto;\n	width: 1.0625rem;\n	height: 1.0625rem;\n	border-radius: 0.15625rem;\n	background: linear-gradient(145deg, #8a6d2f, #4d3a16);\n	color: #ffe08a;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	font-size: 0.53125rem;\n	font-weight: bold;\n	box-shadow: inset 0 0 0 0.03125rem rgba(255, 224, 138, 0.35);\n}\n.fairy-post-scratchcard-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-scratchcard-title {\n	font-size: 0.95em;\n	font-weight: bold;\n	color: #ffe08a;\n}\n.fairy-post-scratchcard-meta {\n	margin-top: 0.0625rem;\n	font-size: 0.82em;\n	color: #aaa;\n}\n.fairy-post-scratchcard-button {\n	flex: 0 0 auto;\n	height: 0.875rem;\n	padding: 0 0.34375rem;\n	border: 0.03125rem solid #c9a84a;\n	border-radius: 0.125rem;\n	background: #8a6d2f;\n	color: #fff;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n.fairy-post-scratchcard-button:hover:not(:disabled) {\n	background: #a3833b;\n}\n.fairy-post-scratchcard-button:disabled {\n	opacity: 0.6;\n	cursor: default;\n}\n.fairy-post-scratchcard-note {\n	margin-top: 0.125rem;\n	font-size: 0.82em;\n	color: #ffe0a0;\n}\n.fairy-post-scratchcard-note[hidden] {\n	display: none !important;\n}";

  // src/ui/styles/cache.css
  var cache_default = '#fairy-post-cache-modal {\n	position: fixed;\n	inset: 0;\n	z-index: 200000;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	background: rgba(0, 0, 0, 0.55);\n}\n#fairy-post-cache-modal[hidden] {\n	display: none !important;\n}\n#fairy-post-cache-modal .fairy-post-cache-box {\n	width: 11.875rem;\n	max-width: calc(100vw - 0.9375rem);\n	padding: 0.5rem;\n	background: #2b2b34;\n	border: 0.03125rem solid #666;\n	border-radius: 0.25rem;\n	box-shadow: 0 0.375rem 1.125rem rgba(0, 0, 0, 0.7);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n}\n#fairy-post-cache-modal .fairy-post-cache-title {\n	font-size: 0.4375rem;\n	font-weight: bold;\n	color: #fff;\n	margin-bottom: 0.25rem;\n}\n#fairy-post-cache-modal .fairy-post-cache-message {\n	font-size: 0.40625rem;\n	line-height: 1.5;\n	color: #ccc;\n}\n#fairy-post-cache-modal .fairy-post-cache-actions {\n	display: flex;\n	justify-content: flex-end;\n	gap: 0.25rem;\n	margin-top: 0.5rem;\n}\n#fairy-post-cache-modal .fairy-post-cache-actions button {\n	height: 0.9375rem;\n	padding: 0 0.4375rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-cache-modal .fairy-post-cache-actions button:hover {\n	background: #4a4a58;\n}\n#fairy-post-cache-modal .fairy-post-cache-actions button[data-cache-action="confirm"] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}';

  // src/ui/styles/presence.css
  var presence_default = "#fairy-post-peer-tooltip {\n	position: fixed;\n	z-index: 200000;\n	pointer-events: none;\n	padding: 0.0625rem 0.1875rem;\n	border-radius: 0.09375rem;\n	background: rgba(0, 0, 0, 0.85);\n	color: #fff;\n	border: 0.03125rem solid rgba(255, 255, 255, 0.45);\n	font: 0.375rem/1.3 Arial, Helvetica, sans-serif;\n	white-space: nowrap;\n	box-shadow: 0 0.0625rem 0.1875rem rgba(0, 0, 0, 0.4);\n}\n#fairy-post-peer-tooltip[hidden] {\n	display: none !important;\n}\n.fairy-post-peer-tooltip-warning {\n	margin-top: 0.0625rem;\n	color: #ff6b6b;\n	font-weight: bold;\n}";

  // src/ui/styles/share.css
  var share_default = "#fairy-post-share-toast {\n	position: fixed;\n	z-index: 300000;\n	padding: 0.15625rem 0.28125rem;\n	border-radius: 0.125rem;\n	background: rgba(0, 0, 0, 0.82);\n	color: #fff;\n	font: 0.375rem/1.3 Arial, Helvetica, sans-serif;\n	white-space: nowrap;\n	pointer-events: none;\n	box-shadow: 0 0.0625rem 0.25rem rgba(0, 0, 0, 0.45);\n}\n#fairy-post-share-toast[hidden] {\n	display: none !important;\n}\n.fairy-post-share-menu {\n	position: fixed;\n	z-index: 300001;\n	display: flex;\n	flex-direction: column;\n	gap: 0.0625rem;\n	min-width: 5.625rem;\n	max-width: calc(100vw - 0.5rem);\n	padding: 0.125rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.1875rem;\n	background: #2b2b34;\n	box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.55);\n	box-sizing: border-box;\n}\n.fairy-post-share-menu[hidden] {\n	display: none !important;\n}\n.fairy-post-share-menu button {\n	display: flex;\n	align-items: center;\n	width: 100%;\n	padding: 0.21875rem 0.3125rem;\n	border: 0.03125rem solid transparent;\n	border-radius: 0.125rem;\n	background: transparent;\n	color: #eee;\n	text-align: left;\n	cursor: pointer;\n	font: 0.375rem/1.2 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n.fairy-post-share-menu button:hover {\n	background: #3d3d4a;\n	border-color: #555;\n}";

  // src/ui/styles/more.css
  var more_default = ".fairy-post-more-menu {\n	position: fixed;\n	z-index: 300001;\n	display: flex;\n	flex-direction: column;\n	gap: 0.0625rem;\n	min-width: 4.6875rem;\n	max-width: calc(100vw - 0.5rem);\n	padding: 0.125rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.1875rem;\n	background: #2b2b34;\n	box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.55);\n	box-sizing: border-box;\n}\n.fairy-post-more-menu[hidden] {\n	display: none !important;\n}\n.fairy-post-more-menu button {\n	display: flex;\n	align-items: center;\n	width: 100%;\n	padding: 0.21875rem 0.3125rem;\n	border: 0.03125rem solid transparent;\n	border-radius: 0.125rem;\n	background: transparent;\n	color: #eee;\n	text-align: left;\n	cursor: pointer;\n	font: 0.375rem/1.2 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n.fairy-post-more-menu button:hover {\n	background: #3d3d4a;\n	border-color: #555;\n}\n";

  // src/ui/styles/transfer.css
  var transfer_default = ".fairy-post-failure-row {\n	display: flex;\n	align-items: center;\n	gap: 0.25rem;\n	max-width: 100%;\n}\n.fairy-post-failure-text {\n	flex: 1 1 auto;\n	color: #ff8a80;\n	font-size: 0.95em;\n}\n.fairy-post-failure-btn {\n	flex: 0 0 auto;\n	margin-left: auto;\n	padding: 0.09375rem 0.28125rem;\n	border: 0.03125rem solid #a33;\n	border-radius: 0.125rem;\n	background: #3a2525;\n	color: #ffd6d6;\n	cursor: pointer;\n	font: 0.375rem/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-failure-btn:hover {\n	background: #553030;\n}\n.fairy-post-failure-btn:disabled {\n	opacity: 0.55;\n	cursor: default;\n}";

  // src/ui/styles/doodle-placement.css
  var doodle_placement_default = '#fairy-post-placement-bar {\n	display: flex;\n	align-items: center;\n	gap: 0.25rem;\n	width: 100%;\n	height: 1.375rem;\n	padding: 0 0.3125rem;\n	margin-top: 0.25rem;\n	background: #2b2b34;\n	color: #ddd;\n	box-sizing: border-box;\n	border: 0.03125rem solid #555;\n	border-radius: 0.1875rem;\n	box-shadow: 0 0.1875rem 0.625rem rgba(0, 0, 0, 0.45);\n}\n#fairy-post-placement-bar button {\n	height: 0.875rem;\n	padding: 0 0.3125rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-placement-bar button:hover {\n	background: #4a4a58;\n}\n#fairy-post-placement-bar button[data-place-action="confirm"] {\n	margin-left: auto;\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-placement-bar button[data-place-action="confirm"]:hover {\n	background: #4f7df5;\n}\n#fairy-post-placement-bar button[hidden] {\n	display: none !important;\n}\n#fairy-post-placement-step {\n	color: #bbb;\n	font-size: 0.375rem;\n	white-space: nowrap;\n}\n.fairy-post-swatch {\n	display: inline-block;\n	width: 0.46875rem;\n	height: 0.46875rem;\n	border-radius: 50%;\n	background: #000;\n	border: 0.0625rem solid #fff;\n	box-sizing: border-box;\n}\n.fairy-post-size-line {\n	display: inline-block;\n	width: 0.75rem;\n	background: #ddd;\n	border-radius: 0.0625rem;\n	flex: 0 0 auto;\n}\n\n.fairy-post-menu {\n	position: absolute;\n	left: 0;\n	bottom: calc(100% + 0.1875rem);\n	z-index: 20;\n	display: flex;\n	flex-direction: column;\n	gap: 0.125rem;\n	min-width: 2.75rem;\n	padding: 0.1875rem;\n	background: #2b2b34;\n	border: 0.03125rem solid #666;\n	border-radius: 0.1875rem;\n	box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.55);\n	box-sizing: border-box;\n}\n#fairy-post-toolbar .fairy-post-menu[hidden] {\n	display: none !important;\n}\n#fairy-post-toolbar .fairy-post-menu button {\n	display: flex;\n	align-items: center;\n	justify-content: flex-start;\n	gap: 0.25rem;\n	width: 100%;\n	height: 0.9375rem;\n	padding: 0 0.25rem;\n	border: 0.03125rem solid transparent;\n	border-radius: 0.125rem;\n	background: transparent;\n	color: #eee;\n	text-align: left;\n}\n#fairy-post-toolbar .fairy-post-menu button:hover {\n	background: #3d3d4a;\n	border-color: #555;\n}\n#fairy-post-toolbar .fairy-post-menu button.is-active {\n	background: #3d6df0;\n	border-color: #7a9cff;\n}\n#fairy-post-toolbar .fairy-post-menu[data-menu-panel="image"] {\n	left: auto;\n	right: 0;\n	min-width: 9.375rem;\n}\n#fairy-post-toolbar .fairy-post-image-url {\n	display: flex;\n	align-items: center;\n	gap: 0.15625rem;\n}\n#fairy-post-toolbar .fairy-post-image-url[hidden] {\n	display: none !important;\n}\n#fairy-post-toolbar .fairy-post-image-url input {\n	flex: 1 1 auto;\n	min-width: 0;\n	height: 0.875rem;\n	padding: 0 0.21875rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #222229;\n	color: #eee;\n	font: 0.34375rem/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n#fairy-post-toolbar .fairy-post-image-url input::placeholder {\n	color: #888;\n}\n#fairy-post-toolbar .fairy-post-image-url button {\n	flex: 0 0 auto;\n	width: auto;\n	padding: 0 0.3125rem;\n}\n#fairy-post-toolbar .fairy-post-menu[data-menu-panel="color"] {\n	display: grid;\n	grid-template-columns: repeat(4, 0.9375rem);\n	gap: 0.1875rem;\n	min-width: 0;\n}\n#fairy-post-toolbar .fairy-post-menu[data-menu-panel="color"][hidden] {\n	display: none !important;\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-color-option {\n	width: 0.9375rem;\n	height: 0.9375rem;\n	padding: 0;\n	border: 0.0625rem solid #ddd;\n	border-radius: 50%;\n	background: var(--swatch, #000);\n	box-sizing: border-box;\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-color-option:hover {\n	border-color: #fff;\n	transform: scale(1.08);\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-color-option.is-active {\n	border-color: #fff;\n	box-shadow: 0 0 0 0.0625rem #3d6df0;\n}\n';

  // src/ui/styles/toolbar.css
  var toolbar_default = "#fairy-post-v2-toolbar {\n	display: flex;\n	align-items: center;\n	gap: 0.25rem;\n	width: 100%;\n	height: 1.1875rem;\n	padding: 0.0625rem 0.125rem;\n	box-sizing: border-box;\n	background: #fff;\n	border: none;\n	color: #111;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	overflow-x: auto;\n	overflow-y: hidden;\n	pointer-events: auto;\n	z-index: 5;\n}\n#fairy-post-v2-toolbar[hidden] {\n	display: none !important;\n}\n#fairy-post-v2-toolbar button {\n	display: inline-flex;\n	align-items: center;\n	justify-content: center;\n	flex: 0 0 auto;\n	width: 1.0625rem;\n	height: 1.0625rem;\n	padding: 0;\n	border: none;\n	border-radius: 0;\n	background: transparent;\n	color: #111;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	white-space: nowrap;\n}\n#fairy-post-v2-toolbar button:hover {\n	background: #eee;\n}\n#fairy-post-v2-toolbar button.is-active {\n	background: #e5e5e5;\n	color: #111;\n}\n#fairy-post-v2-toolbar button svg {\n	width: 0.9375rem;\n	height: 0.9375rem;\n	stroke: currentColor;\n	stroke-width: 1.7;\n	stroke-linecap: round;\n	stroke-linejoin: round;\n	pointer-events: none;\n}\n\n#fairy-post-v2-toolbar button {\n	position: relative;\n}\n#fairy-post-v2-toolbar button[hidden] {\n	display: none !important;\n}\n";

  // src/ui/styles/gift.css
  var gift_default = ".fairy-post-gift-badge {\n	position: absolute;\n	top: 0;\n	right: 0;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	min-width: 0.46875rem;\n	height: 0.46875rem;\n	padding: 0 0.09375rem;\n	box-sizing: border-box;\n	border-radius: 0.25rem;\n	background: #d32f2f;\n	color: #fff;\n	font: bold 0.28125rem/1 Arial, Helvetica, sans-serif;\n	pointer-events: none;\n	z-index: 2;\n}\n.fairy-post-gift-badge[hidden] {\n	display: none !important;\n}\n\n#fairy-post-gift-panel,\n#fairy-post-received-gift-panel {\n	position: fixed;\n	left: 0.25rem;\n	top: auto;\n	bottom: 4.6875rem;\n	transform: none;\n	width: 17.5rem;\n	max-width: calc(100vw - 0.5rem);\n	max-height: calc(100vh - 1rem);\n	padding: 0.3125rem;\n	box-sizing: border-box;\n	display: flex;\n	flex-direction: column;\n	gap: 0.3125rem;\n	background: #fff;\n	border: 0.03125rem solid #111;\n	border-radius: 0;\n	box-shadow: 0 0.25rem 0.875rem rgba(0, 0, 0, 0.35);\n	color: #111;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100010;\n	overflow-x: hidden;\n	overflow-y: auto;\n}\n#fairy-post-gift-panel[hidden],\n#fairy-post-received-gift-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-received-gift-panel {\n	width: 9.375rem;\n	padding: 0.25rem;\n	gap: 0.25rem;\n}\n.fairy-post-gift-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	font-size: 0.4375rem;\n	font-weight: bold;\n	color: #111;\n}\n.fairy-post-gift-header button {\n	width: 0.8125rem;\n	height: 0.75rem;\n	padding: 0;\n	border: 0.03125rem solid #111;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font-size: 0.5rem;\n	line-height: 1;\n}\n.fairy-post-gift-columns {\n	display: flex;\n	gap: 0.375rem;\n	justify-content: center;\n	align-items: flex-start;\n}\n.fairy-post-gift-column {\n	flex: 1 1 0;\n	min-width: 0;\n	display: flex;\n	flex-direction: column;\n	align-items: center;\n	gap: 0.1875rem;\n}\n.fairy-post-gift-column .fairy-post-gift-buttons {\n	flex-wrap: wrap;\n}\n.fairy-post-gift-preview-block {\n	display: flex;\n	flex-direction: column;\n	gap: 0.15625rem;\n	align-items: center;\n}\n.fairy-post-gift-preview-title {\n	font-size: 0.34375rem;\n	font-weight: bold;\n	color: #111;\n}\n.fairy-post-gift-preview {\n	width: 5.3125rem;\n	height: 3.8125rem;\n	padding: 0.1875rem;\n	box-sizing: border-box;\n	display: flex;\n	flex-direction: column;\n	align-items: center;\n	justify-content: center;\n	gap: 0.125rem;\n	background: #fff;\n	border: 0.03125rem solid #111;\n	color: #111;\n	overflow: hidden;\n}\n.fairy-post-gift-preview-icon {\n	width: 2.375rem;\n	height: 2.375rem;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	background: #fff;\n	color: #111;\n	overflow: hidden;\n}\n.fairy-post-gift-preview-icon canvas,\n.fairy-post-gift-preview-icon img {\n	width: 2.375rem;\n	height: 2.375rem;\n	object-fit: contain;\n}\n.fairy-post-gift-preview-icon canvas {\n	position: static;\n	top: auto;\n	bottom: auto;\n	left: auto;\n	right: auto;\n	margin: 0;\n}\n.fairy-post-gift-preview-icon.is-empty {\n	font-size: 0.34375rem;\n	color: #888;\n	background: transparent;\n	border: 0;\n	text-align: center;\n	white-space: nowrap;\n}\n.fairy-post-gift-target-icon svg {\n	width: 1.6875rem;\n	height: 1.6875rem;\n}\n.fairy-post-gift-preview-name {\n	width: 100%;\n	text-align: center;\n	font-size: 0.34375rem;\n	font-weight: bold;\n	color: #111;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-gift-buttons {\n	display: flex;\n	gap: 0.25rem;\n	justify-content: center;\n}\n.fairy-post-gift-buttons button,\n.fairy-post-gift-send {\n	height: 0.9375rem;\n	padding: 0 0.375rem;\n	border: 0.03125rem solid #111;\n	border-radius: 0;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-gift-buttons button:hover {\n	background: #eee;\n}\n.fairy-post-gift-send {\n	align-self: flex-end;\n	background: #111;\n	color: #fff;\n	font-weight: bold;\n}\n.fairy-post-gift-send:hover {\n	background: #333;\n}\n.fairy-post-gift-send:disabled,\n.fairy-post-gift-buttons button:disabled {\n	opacity: 0.55;\n	cursor: default;\n}\n.fairy-post-gift-status {\n	min-height: 0.46875rem;\n	font-size: 0.34375rem;\n	color: #555;\n	text-align: center;\n}\n.fairy-post-gift-status.is-error {\n	color: #a00000;\n}\n.fairy-post-gift-status[hidden] {\n	display: none !important;\n}\n\n.fairy-post-received-gift-list {\n	display: flex;\n	flex-direction: column;\n	gap: 0.25rem;\n	flex: 1 1 auto;\n	min-height: 0;\n	overflow-y: auto;\n}\n.fairy-post-received-gift-row {\n	display: flex;\n	align-items: center;\n	gap: 0.0625rem;\n	padding: 0;\n	border: 0;\n	background: transparent;\n}\n.fairy-post-received-gift-preview {\n	flex: 0 0 auto;\n}\n.fairy-post-received-gift-main {\n	display: flex;\n	flex-direction: column;\n	align-items: center;\n	flex: 0 0 6.125rem;\n	width: 6.125rem;\n	max-width: 6.125rem;\n	min-width: 0;\n	gap: 0.09375rem;\n}\n.fairy-post-received-gift-main .fairy-post-received-gift-sender {\n	width: 100%;\n	max-width: 100%;\n	text-align: center;\n	line-height: 1.2;\n}\n.fairy-post-received-gift-preview .fairy-post-gift-preview {\n	width: 3.5rem;\n	height: 2.6875rem;\n}\n.fairy-post-received-gift-preview .fairy-post-gift-preview-icon,\n.fairy-post-received-gift-preview .fairy-post-gift-preview-icon canvas,\n.fairy-post-received-gift-preview .fairy-post-gift-preview-icon img {\n	width: 1.625rem;\n	height: 1.625rem;\n}\n.fairy-post-received-gift-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-received-gift-sender {\n	font-size: 0.375rem;\n	font-weight: bold;\n	color: #111;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-received-gift-kind {\n	margin-top: 0.09375rem;\n	font-size: 0.34375rem;\n	color: #555;\n}\n.fairy-post-received-gift-actions {\n	display: flex;\n	flex-direction: column;\n	flex: 0 0 auto;\n	gap: 0.125rem;\n}\n.fairy-post-received-gift-actions button {\n	width: 1.5rem;\n	min-width: 0;\n	padding: 0 0.0625rem 0 0.125rem;\n	height: 0.875rem;\n	border: 0.03125rem solid #111;\n	border-radius: 0;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-received-gift-actions button[data-gift-accept] {\n	background: #111;\n	color: #fff;\n}\n.fairy-post-received-gift-actions button:hover {\n	background: #eee;\n	color: #111;\n}\n.fairy-post-received-gift-empty {\n	padding: 0.75rem 0;\n	text-align: center;\n	font-size: 0.375rem;\n	color: #666;\n}\n.fairy-post-received-gift-empty[hidden] {\n	display: none !important;\n}\n\n#fairy-post-gift-picker {\n	position: fixed;\n	left: 0.25rem;\n	top: auto;\n	bottom: 4.6875rem;\n	width: 19.375rem;\n	max-width: calc(100vw - 0.5rem);\n	max-height: calc(100vh - 1rem);\n	z-index: 100020;\n	pointer-events: none;\n}\n#fairy-post-gift-picker[hidden] {\n	display: none !important;\n}\n.fairy-post-gift-picker-sheet {\n	position: relative;\n	width: 100%;\n	max-height: 100%;\n	display: flex;\n	flex-direction: column;\n	background: #fff;\n	border: 0.03125rem solid #111;\n	box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.3);\n	transform: translateY(0.5625rem);\n	opacity: 0;\n	transition: transform 0.16s ease, opacity 0.16s ease;\n	pointer-events: auto;\n}\n#fairy-post-gift-picker.is-open .fairy-post-gift-picker-sheet {\n	transform: translateY(0);\n	opacity: 1;\n}\n#fairy-post-gift-picker.is-grid .fairy-post-gift-picker-sheet {\n	height: 100%;\n}\n#fairy-post-gift-picker.is-character {\n	width: calc(11em + 1rem);\n	font-size: 0.375rem;\n	--fairy-post-gift-picker-row-height: 1.34375rem;\n}\n#fairy-post-gift-picker.is-list {\n	--fairy-post-gift-picker-row-height: 1.40625rem;\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-row {\n	padding: 0.1875rem;\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-row,\n#fairy-post-gift-picker.is-list .fairy-post-gift-picker-row {\n	box-sizing: border-box;\n	height: var(--fairy-post-gift-picker-row-height);\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-label {\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-detail {\n	display: block;\n	margin-top: 0.0625rem;\n	font-size: 0.3125rem;\n	color: #888;\n}\n.fairy-post-gift-picker-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	padding: 0.25rem 0.3125rem;\n	border-bottom: 0.03125rem solid #111;\n	font-size: 0.40625rem;\n	font-weight: bold;\n	color: #111;\n}\n.fairy-post-gift-picker-header button {\n	width: 0.8125rem;\n	height: 0.75rem;\n	padding: 0;\n	border: 0.03125rem solid #111;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font-size: 0.5rem;\n	line-height: 1;\n}\n.fairy-post-gift-picker-list {\n	flex: 1 1 auto;\n	min-height: 0;\n	overflow-y: auto;\n	padding: 0.1875rem;\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-list {\n	box-sizing: border-box;\n	max-height: calc(var(--fairy-post-gift-picker-row-height) * 5 + 0.375rem);\n}\n#fairy-post-gift-picker.is-list .fairy-post-gift-picker-list {\n	box-sizing: border-box;\n	max-height: calc(var(--fairy-post-gift-picker-row-height) * 5 + 0.375rem);\n}\n.fairy-post-gift-picker-list.is-grid {\n	display: grid;\n	grid-template-columns: repeat(4, minmax(0, 1fr));\n	gap: 0.25rem;\n	align-content: start;\n}\n.fairy-post-gift-picker-list.is-grid .fairy-post-gift-picker-empty {\n	grid-column: 1 / -1;\n}\n.fairy-post-gift-picker-cell {\n	min-width: 0;\n	padding: 0;\n	border: 0;\n	background: transparent;\n	cursor: pointer;\n}\n.fairy-post-gift-picker-cell:hover .fairy-post-gift-preview {\n	border-color: #555;\n	background: #f4f4f4;\n}\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview {\n	width: 100%;\n}\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview .fairy-post-gift-preview {\n	width: 100%;\n	height: 3.8125rem;\n}\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview .fairy-post-gift-preview-icon,\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview .fairy-post-gift-preview-icon canvas,\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview .fairy-post-gift-preview-icon img {\n	width: 2rem;\n	height: 2rem;\n}\n.fairy-post-gift-picker-row {\n	width: 100%;\n	display: flex;\n	align-items: center;\n	gap: 0.3125rem;\n	padding: 0.1875rem;\n	border: 0.03125rem solid transparent;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	text-align: left;\n	font: 0.375rem/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-gift-picker-row:hover {\n	border-color: #111;\n	background: #f2f2f2;\n}\n.fairy-post-gift-picker-preview {\n	flex: 0 0 auto;\n}\n.fairy-post-gift-picker-preview .fairy-post-gift-preview {\n	width: 3.5rem;\n	height: 2.5625rem;\n}\n.fairy-post-gift-picker-preview .fairy-post-gift-preview-icon,\n.fairy-post-gift-picker-preview .fairy-post-gift-preview-icon canvas,\n.fairy-post-gift-picker-preview .fairy-post-gift-preview-icon img {\n	width: 1.5rem;\n	height: 1.5rem;\n}\n.fairy-post-gift-picker-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-gift-picker-label {\n	font-size: 0.375rem;\n	font-weight: bold;\n	color: #111;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-gift-picker-detail {\n	margin-top: 0.09375rem;\n	font-size: 0.34375rem;\n	color: #555;\n}\n.fairy-post-gift-picker-empty {\n	padding: 0.875rem 0;\n	text-align: center;\n	color: #666;\n	font-size: 0.375rem;\n}\n\n#fairy-post-gift-confirm {\n	position: fixed;\n	inset: 0;\n	z-index: 100030;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	background: rgba(0, 0, 0, 0.35);\n}\n#fairy-post-gift-confirm[hidden] {\n	display: none !important;\n}\n.fairy-post-gift-confirm-box {\n	width: 11.25rem;\n	max-width: calc(100vw - 0.75rem);\n	padding: 0.4375rem;\n	box-sizing: border-box;\n	background: #fff;\n	border: 0.03125rem solid #111;\n	box-shadow: 0 0.25rem 0.875rem rgba(0, 0, 0, 0.35);\n	color: #111;\n	font: 0.375rem/1.4 Arial, Helvetica, sans-serif;\n}\n.fairy-post-gift-confirm-title {\n	font-size: 0.4375rem;\n	font-weight: bold;\n	margin-bottom: 0.25rem;\n}\n.fairy-post-gift-confirm-message {\n	color: #333;\n}\n.fairy-post-gift-confirm-actions {\n	display: flex;\n	justify-content: flex-end;\n	gap: 0.25rem;\n	margin-top: 0.4375rem;\n}\n.fairy-post-gift-confirm-actions button {\n	height: 0.875rem;\n	padding: 0 0.375rem;\n	border: 0.03125rem solid #111;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-gift-confirm-actions button[data-gift-confirm-ok] {\n	background: #111;\n	color: #fff;\n}\n\n#fairy-post-gift-panel.fairy-post-gift-floating,\n#fairy-post-received-gift-panel.fairy-post-gift-floating {\n	background: #2b2b34;\n	border-color: #555;\n	border-radius: 0.25rem;\n	color: #ddd;\n	box-shadow: 0 0.3125rem 0.9375rem rgba(0, 0, 0, 0.6);\n}\n.fairy-post-gift-floating .fairy-post-gift-header {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-header button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 0.125rem;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview-title {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview {\n	background: #222229;\n	border-color: #444;\n	border-radius: 0.15625rem;\n	color: #ddd;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview-icon {\n	background: transparent;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview-icon.is-empty {\n	color: #aaa;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview-name {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-buttons button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 0.125rem;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-gift-buttons button:hover {\n	background: #4a4a58;\n}\n.fairy-post-gift-floating .fairy-post-gift-send {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	border-radius: 0.125rem;\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-send:hover {\n	background: #4f7df5;\n}\n.fairy-post-gift-floating .fairy-post-gift-status {\n	color: #aaa;\n}\n.fairy-post-gift-floating .fairy-post-gift-status.is-error {\n	color: #ffb3b3;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-row {\n	background: transparent;\n	border-color: transparent;\n	border-radius: 0;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-sender {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-kind,\n.fairy-post-gift-floating .fairy-post-received-gift-empty {\n	color: #aaa;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-actions button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 0.125rem;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-actions button:hover {\n	background: #4a4a58;\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-actions button[data-gift-accept] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-actions button[data-gift-accept]:hover {\n	background: #4f7df5;\n}\n\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-sheet {\n	background: #2b2b34;\n	border-color: #555;\n	border-radius: 0.25rem 0.25rem 0 0;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-header {\n	border-bottom-color: #555;\n	color: #fff;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-header button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 0.125rem;\n	color: #eee;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-row {\n	background: #2b2b34;\n	color: #ddd;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-row:hover {\n	background: #3a3a45;\n	border-color: #666;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-cell:hover .fairy-post-gift-preview {\n	background: #3a3a45;\n	border-color: #666;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-label {\n	color: #fff;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-detail,\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-empty {\n	color: #aaa;\n}\n\n#fairy-post-gift-confirm.fairy-post-gift-floating .fairy-post-gift-confirm-box {\n	background: #2b2b34;\n	border-color: #555;\n	border-radius: 0.25rem;\n	color: #ddd;\n	box-shadow: 0 0.3125rem 0.9375rem rgba(0, 0, 0, 0.6);\n}\n.fairy-post-gift-floating .fairy-post-gift-confirm-title {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-confirm-message {\n	color: #ddd;\n}\n.fairy-post-gift-floating .fairy-post-gift-confirm-actions button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 0.125rem;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-gift-confirm-actions button[data-gift-confirm-ok] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	color: #fff;\n}\n";

  // src/ui/styles/emoji.css
  var emoji_default = "#fairy-post-emoji-panel {\n	position: fixed;\n	left: 0.25rem;\n	top: auto;\n	bottom: 4.6875rem;\n	width: 17rem;\n	max-width: calc(100vw - 0.5rem);\n	max-height: calc(100vh - 1rem);\n	padding: 0.1875rem;\n	box-sizing: border-box;\n	background: #2b2b34;\n	border: 0.03125rem solid #555;\n	border-radius: 0.25rem;\n	box-shadow: 0 0.3125rem 0.9375rem rgba(0, 0, 0, 0.6);\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100010;\n	display: flex;\n	flex-direction: column;\n	overflow: hidden;\n}\n#fairy-post-emoji-panel[hidden] {\n	display: none !important;\n}\n.fairy-post-emoji-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	gap: 0.25rem;\n	padding: 0.0625rem 0.125rem 0.1875rem;\n	font-size: 0.40625rem;\n	font-weight: bold;\n	color: #fff;\n}\n.fairy-post-emoji-header > span:first-child {\n	flex: 0 0 auto;\n}\n.fairy-post-emoji-status {\n	flex: 1 1 auto;\n	min-width: 0;\n	overflow: hidden;\n	text-align: right;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n	font-size: 0.3125rem;\n	font-weight: normal;\n	color: #aaa;\n}\n.fairy-post-emoji-status[hidden] {\n	display: none !important;\n}\n.fairy-post-emoji-header button {\n	flex: 0 0 auto;\n	margin-left: auto;\n	width: 0.8125rem;\n	height: 0.75rem;\n	padding: 0;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font-size: 0.5rem;\n	line-height: 1;\n}\n#fairy-post-emoji-grid {\n	display: grid;\n	grid-template-columns: repeat(4, 3.75rem);\n	gap: 0.25rem;\n	flex: 1 1 auto;\n	min-height: 0;\n	max-height: 11.75rem;\n	overflow-x: hidden;\n	overflow-y: auto;\n	padding: 0 0.0625rem 0.0625rem;\n}\n.fairy-post-emoji-cell {\n	width: 3.75rem;\n	height: 3.75rem;\n	padding: 0;\n	box-sizing: border-box;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #222229;\n	color: #aaa;\n	cursor: pointer;\n	overflow: hidden;\n	font: 0.3125rem/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-emoji-cell:hover {\n	border-color: #7a9cff;\n	background: #30303a;\n}\n.fairy-post-emoji-cell img {\n	display: block;\n	max-width: 100%;\n	max-height: 100%;\n	width: auto;\n	height: auto;\n	object-fit: contain;\n	pointer-events: none;\n}\n.fairy-post-emoji-cell.is-error {\n	padding: 0.1875rem;\n	word-break: break-all;\n	text-align: center;\n}\n.fairy-post-emoji-footer {\n	display: flex;\n	align-items: center;\n	justify-content: flex-start;\n	gap: 0.25rem;\n	flex: 0 0 auto;\n	min-width: 0;\n	margin-top: 0.125rem;\n	padding: 0.1875rem 0.125rem 0.0625rem;\n	border-top: 0.03125rem solid #41414b;\n}\n.fairy-post-emoji-hint {\n	min-width: 0;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n	color: #aaa;\n	font-size: 0.3125rem;\n	line-height: 1.2;\n}\n.fairy-post-emoji-footer button {\n	flex: 0 0 auto;\n	padding: 0.125rem 0.3125rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font-size: 0.375rem;\n	line-height: 1.2;\n}\n.fairy-post-emoji-footer button:hover {\n	border-color: #7a9cff;\n	background: #454552;\n}\n.fairy-post-emoji-local-status {\n	margin-left: auto;\n	min-width: 0;\n	overflow: hidden;\n	text-align: right;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n	color: #ff8a8a;\n	font-size: 0.3125rem;\n}\n.fairy-post-emoji-local-status[hidden] {\n	display: none !important;\n}\n";

  // src/ui/styles/bubble.css
  var bubble_default = '#fairy-post-bubble-panel {\n	position: fixed;\n	left: 0.25rem;\n	top: auto;\n	bottom: 4.6875rem;\n	width: 20.875rem;\n	max-width: calc(100vw - 0.5rem);\n	max-height: calc(100vh - 1rem);\n	padding: 0.25rem;\n	box-sizing: border-box;\n	background: #2b2b34;\n	border: 0.03125rem solid #555;\n	border-radius: 0.25rem;\n	box-shadow: 0 0.3125rem 0.9375rem rgba(0, 0, 0, 0.6);\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100010;\n	overflow: auto;\n}\n#fairy-post-bubble-panel[hidden] {\n	display: none !important;\n}\n.fairy-post-bubble-content {\n	display: flex;\n	flex-wrap: nowrap;\n	align-items: flex-start;\n	justify-content: flex-start;\n	gap: 0.3125rem;\n}\n.fairy-post-bubble-column {\n	display: flex;\n	flex-direction: column;\n	gap: 0.1875rem;\n	flex: 0 0 auto;\n}\n.fairy-post-bubble-title {\n	height: 0.5rem;\n	line-height: 0.5rem;\n	font-size: 0.375rem;\n	font-weight: bold;\n	color: #cfd6e6;\n	text-align: left;\n}\n.fairy-post-bubble-board {\n	position: relative;\n	width: 8rem;\n	height: 8rem;\n	flex: 0 0 auto;\n	isolation: isolate;\n}\n#fairy-post-bubble-canvas {\n	display: block;\n	position: static;\n	top: auto;\n	right: auto;\n	bottom: auto;\n	left: auto;\n	margin: 0;\n	transform: none;\n	width: 8rem;\n	height: 8rem;\n	background-color: #e8e8e8;\n	background-image:\n		linear-gradient(45deg, #c8c8c8 25%, transparent 25%, transparent 75%, #c8c8c8 75%),\n		linear-gradient(45deg, #c8c8c8 25%, transparent 25%, transparent 75%, #c8c8c8 75%);\n	background-size: 0.5rem 0.5rem;\n	background-position: 0 0, 0.25rem 0.25rem;\n	cursor: crosshair;\n	touch-action: none;\n	border-radius: 0.1875rem;\n	box-shadow: 0 0 0 0.03125rem #666;\n}\n.fairy-post-bubble-guide {\n	position: absolute;\n	left: 0;\n	top: 0;\n	display: block;\n	width: 8rem;\n	height: 8rem;\n	box-sizing: border-box;\n	pointer-events: none;\n	z-index: 10;\n	overflow: visible;\n}\n.fairy-post-bubble-guide path {\n	fill: rgba(61, 109, 240, 0.1);\n	stroke: #3d6df0;\n	stroke-width: 2;\n	stroke-dasharray: 6 4;\n	stroke-linejoin: round;\n	vector-effect: non-scaling-stroke;\n}\n.fairy-post-bubble-panel.is-placing .fairy-post-bubble-guide {\n	z-index: 25;\n}\n#fairy-post-bubble-preview {\n	display: block;\n	position: static;\n	top: auto;\n	right: auto;\n	bottom: auto;\n	left: auto;\n	margin: 0;\n	transform: none;\n	width: 8rem;\n	height: 8rem;\n	flex: 0 0 auto;\n	background-color: transparent;\n	border-radius: 0.1875rem;\n	box-sizing: border-box;\n}\n#fairy-post-bubble-preview[hidden] {\n	display: none !important;\n}\n.fairy-post-bubble-preview-slot {\n	position: relative;\n	width: 8rem;\n	height: 8rem;\n	flex: 0 0 auto;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	overflow: hidden;\n	background: #1b1b21;\n	border-radius: 0.1875rem;\n	box-shadow: 0 0 0 0.03125rem #666;\n	color: #888;\n	font-size: 0.4375rem;\n}\n.fairy-post-bubble-actions {\n	display: flex;\n	flex-direction: column;\n	gap: 0.1875rem;\n	width: 3.625rem;\n	flex: 0 0 auto;\n	margin-top: 0.6875rem;\n}\n.fairy-post-bubble-settings-box {\n	display: flex;\n	flex-direction: column;\n	gap: 0.1875rem;\n	width: 100%;\n	padding: 0.1875rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.15625rem;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-settings-box .fairy-post-bubble-settings {\n	margin-top: 0;\n}\n.fairy-post-bubble-actions button {\n	height: 1rem;\n	padding: 0 0.1875rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-bubble-actions button:hover {\n	background: #4a4a58;\n}\n.fairy-post-bubble-actions button:disabled {\n	opacity: 0.45;\n	cursor: not-allowed;\n}\n.fairy-post-bubble-actions button.fairy-post-bubble-delete {\n	background: #a83232;\n	border-color: #d14a4a;\n	color: #fff;\n}\n.fairy-post-bubble-actions button.fairy-post-bubble-delete:hover {\n	background: #c0392b;\n}\n.fairy-post-bubble-delete-row {\n	display: grid;\n	grid-template-columns: 1fr 1fr;\n	gap: 0.1875rem;\n	width: 100%;\n}\n.fairy-post-bubble-delete-row button {\n	padding: 0 0.0625rem;\n	font-size: 0.34375rem;\n	font-weight: bold;\n	white-space: nowrap;\n}\n.fairy-post-bubble-actions button[data-bubble-action="confirm-settings"] {\n	align-self: flex-start;\n	width: 2.875rem;\n	height: 0.875rem;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-settings {\n	display: flex;\n	flex-direction: column;\n	gap: 0.125rem;\n	margin-top: 0.0625rem;\n}\n.fairy-post-bubble-setting-title {\n	margin-top: 0.125rem;\n	color: #cfd6e6;\n	font-size: 0.34375rem;\n	font-weight: bold;\n	line-height: 0.4375rem;\n}\n.fairy-post-bubble-setting-row {\n	display: flex;\n	align-items: center;\n	gap: 0.125rem;\n	color: #cfd6e6;\n	font-size: 0.34375rem;\n	line-height: 0.75rem;\n}\n.fairy-post-bubble-setting-row > span:first-child {\n	width: 0.3125rem;\n	flex: 0 0 0.3125rem;\n}\n.fairy-post-bubble-setting-row input {\n	width: 1.875rem;\n	height: 0.75rem;\n	padding: 0 0.125rem;\n	box-sizing: border-box;\n	background: #1e1e25;\n	border: 0.03125rem solid #555;\n	border-radius: 0.09375rem;\n	color: #eee;\n	font: 0.34375rem/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-bubble-setting-row input:focus {\n	outline: 0.03125rem solid #5b84ff;\n	outline-offset: 0;\n}\n.fairy-post-bubble-setting-row input::-webkit-outer-spin-button,\n.fairy-post-bubble-setting-row input::-webkit-inner-spin-button {\n	margin: 0;\n	-webkit-appearance: none;\n}\n.fairy-post-bubble-setting-unit {\n	width: 0.4375rem;\n	flex: 0 0 0.4375rem;\n	color: #9da5b5;\n}\n#fairy-post-bubble-toolbar {\n	display: flex;\n	position: relative;\n	align-items: center;\n	gap: 0.25rem;\n	width: 100%;\n	height: 1.375rem;\n	padding: 0 0.3125rem;\n	margin-top: 0.25rem;\n	background: #2b2b34;\n	color: #ddd;\n	box-sizing: border-box;\n	border: 0.03125rem solid #555;\n	border-radius: 0.1875rem;\n	box-shadow: 0 0.1875rem 0.625rem rgba(0, 0, 0, 0.45);\n}\n#fairy-post-bubble-toolbar button {\n	height: 0.875rem;\n	padding: 0 0.3125rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-bubble-toolbar button:hover {\n	background: #4a4a58;\n}\n#fairy-post-bubble-toolbar button:active {\n	transform: translateY(0.03125rem);\n}\n#fairy-post-bubble-toolbar button[data-bubble-action="close"] {\n	width: 0.875rem;\n	padding: 0;\n	font-size: 0.5625rem;\n	line-height: 1;\n}\n#fairy-post-bubble-toolbar button[data-bubble-menu="image"] {\n	width: 1.0625rem;\n	padding: 0;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n}\n#fairy-post-bubble-toolbar button[data-bubble-menu="image"] svg {\n	display: block;\n	width: 0.625rem;\n	height: 0.625rem;\n	pointer-events: none;\n}\n#fairy-post-bubble-toolbar button[data-bubble-action="save"] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-bubble-toolbar button[data-bubble-action="save"]:hover {\n	background: #4f7df5;\n}\n#fairy-post-bubble-toolbar button:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n	transform: none;\n}\n#fairy-post-bubble-toolbar button[data-bubble-menu] {\n	display: flex;\n	align-items: center;\n	gap: 0.1875rem;\n	white-space: nowrap;\n}\n#fairy-post-bubble-toolbar button[data-bubble-menu][aria-expanded="true"] {\n	background: #3d6df0;\n	border-color: #7a9cff;\n}\n.fairy-post-bubble-size-meter {\n	margin-left: auto;\n	display: flex;\n	flex-direction: column;\n	justify-content: center;\n	gap: 0.09375rem;\n	width: 3.5rem;\n	min-width: 3rem;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-size-track {\n	width: 100%;\n	height: 0.1875rem;\n	background: #17171d;\n	border: 0.03125rem solid #555;\n	border-radius: 0.09375rem;\n	overflow: hidden;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-size-fill {\n	width: 0%;\n	height: 100%;\n	background: #43a047;\n	transition: width 0.15s linear, background-color 0.15s linear;\n}\n.fairy-post-bubble-size-text {\n	color: #bbb;\n	font: 0.3125rem/1.1 Arial, Helvetica, sans-serif;\n	text-align: right;\n	white-space: nowrap;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu[hidden] {\n	display: none !important;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button {\n	display: flex;\n	align-items: center;\n	justify-content: flex-start;\n	gap: 0.25rem;\n	width: 100%;\n	height: 0.9375rem;\n	padding: 0 0.25rem;\n	border: 0.03125rem solid transparent;\n	border-radius: 0.125rem;\n	background: transparent;\n	color: #eee;\n	text-align: left;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button:hover {\n	background: #3d3d4a;\n	border-color: #555;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button.is-active {\n	background: #3d6df0;\n	border-color: #7a9cff;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu[data-menu-panel="image"] {\n	left: auto;\n	right: 0;\n	min-width: 9.375rem;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url {\n	display: flex;\n	align-items: center;\n	gap: 0.15625rem;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url[hidden] {\n	display: none !important;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url input {\n	flex: 1 1 auto;\n	min-width: 0;\n	height: 0.875rem;\n	padding: 0 0.21875rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #222229;\n	color: #eee;\n	font: 0.34375rem/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url input::placeholder {\n	color: #888;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url button {\n	flex: 0 0 auto;\n	width: auto;\n	padding: 0 0.3125rem;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu[data-menu-panel="color"] {\n	display: grid;\n	grid-template-columns: repeat(4, 0.9375rem);\n	gap: 0.1875rem;\n	min-width: 0;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu[data-menu-panel="color"][hidden] {\n	display: none !important;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-color-option {\n	width: 0.9375rem;\n	height: 0.9375rem;\n	padding: 0;\n	border: 0.0625rem solid #ddd;\n	border-radius: 50%;\n	background: var(--swatch, #000);\n	box-sizing: border-box;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-color-option:hover {\n	border-color: #fff;\n	transform: scale(1.08);\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-color-option.is-active {\n	border-color: #fff;\n	box-shadow: 0 0 0 0.0625rem #3d6df0;\n}\n#fairy-post-bubble-status {\n	display: flex;\n	justify-content: flex-end;\n	margin-top: 0.125rem;\n	pointer-events: none;\n	box-sizing: border-box;\n}\n#fairy-post-bubble-status[hidden] {\n	display: none !important;\n}\n#fairy-post-bubble-status > span {\n	max-width: 100%;\n	padding: 0.09375rem 0.21875rem;\n	background: rgba(30, 30, 38, 0.94);\n	border: 0.03125rem solid #7a3b3b;\n	border-radius: 0.125rem;\n	color: #ffb3b3;\n	font-size: 0.375rem;\n}\n#fairy-post-bubble-image-input {\n	position: fixed;\n	left: -312.5rem;\n	top: 0;\n	width: 0.03125rem;\n	height: 0.03125rem;\n	opacity: 0;\n	pointer-events: none;\n}\n.fairy-post-bubble-stage {\n	position: absolute;\n	left: 0;\n	top: 0;\n	display: block;\n	width: 8rem;\n	height: 8rem;\n	z-index: 20;\n	touch-action: none;\n	border-radius: 0.1875rem;\n	background: transparent;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-stage[hidden] {\n	display: none !important;\n}\n.fairy-post-bubble-panel.is-placing .fairy-post-bubble-toolbar button {\n	pointer-events: none;\n	opacity: 0.35;\n}\n.fairy-post-bubble-placement {\n	display: flex;\n	align-items: center;\n	gap: 0.1875rem;\n	margin-top: 0.1875rem;\n	padding: 0.125rem 0.1875rem;\n	background: #222229;\n	border: 0.03125rem solid #555;\n	border-radius: 0.15625rem;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-placement[hidden] {\n	display: none !important;\n}\n.fairy-post-bubble-placement-step {\n	flex: 1 1 auto;\n	text-align: center;\n	color: #bbb;\n	font-size: 0.375rem;\n	white-space: nowrap;\n}\n.fairy-post-bubble-placement button {\n	height: 0.875rem;\n	padding: 0 0.28125rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-bubble-placement button[data-bubble-place="confirm"] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n.fairy-post-bubble-text-overlay {\n	position: absolute;\n	z-index: 30;\n	border: 0.03125rem dashed #7a9cff;\n	border-radius: 0.09375rem;\n	background: rgba(61, 109, 240, 0.08);\n	transform-origin: center center;\n	touch-action: none;\n	overflow: visible;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-text-content {\n	display: block;\n	width: 100%;\n	height: 100%;\n	padding: 0.1875rem;\n	border: none;\n	border-radius: 0.09375rem;\n	background: transparent;\n	color: inherit;\n	outline: none;\n	overflow: hidden;\n	white-space: pre;\n	word-break: normal;\n	cursor: text;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-text-content:empty::before {\n	content: attr(data-placeholder);\n	color: rgba(160, 160, 170, 0.85);\n	pointer-events: none;\n}\n.fairy-post-bubble-text-drag {\n	position: absolute;\n	left: 0;\n	top: -0.71875rem;\n	height: 0.5625rem;\n	line-height: 0.5625rem;\n	padding: 0 0.21875rem;\n	border: 0.03125rem solid #5b86ff;\n	border-radius: 0.125rem;\n	background: #2b2b34;\n	color: #dbe6ff;\n	cursor: move;\n	font: 0.34375rem/0.5625rem Arial, Helvetica, sans-serif;\n	user-select: none;\n	white-space: nowrap;\n}\n.fairy-post-bubble-text-rotate {\n	position: absolute;\n	right: -0.375rem;\n	top: -0.375rem;\n	width: 0.75rem;\n	height: 0.75rem;\n	padding: 0;\n	border: 0.03125rem solid #ffd166;\n	border-radius: 50%;\n	background: #2b2b34;\n	color: #ffd166;\n	cursor: grab;\n	font: 0.5rem/0.6875rem Arial, Helvetica, sans-serif;\n	user-select: none;\n}\n';

  // src/ui/styles/reactions.css
  var reactions_default = ".fairy-post-message-reactions {\n	display: flex;\n	flex-wrap: wrap;\n	align-items: flex-start;\n	margin: 0.0625rem 0.625rem 0.125rem;\n}\n.fairy-post-message-likes,\n.fairy-post-message-strike,\n.fairy-post-message-question {\n	display: block;\n	width: fit-content;\n	max-width: calc(100% - 0.125rem);\n	margin: 0.0625rem;\n	padding: 0.09375rem 0.25rem;\n	border: 0.03125rem solid #000;\n	border-radius: 0.1875rem;\n	color: #e6e6e6;\n	font: 0.3125rem/1.35 Arial, Helvetica, sans-serif;\n	white-space: normal;\n	word-break: break-word;\n	box-sizing: border-box;\n}\n.fairy-post-message-likes {\n	background: #c2185b;\n	border-color: #c2185b;\n}\n.fairy-post-message-strike {\n	background: #b00000;\n	border-color: #b00000;\n}\n.fairy-post-message-question {\n	background: #6a1b9a;\n	border-color: #6a1b9a;\n}\n.fairy-post-message-struck-text {\n	text-decoration: line-through;\n}";

  // src/ui/styles/shared.css
  var shared_default = '#fairy-post-toolbar .fairy-post-menu button.fairy-post-export-option,\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-export-option {\n	color: #ffd166;\n}\n\n.fairy-post-size-advanced {\n	display: flex;\n	flex-direction: column;\n	align-items: center;\n	gap: 0.25rem;\n	width: 0.875rem;\n	box-sizing: border-box;\n}\n.fairy-post-menu.is-advanced-size {\n	min-width: 0;\n}\n.fairy-post-size-slider-wrap {\n	position: relative;\n	width: 0.875rem;\n	height: 4.125rem;\n	flex: 0 0 auto;\n}\n.fairy-post-size-range {\n	position: absolute;\n	left: 50%;\n	top: 50%;\n	width: 4.125rem;\n	height: 0.875rem;\n	margin: 0;\n	transform: translate(-50%, -50%) rotate(-90deg);\n	transform-origin: center;\n	-webkit-appearance: none;\n	appearance: none;\n	background: transparent;\n	cursor: pointer;\n}\n.fairy-post-size-range::-webkit-slider-runnable-track {\n	width: 100%;\n	height: 0.125rem;\n	border: 0;\n	border-radius: 0.0625rem;\n	background: #555;\n}\n.fairy-post-size-range::-webkit-slider-thumb {\n	-webkit-appearance: none;\n	appearance: none;\n	width: 0.5rem;\n	height: 0.5rem;\n	margin-top: -0.1875rem;\n	box-sizing: border-box;\n	border: 0.0625rem solid #777;\n	border-radius: 50%;\n	background: #c8c8c8;\n	cursor: pointer;\n}\n.fairy-post-size-range::-moz-range-track {\n	width: 100%;\n	height: 0.125rem;\n	border: 0;\n	border-radius: 0.0625rem;\n	background: #555;\n}\n.fairy-post-size-range::-moz-range-thumb {\n	width: 0.5rem;\n	height: 0.5rem;\n	box-sizing: border-box;\n	border: 0.0625rem solid #777;\n	border-radius: 50%;\n	background: #c8c8c8;\n	cursor: pointer;\n}\n.fairy-post-size-range:focus {\n	outline: none;\n}\n.fairy-post-size-range:focus-visible {\n	outline: 0.03125rem solid #5b84ff;\n	outline-offset: 0.09375rem;\n}\n.fairy-post-size-number {\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	gap: 0.125rem;\n	width: 100%;\n}\n.fairy-post-size-input {\n	width: 3ch;\n	height: 0.875rem;\n	padding: 0 0.09375rem;\n	box-sizing: content-box;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #222229;\n	color: #eee;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	text-align: right;\n	-moz-appearance: textfield;\n	appearance: textfield;\n}\n.fairy-post-size-input::-webkit-outer-spin-button,\n.fairy-post-size-input::-webkit-inner-spin-button {\n	margin: 0;\n	-webkit-appearance: none;\n}\n.fairy-post-size-input:focus {\n	outline: 0.03125rem solid #5b84ff;\n	outline-offset: 0;\n}\n\n.fairy-post-palette {\n	display: grid;\n	grid-template-columns: 4.125rem 0.875rem;\n	column-gap: 0.25rem;\n	row-gap: 0.25rem;\n	width: 5.25rem;\n	box-sizing: border-box;\n}\n.fairy-post-palette-hue-wrap {\n	position: relative;\n	width: 4.125rem;\n	height: 4.125rem;\n}\n.fairy-post-palette-hue {\n	display: block;\n	width: 4.125rem;\n	height: 4.125rem;\n	box-shadow: 0 0 0 0.03125rem #555;\n	cursor: crosshair;\n	touch-action: none;\n}\n.fairy-post-palette-hue-marker {\n	position: absolute;\n	left: 50%;\n	top: 50%;\n	width: 0.375rem;\n	height: 0.375rem;\n	transform: translate(-50%, -50%);\n	border: 0.0625rem solid #fff;\n	border-radius: 50%;\n	box-shadow: 0 0 0 0.03125rem #000, 0 0 0.09375rem rgba(0, 0, 0, 0.85);\n	box-sizing: border-box;\n	pointer-events: none;\n}\n.fairy-post-palette-brightness-wrap {\n	position: relative;\n	width: 0.875rem;\n	height: 4.125rem;\n}\n.fairy-post-palette-brightness-gradient {\n	position: absolute;\n	left: 50%;\n	top: 0;\n	width: 0.4375rem;\n	height: 4.125rem;\n	transform: translateX(-50%);\n	border-radius: 0.21875rem;\n	box-shadow: 0 0 0 0.03125rem #555;\n	background: linear-gradient(to bottom, #fff, #000);\n	pointer-events: none;\n}\n.fairy-post-palette-brightness {\n	position: absolute;\n	left: 50%;\n	top: 50%;\n	width: 4.125rem;\n	height: 0.875rem;\n	margin: 0;\n	transform: translate(-50%, -50%) rotate(-90deg);\n	transform-origin: center;\n	-webkit-appearance: none;\n	appearance: none;\n	background: transparent;\n	cursor: pointer;\n}\n.fairy-post-palette-brightness::-webkit-slider-runnable-track {\n	width: 100%;\n	height: 0.125rem;\n	border: 0;\n	background: transparent;\n}\n.fairy-post-palette-brightness::-webkit-slider-thumb {\n	-webkit-appearance: none;\n	appearance: none;\n	width: 0.5rem;\n	height: 0.5rem;\n	margin-top: -0.1875rem;\n	box-sizing: border-box;\n	border: 0.0625rem solid #555;\n	border-radius: 50%;\n	background: #fff;\n	box-shadow: 0 0 0 0.03125rem rgba(0, 0, 0, 0.4);\n	cursor: pointer;\n}\n.fairy-post-palette-brightness::-moz-range-track {\n	width: 100%;\n	height: 0.125rem;\n	border: 0;\n	background: transparent;\n}\n.fairy-post-palette-brightness::-moz-range-thumb {\n	width: 0.5rem;\n	height: 0.5rem;\n	box-sizing: border-box;\n	border: 0.0625rem solid #555;\n	border-radius: 50%;\n	background: #fff;\n	box-shadow: 0 0 0 0.03125rem rgba(0, 0, 0, 0.4);\n	cursor: pointer;\n}\n.fairy-post-palette-brightness:focus {\n	outline: none;\n}\n.fairy-post-palette-brightness:focus-visible {\n	outline: 0.03125rem solid #5b84ff;\n	outline-offset: 0.09375rem;\n}\n.fairy-post-palette-hex {\n	display: flex;\n	align-items: center;\n	gap: 0.125rem;\n	width: 4.125rem;\n	height: 0.875rem;\n	color: #ddd;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n.fairy-post-palette-hex > span {\n	flex: 0 0 auto;\n	font-size: 0.4375rem;\n	color: #ddd;\n}\n.fairy-post-palette-hex-input {\n	flex: 1 1 auto;\n	min-width: 0;\n	height: 0.875rem;\n	padding: 0 0.1875rem;\n	border: 0.03125rem solid #555;\n	border-radius: 0.125rem;\n	background: #222229;\n	color: #eee;\n	font: 0.375rem/1 Arial, Helvetica, sans-serif;\n	letter-spacing: 0.04em;\n	text-transform: uppercase;\n	box-sizing: border-box;\n}\n.fairy-post-palette-hex-input:focus {\n	outline: 0.03125rem solid #5b84ff;\n	outline-offset: 0;\n}\n#fairy-post-toolbar .fairy-post-menu.is-advanced-palette[data-menu-panel="color"],\n#fairy-post-bubble-toolbar .fairy-post-menu.is-advanced-palette[data-menu-panel="color"] {\n	display: block;\n	min-width: 0;\n	padding: 0.25rem;\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-palette-white,\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-palette-white {\n	display: block;\n	width: 0.875rem;\n	height: 0.875rem;\n	min-width: 0;\n	padding: 0;\n	margin: 0;\n	align-self: center;\n	justify-self: center;\n	border: 0.03125rem solid #777;\n	border-radius: 50%;\n	background: #fff;\n	box-shadow: 0 0 0 0.03125rem rgba(0, 0, 0, 0.25);\n	box-sizing: border-box;\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-palette-white:hover,\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-palette-white:hover {\n	background: #fff;\n	border-color: #fff;\n	transform: scale(1.06);\n}\n';

  // src/ui/styles/index.js
  var css = [
    base_default,
    doodle_panel_default,
    file_panel_default,
    doodle_board_default,
    file_cards_default,
    media_default,
    voice_default,
    redpacket_default,
    scratchcard_default,
    cache_default,
    presence_default,
    share_default,
    more_default,
    transfer_default,
    doodle_placement_default,
    toolbar_default,
    gift_default,
    emoji_default,
    bubble_default,
    reactions_default,
    shared_default
  ].join("\n");
  var styles_default = css;

  // src/app/ui-shell.js
  var shellState = {
    toggleLauncher: null,
    buttonsCollapsed: false,
    uiMode: USE_V2_UI ? "embedded" : "floating",
    floatingOffset: { x: 0, y: 0 },
    floatingBase: null,
    floatingDrag: null,
    suppressFloatingClick: false,
    uiSwitchLauncher: null,
    launcher: null,
    emojiLauncher: null,
    bubbleLauncher: null,
    v2Toolbar: null,
    v2Buttons: /* @__PURE__ */ new Map(),
    v2FunctionButtons: /* @__PURE__ */ new Map(),
    v2MoreButton: null,
    v2MoreMenu: null,
    functionVisibility: null,
    moreLauncher: null,
    fileLauncher: null,
    voiceLauncher: null,
    redPacketLauncher: null,
    scratchCardLauncher: null,
    cacheLauncher: null,
    giftLauncher: null,
    receivedGiftLauncher: null,
    shareLauncher: null,
    style: null
  };
  function createUiShell({ panels, features: features2, isActive, resetTick }) {
    let unsubscribeSettings = null;
    let defaultUiModeApplied = false;
    function applyDefaultUiMode() {
      if (defaultUiModeApplied) return;
      if (!window.ChatRoomData) return;
      defaultUiModeApplied = true;
      const defaultMode = getDefaultUiMode();
      shellState.uiMode = defaultMode === "floating" ? "floating" : "embedded";
      shellState.buttonsCollapsed = false;
    }
    function isMoreMenuOpen() {
      return Boolean(shellState.v2MoreMenu && !shellState.v2MoreMenu.hidden);
    }
    function isElementVisible(element) {
      if (!element || element.hidden) return false;
      const style = window.getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    }
    function getMoreButton() {
      if (shellState.uiMode === "embedded") {
        const button = shellState.v2MoreButton;
        return button && !button.hidden ? button : null;
      }
      return isElementVisible(shellState.moreLauncher) ? shellState.moreLauncher : null;
    }
    function setMoreExpanded(expanded) {
      const value = expanded ? "true" : "false";
      shellState.v2MoreButton?.setAttribute("aria-expanded", value);
      shellState.moreLauncher?.setAttribute("aria-expanded", value);
    }
    function applyFunctionVisibility() {
      const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
      shellState.functionVisibility = visibility;
      let hiddenCount = 0;
      for (const item of FUNCTION_ICONS) {
        const hidden = visibility[item.key] === false;
        if (hidden) hiddenCount += 1;
        const button = shellState.v2FunctionButtons.get(item.key);
        if (button) button.hidden = hidden;
      }
      if (shellState.v2MoreButton) {
        shellState.v2MoreButton.hidden = hiddenCount === 0;
      }
      if (shellState.uiMode === "floating") {
        applyLauncherVisibility();
      }
      const menu = shellState.v2MoreMenu;
      if (menu) {
        if (hiddenCount === 0) {
          closeMoreMenu();
        } else if (!menu.hidden) {
          renderMoreMenu();
          positionMoreMenu();
        }
      }
      updateV2ToolbarState();
      panels.positionOpen();
    }
    function ensureMoreMenu() {
      if (shellState.v2MoreMenu) return shellState.v2MoreMenu;
      const menu = document.createElement("div");
      menu.id = MORE_MENU_ID;
      menu.className = "fairy-post-more-menu";
      menu.setAttribute("role", "menu");
      menu.setAttribute("aria-label", "\u66F4\u591A\u529F\u80FD");
      menu.hidden = true;
      menu.addEventListener("click", onMoreMenuClick);
      document.body.appendChild(menu);
      shellState.v2MoreMenu = menu;
      return menu;
    }
    function renderMoreMenu() {
      const menu = ensureMoreMenu();
      const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
      const hiddenItems = FUNCTION_ICONS.filter((item) => visibility[item.key] === false);
      menu.replaceChildren();
      for (const item of hiddenItems) {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "menuitem");
        button.dataset.moreFunction = item.key;
        button.textContent = item.label;
        menu.appendChild(button);
      }
      return hiddenItems.length;
    }
    function positionMoreMenu() {
      const menu = shellState.v2MoreMenu;
      const anchor = getMoreButton();
      if (!menu || menu.hidden || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width = menu.offsetWidth || uiPx(160);
      const height = menu.offsetHeight || uiPx(40);
      const edge = uiPx(8);
      const gap = uiPx(8);
      const left = Math.max(
        edge,
        Math.min(
          window.innerWidth - width - edge,
          rect.left + rect.width / 2 - width / 2
        )
      );
      let top = rect.top - height - gap;
      if (top < edge) top = Math.min(window.innerHeight - height - edge, rect.bottom + gap);
      menu.style.left = `${Math.round(left)}px`;
      menu.style.top = `${Math.max(edge, Math.round(top))}px`;
    }
    function openMoreMenu() {
      if (!getMoreButton()) return;
      const hiddenCount = renderMoreMenu();
      if (!hiddenCount) {
        closeMoreMenu();
        return;
      }
      panels.closeAll("more");
      features2.cache.close();
      const menu = ensureMoreMenu();
      menu.hidden = false;
      setMoreExpanded(true);
      updateV2ToolbarState();
      positionMoreMenu();
      requestAnimationFrame(() => {
        if (shellState.v2MoreMenu && !shellState.v2MoreMenu.hidden) positionMoreMenu();
      });
    }
    function closeMoreMenu() {
      if (shellState.v2MoreMenu) shellState.v2MoreMenu.hidden = true;
      setMoreExpanded(false);
      if (shellState.v2Toolbar) updateV2ToolbarState();
    }
    function toggleMoreMenu() {
      if (isMoreMenuOpen()) closeMoreMenu();
      else openMoreMenu();
    }
    function onMoreMenuClick(event) {
      const target = event.target instanceof Element ? event.target : null;
      const item = target?.closest("[data-more-function]");
      if (!item) return;
      event.preventDefault();
      event.stopPropagation();
      const key = item.dataset.moreFunction;
      closeMoreMenu();
      openFunctionFromMore(key);
    }
    function openFunctionFromMore(key) {
      if (!key) return;
      if (key === "share") {
        features2.share.toggle(getMoreButton());
      } else if (key === "gift" || key === "receivedGift") {
        panels.closeAll("gift");
        features2.cache.close();
        features2.gift.closePicker(false);
        features2.gift.closeConfirm();
        if (key === "receivedGift") features2.gift.toggleReceived();
        else features2.gift.toggle();
      } else {
        features2.gift.close();
        if (features2.cache.isOpen()) features2.cache.close();
        if (key === "emoji") features2.emoji.toggle();
        else if (key === "bubble") features2.bubble.toggle();
        else if (key === "doodle") features2.doodle.toggle();
        else if (key === "file") features2.file.toggle();
        else if (key === "voice") features2.voice.toggle();
        else if (key === "redpacket") features2.redPacket.toggle();
        else if (key === "scratchcard") features2.scratchCard.toggle();
      }
      updateV2ToolbarState();
    }
    const morePanel = {
      isOpen: isMoreMenuOpen,
      close: closeMoreMenu,
      position: positionMoreMenu,
      isTarget: (target) => Boolean(shellState.v2MoreMenu?.contains(target))
    };
    function scratchCardIcon() {
      return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<path d="M7 9.8h6M7 12.5h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	<circle cx="17" cy="12" r="2.6" fill="none" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="1.5 1.5"/>
	</svg>`;
    }
    function injectStyle() {
      let style = document.getElementById(STYLE_ID);
      if (!style) {
        style = document.createElement("style");
        style.id = STYLE_ID;
        document.head.appendChild(style);
      }
      style.textContent = styles_default;
      shellState.style = style;
    }
    function ensureLauncher() {
      if (!isActive()) return;
      applyDefaultUiMode();
      if (shellState.uiMode === "embedded") {
        ensureV2Toolbar();
        return;
      }
      const chatDiv = document.getElementById("chat-room-div");
      const chatLog = document.getElementById("TextAreaChatLog");
      const input = document.getElementById("InputChat");
      if (!window.ChatRoomData || !chatDiv || !chatLog || !input) {
        if (shellState.uiMode === "floating") return;
        features2.voice.close();
        removeLauncher();
        return;
      }
      const inputRect = input.getBoundingClientRect();
      if (inputRect.width <= 0 || inputRect.height <= 0) {
        if (shellState.uiMode === "floating") return;
        panels.closeAll();
        for (const button of [shellState.toggleLauncher, shellState.emojiLauncher, shellState.bubbleLauncher, shellState.launcher, shellState.fileLauncher, shellState.voiceLauncher, shellState.redPacketLauncher, shellState.scratchCardLauncher, shellState.cacheLauncher, shellState.giftLauncher, shellState.receivedGiftLauncher, shellState.shareLauncher, shellState.uiSwitchLauncher]) {
          if (button) {
            button.style.display = "none";
            button.style.visibility = "hidden";
          }
        }
        return;
      }
      let toggleLauncher = document.getElementById(TOGGLE_LAUNCHER_ID);
      if (!toggleLauncher) {
        toggleLauncher = createToggleLauncher();
        document.body.appendChild(toggleLauncher);
      }
      shellState.toggleLauncher = toggleLauncher;
      let launcher = document.getElementById(LAUNCHER_ID);
      if (!launcher) {
        launcher = createLauncher();
        document.body.appendChild(launcher);
      }
      shellState.launcher = launcher;
      let emojiLauncher = document.getElementById(EMOJI_LAUNCHER_ID);
      if (!emojiLauncher) {
        emojiLauncher = createEmojiLauncher();
        document.body.appendChild(emojiLauncher);
      }
      shellState.emojiLauncher = emojiLauncher;
      let bubbleLauncher = document.getElementById(BUBBLE_LAUNCHER_ID);
      if (!bubbleLauncher) {
        bubbleLauncher = features2.bubble.createLauncher();
        document.body.appendChild(bubbleLauncher);
      }
      shellState.bubbleLauncher = bubbleLauncher;
      let fileLauncher = document.getElementById(FILE_LAUNCHER_ID);
      if (!fileLauncher) {
        fileLauncher = createFileLauncher();
        document.body.appendChild(fileLauncher);
      }
      shellState.fileLauncher = fileLauncher;
      let voiceLauncher = document.getElementById(VOICE_LAUNCHER_ID);
      if (!voiceLauncher) {
        voiceLauncher = createVoiceLauncher();
        document.body.appendChild(voiceLauncher);
      }
      shellState.voiceLauncher = voiceLauncher;
      let redPacketLauncher = document.getElementById(RED_PACKET_LAUNCHER_ID);
      if (!redPacketLauncher) {
        redPacketLauncher = createRedPacketLauncher();
        document.body.appendChild(redPacketLauncher);
      }
      shellState.redPacketLauncher = redPacketLauncher;
      let scratchCardLauncher = document.getElementById(SCRATCH_CARD_LAUNCHER_ID);
      if (!scratchCardLauncher) {
        scratchCardLauncher = createScratchCardLauncher();
        document.body.appendChild(scratchCardLauncher);
      }
      shellState.scratchCardLauncher = scratchCardLauncher;
      let cacheLauncher = document.getElementById(CACHE_LAUNCHER_ID);
      if (!cacheLauncher) {
        cacheLauncher = createCacheLauncher();
        document.body.appendChild(cacheLauncher);
      }
      shellState.cacheLauncher = cacheLauncher;
      let giftLauncher = document.getElementById(GIFT_LAUNCHER_ID);
      if (!giftLauncher) {
        giftLauncher = features2.gift.createLauncher("send");
        document.body.appendChild(giftLauncher);
      }
      shellState.giftLauncher = giftLauncher;
      let receivedGiftLauncher = document.getElementById(RECEIVED_GIFT_LAUNCHER_ID);
      if (!receivedGiftLauncher) {
        receivedGiftLauncher = features2.gift.createLauncher("received");
        document.body.appendChild(receivedGiftLauncher);
      }
      shellState.receivedGiftLauncher = receivedGiftLauncher;
      let shareLauncher = document.getElementById(SHARE_LAUNCHER_ID);
      if (!shareLauncher) {
        shareLauncher = createShareLauncher();
        document.body.appendChild(shareLauncher);
      }
      shellState.shareLauncher = shareLauncher;
      let moreLauncher = document.getElementById(MORE_LAUNCHER_ID);
      if (!moreLauncher) {
        moreLauncher = createMoreLauncher();
        document.body.appendChild(moreLauncher);
      }
      shellState.moreLauncher = moreLauncher;
      let uiSwitchLauncher = document.getElementById(UI_SWITCH_LAUNCHER_ID);
      if (!uiSwitchLauncher) {
        uiSwitchLauncher = createUiSwitchLauncher();
        document.body.appendChild(uiSwitchLauncher);
      }
      shellState.uiSwitchLauncher = uiSwitchLauncher;
      const left = inputRect.left + uiPx(4);
      const top = inputRect.top - uiPx(34) - uiPx(6);
      shellState.floatingBase = { left, top };
      positionFloatingLaunchers();
      for (const button of [toggleLauncher, emojiLauncher, bubbleLauncher, launcher, fileLauncher, voiceLauncher, redPacketLauncher, scratchCardLauncher, cacheLauncher, giftLauncher, receivedGiftLauncher, shareLauncher, moreLauncher, uiSwitchLauncher]) {
        installFloatingDrag(button);
      }
      applyLauncherVisibility();
      features2.gift.updateBadge();
    }
    function getFloatingFunctionButtons() {
      return [
        ["emoji", shellState.emojiLauncher],
        ["bubble", shellState.bubbleLauncher],
        ["doodle", shellState.launcher],
        ["file", shellState.fileLauncher],
        ["voice", shellState.voiceLauncher],
        ["redpacket", shellState.redPacketLauncher],
        ["scratchcard", shellState.scratchCardLauncher],
        ["gift", shellState.giftLauncher],
        ["receivedGift", shellState.receivedGiftLauncher],
        ["share", shellState.shareLauncher]
      ];
    }
    function setFloatingButtonVisibility(button, visible) {
      if (!button) return;
      button.style.display = visible ? "flex" : "none";
      button.style.visibility = visible ? "visible" : "hidden";
    }
    function getFloatingLauncherWidth() {
      const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
      let count = 0;
      for (const [key, button] of getFloatingFunctionButtons()) {
        if (button && visibility[key] !== false) count += 1;
      }
      const hiddenCount = FUNCTION_ICONS.filter((item) => visibility[item.key] === false).length;
      if (hiddenCount > 0 && shellState.moreLauncher) count += 1;
      count += 2;
      return count > 0 ? uiPx(38 * count - 4) : 0;
    }
    function applyLauncherVisibility() {
      const show = !shellState.buttonsCollapsed;
      const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
      shellState.functionVisibility = visibility;
      const hiddenCount = FUNCTION_ICONS.filter((item) => visibility[item.key] === false).length;
      if (!show) features2.share.close();
      for (const [key, button] of getFloatingFunctionButtons()) {
        setFloatingButtonVisibility(button, show && visibility[key] !== false);
      }
      setFloatingButtonVisibility(shellState.cacheLauncher, show);
      setFloatingButtonVisibility(shellState.moreLauncher, show && hiddenCount > 0);
      setFloatingButtonVisibility(shellState.uiSwitchLauncher, show);
      if (shellState.toggleLauncher) {
        setFloatingButtonVisibility(shellState.toggleLauncher, true);
        shellState.toggleLauncher.classList.toggle("collapsed", shellState.buttonsCollapsed);
        shellState.toggleLauncher.setAttribute("aria-expanded", show ? "true" : "false");
        shellState.toggleLauncher.title = show ? "\u6536\u8D77\u6309\u94AE\u548C\u9762\u677F" : "\u5C55\u5F00\u6309\u94AE\u548C\u9762\u677F";
      }
      positionFloatingLaunchers();
    }
    function toggleLauncherBar() {
      shellState.buttonsCollapsed = !shellState.buttonsCollapsed;
      if (shellState.buttonsCollapsed) {
        panels.closeAll();
        features2.cache.close();
        features2.doodle.closeMenus();
      }
      applyLauncherVisibility();
    }
    function removeLauncher() {
      closeMoreMenu();
      shellState.v2MoreMenu?.remove();
      shellState.v2MoreMenu = null;
      shellState.v2Toolbar?.remove();
      shellState.v2Toolbar = null;
      shellState.v2Buttons.clear();
      shellState.v2FunctionButtons.clear();
      shellState.v2MoreButton = null;
      shellState.toggleLauncher?.remove();
      shellState.emojiLauncher?.remove();
      shellState.bubbleLauncher?.remove();
      shellState.uiSwitchLauncher?.remove();
      shellState.giftLauncher?.remove();
      shellState.receivedGiftLauncher?.remove();
      shellState.shareLauncher?.remove();
      shellState.moreLauncher?.remove();
      shellState.launcher?.remove();
      shellState.fileLauncher?.remove();
      shellState.voiceLauncher?.remove();
      shellState.redPacketLauncher?.remove();
      shellState.scratchCardLauncher?.remove();
      shellState.cacheLauncher?.remove();
      shellState.toggleLauncher = null;
      shellState.emojiLauncher = null;
      shellState.bubbleLauncher = null;
      shellState.uiSwitchLauncher = null;
      shellState.giftLauncher = null;
      shellState.receivedGiftLauncher = null;
      shellState.shareLauncher = null;
      shellState.moreLauncher = null;
      shellState.launcher = null;
      shellState.fileLauncher = null;
      shellState.voiceLauncher = null;
      shellState.redPacketLauncher = null;
      shellState.scratchCardLauncher = null;
      shellState.cacheLauncher = null;
    }
    function removeLegacyLaunchers() {
      for (const id of [EMOJI_LAUNCHER_ID, BUBBLE_LAUNCHER_ID, LAUNCHER_ID, FILE_LAUNCHER_ID, VOICE_LAUNCHER_ID, RED_PACKET_LAUNCHER_ID, SCRATCH_CARD_LAUNCHER_ID, GIFT_LAUNCHER_ID, RECEIVED_GIFT_LAUNCHER_ID, SHARE_LAUNCHER_ID, MORE_LAUNCHER_ID, UI_SWITCH_LAUNCHER_ID, CACHE_LAUNCHER_ID, TOGGLE_LAUNCHER_ID]) {
        const element = document.getElementById(id);
        if (element) element.remove();
      }
      shellState.toggleLauncher = null;
      shellState.emojiLauncher = null;
      shellState.bubbleLauncher = null;
      shellState.uiSwitchLauncher = null;
      shellState.giftLauncher = null;
      shellState.receivedGiftLauncher = null;
      shellState.shareLauncher = null;
      shellState.moreLauncher = null;
      shellState.launcher = null;
      shellState.fileLauncher = null;
      shellState.voiceLauncher = null;
      shellState.redPacketLauncher = null;
      shellState.scratchCardLauncher = null;
      shellState.cacheLauncher = null;
    }
    function createUiSwitchLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = UI_SWITCH_LAUNCHER_ID;
      button.title = "\u5207\u6362\u5230\u5D4C\u5165UI";
      button.setAttribute("aria-label", "\u5207\u6362\u5230\u5D4C\u5165UI");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4 7h12M13 4l3 3-3 3M20 17H8M11 14l-3 3 3 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        switchUiMode("embedded");
      });
      return button;
    }
    function createMoreLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = MORE_LAUNCHER_ID;
      button.title = "\u66F4\u591A\u529F\u80FD";
      button.setAttribute("aria-label", "\u66F4\u591A\u529F\u80FD");
      button.setAttribute("aria-haspopup", "menu");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none"/>
	<circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>
	<circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleMoreMenu();
      });
      return button;
    }
    function positionFloatingLaunchers() {
      const base = shellState.floatingBase;
      if (!base) return;
      const ox = shellState.floatingOffset.x;
      const oy = shellState.floatingOffset.y;
      const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
      const hiddenCount = FUNCTION_ICONS.filter((item) => visibility[item.key] === false).length;
      const spacing = uiPx(38);
      const items = [[shellState.toggleLauncher, -spacing]];
      let offset = 0;
      for (const [key, button] of getFloatingFunctionButtons()) {
        if (!button || visibility[key] === false) continue;
        items.push([button, offset]);
        offset += spacing;
      }
      if (hiddenCount > 0 && shellState.moreLauncher) {
        items.push([shellState.moreLauncher, offset]);
        offset += spacing;
      }
      for (const button of [shellState.cacheLauncher, shellState.uiSwitchLauncher]) {
        if (!button) continue;
        items.push([button, offset]);
        offset += spacing;
      }
      for (const [button, offset2] of items) {
        if (!button) continue;
        button.style.left = `${Math.max(0, base.left + offset2 + ox)}px`;
        button.style.top = `${Math.max(0, base.top + oy)}px`;
      }
    }
    function installFloatingDrag(button) {
      if (!button || button.dataset.fairyPostDrag === "1") return;
      button.dataset.fairyPostDrag = "1";
      button.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        shellState.floatingDrag = {
          startX: event.clientX,
          startY: event.clientY,
          originX: shellState.floatingOffset.x,
          originY: shellState.floatingOffset.y,
          moved: false,
          pointerId: event.pointerId
        };
        try {
          button.setPointerCapture(event.pointerId);
        } catch {
        }
      });
      button.addEventListener("pointermove", (event) => {
        const drag = shellState.floatingDrag;
        if (!drag || drag.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        if (!drag.moved) {
          drag.moved = true;
          panels.closeAll("gift");
          features2.cache.close();
        }
        event.preventDefault();
        event.stopPropagation();
        const base = shellState.floatingBase;
        if (!base) return;
        const edge = uiPx(4);
        const minX = edge - (base.left - uiPx(38));
        const maxX = window.innerWidth - edge - (base.left + getFloatingLauncherWidth());
        const minY = edge - base.top;
        const maxY = window.innerHeight - edge - (base.top + uiPx(34));
        shellState.floatingOffset.x = Math.max(minX, Math.min(maxX, drag.originX + dx));
        shellState.floatingOffset.y = Math.max(minY, Math.min(maxY, drag.originY + dy));
        positionFloatingLaunchers();
      });
      const finishDrag = (event) => {
        const drag = shellState.floatingDrag;
        if (!drag || drag.pointerId !== event.pointerId) return;
        if (drag.moved) {
          shellState.suppressFloatingClick = true;
          setTimeout(() => {
            shellState.suppressFloatingClick = false;
          }, 300);
        }
        shellState.floatingDrag = null;
        try {
          button.releasePointerCapture(event.pointerId);
        } catch {
        }
      };
      button.addEventListener("pointerup", finishDrag);
      button.addEventListener("pointercancel", finishDrag);
      button.addEventListener("click", (event) => {
        if (!shellState.suppressFloatingClick) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        shellState.suppressFloatingClick = false;
      }, true);
    }
    function switchUiMode(mode) {
      const target = mode === "floating" ? "floating" : "embedded";
      if (shellState.uiMode === target) return;
      panels.closeAll();
      features2.cache.close();
      features2.doodle.closeMenus();
      features2.share.close();
      removeLauncher();
      shellState.uiMode = target;
      shellState.floatingDrag = null;
      shellState.suppressFloatingClick = false;
      if (target === "floating") shellState.buttonsCollapsed = false;
      resetTick();
      ensureLauncher();
      requestChatLogResize();
    }
    function requestChatLogResize() {
      requestAnimationFrame(() => {
        const input = document.getElementById("InputChat");
        if (input && typeof ChatRoomInputResize === "function") {
          try {
            ChatRoomInputResize(input);
          } catch {
          }
        }
      });
    }
    function createV2Toolbar() {
      injectStyle();
      const toolbar = document.createElement("div");
      toolbar.id = V2_TOOLBAR_ID;
      toolbar.className = "fairy-post-v2-toolbar";
      toolbar.setAttribute("role", "toolbar");
      toolbar.setAttribute("aria-label", "FairyPost \u5DE5\u5177\u680F");
      toolbar.innerHTML = `
	<button type="button" data-v2-panel="emoji" data-v2-function="emoji" title="\u8868\u60C5\u5305" aria-label="\u8868\u60C5\u5305">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<circle cx="8.7" cy="10.2" r="1.1" fill="currentColor"/>
		<circle cx="15.3" cy="10.2" r="1.1" fill="currentColor"/>
		<path d="M8 14.2c1.2 1.5 2.5 2.2 4 2.2s2.8-.7 4-2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="bubble" data-v2-function="bubble" title="FairyPost\u6C14\u6CE1" aria-label="FairyPost\u6C14\u6CE1">
	${features2.bubble.icon()}
	</button>
	<button type="button" data-v2-panel="doodle" data-v2-function="doodle" title="FairyPost \u6D82\u9E26\u677F" aria-label="FairyPost \u6D82\u9E26\u677F">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.1 0 2-.9 2-2 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h1.6a5.4 5.4 0 0 0 5.4-5.4C22 5.5 17.5 2.8 12 2.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
		<circle cx="7.4" cy="10.2" r="1.4" fill="#ff5d5d" stroke="none"/>
		<circle cx="10.2" cy="6.8" r="1.4" fill="#ffd166" stroke="none"/>
		<circle cx="14.4" cy="7.2" r="1.4" fill="#4cd964" stroke="none"/>
		<circle cx="17.2" cy="10.8" r="1.4" fill="#5b9dff" stroke="none"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="file" data-v2-function="file" title="FairyPost \u6587\u4EF6\u4F20\u8F93" aria-label="FairyPost \u6587\u4EF6\u4F20\u8F93">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M3.2 6.4h6.2l1.7 2h9.7v9.2a1.8 1.8 0 0 1-1.8 1.8H3.2a1.8 1.8 0 0 1-1.8-1.8V8.2a1.8 1.8 0 0 1 1.8-1.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
		<path d="M1.8 9.4h18.2" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.75"/>
		<path d="M13.5 12.1v4.2M11.4 14.2h4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="voice" data-v2-function="voice" title="FairyPost \u8BED\u97F3" aria-label="FairyPost \u8BED\u97F3">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<rect x="9" y="3" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v3M8.5 20h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
		<path d="M12 5.5v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="redpacket" data-v2-function="redpacket" title="FairyPost \u7EA2\u5305" aria-label="FairyPost \u7EA2\u5305">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<path d="m4.5 6.2 7.5 5.8 7.5-5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
		<path d="M8 13.2h8M9.5 16h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="scratchcard" data-v2-function="scratchcard" title="FairyPost\u522E\u522E\u5361" aria-label="FairyPost\u522E\u522E\u5361">
	${scratchCardIcon()}
	</button>
	<button type="button" data-v2-gift="send" data-v2-function="gift" title="\u8D60\u9001\u793C\u7269" aria-label="\u8D60\u9001\u793C\u7269">
	${features2.gift.icon("send")}
	</button>
	<button type="button" data-v2-gift="received" data-v2-function="receivedGift" title="\u63A5\u6536\u793C\u7269" aria-label="\u63A5\u6536\u793C\u7269">
	${features2.gift.icon("received")}
	<span class="fairy-post-gift-badge" id="fairy-post-received-gift-badge" hidden>0</span>
	</button>
	<button type="button" data-v2-share data-v2-function="share" title="\u5206\u4EABFairyPost" aria-label="\u5206\u4EABFairyPost" aria-haspopup="menu" aria-expanded="false">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.8-2.8a4.2 4.2 0 0 0-5.9-5.9l-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
		<path d="M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.8 2.8a4.2 4.2 0 0 0 5.9 5.9l1.5-1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>
	</button>
	<button type="button" data-v2-more id="${MORE_BUTTON_ID}" title="\u66F4\u591A\u529F\u80FD" aria-label="\u66F4\u591A\u529F\u80FD" aria-haspopup="menu" aria-expanded="false" hidden>
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none"/>
		<circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>
		<circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="cache" title="\u6E05\u9664\u7F13\u5B58" aria-label="\u6E05\u9664\u7F13\u5B58">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M4 7.2h16M9.2 7.2V4.8h5.6v2.4M6.6 7.2l1 12.1h8.8l1-12.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>
		<path d="M10 10.4v5.6M14 10.4v5.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-switch="floating" title="\u5207\u6362\u5230\u60AC\u6D6EUI" aria-label="\u5207\u6362\u5230\u60AC\u6D6EUI">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M4 7h12M13 4l3 3-3 3M20 17H8M11 14l-3 3 3 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>
	</button>`;
      toolbar.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const moreButton = target?.closest("[data-v2-more]");
        if (moreButton) {
          event.preventDefault();
          event.stopPropagation();
          toggleMoreMenu();
          return;
        }
        closeMoreMenu();
        const giftButton = target?.closest("[data-v2-gift]");
        if (giftButton) {
          event.preventDefault();
          event.stopPropagation();
          panels.closeAll("gift");
          features2.cache.close();
          features2.gift.closePicker(false);
          features2.gift.closeConfirm();
          if (giftButton.dataset.v2Gift === "received") features2.gift.toggleReceived();
          else features2.gift.toggle();
          updateV2ToolbarState();
          return;
        }
        const shareButton = target?.closest("[data-v2-share]");
        if (shareButton) {
          event.preventDefault();
          event.stopPropagation();
          features2.share.toggle(shareButton);
          return;
        }
        const switchButton = target?.closest("[data-v2-switch]");
        if (switchButton) {
          event.preventDefault();
          event.stopPropagation();
          switchUiMode("floating");
          return;
        }
        const button = target?.closest("[data-v2-panel]");
        if (!button) return;
        event.preventDefault();
        event.stopPropagation();
        features2.gift.close();
        const panel = button.dataset.v2Panel;
        if (panel !== "cache" && features2.cache.isOpen()) {
          features2.cache.close();
        }
        if (panel === "doodle") {
          features2.doodle.toggle();
        } else if (panel === "emoji") {
          features2.emoji.toggle();
        } else if (panel === "bubble") {
          features2.bubble.toggle();
        } else if (panel === "file") {
          features2.file.toggle();
        } else if (panel === "voice") {
          features2.voice.toggle();
        } else if (panel === "redpacket") {
          features2.redPacket.toggle();
        } else if (panel === "scratchcard") {
          features2.scratchCard.toggle();
        } else if (panel === "cache") {
          features2.doodle.close();
          features2.file.close();
          features2.voice.close();
          features2.redPacket.close();
          features2.scratchCard.close();
          if (features2.cache.isOpen()) features2.cache.close();
          else features2.cache.open();
        }
        updateV2ToolbarState();
      });
      shellState.v2Buttons.clear();
      for (const button of toolbar.querySelectorAll("[data-v2-panel]")) {
        shellState.v2Buttons.set(button.dataset.v2Panel, button);
      }
      shellState.v2FunctionButtons.clear();
      for (const button of toolbar.querySelectorAll("[data-v2-function]")) {
        shellState.v2FunctionButtons.set(button.dataset.v2Function, button);
      }
      shellState.v2MoreButton = toolbar.querySelector(`#${MORE_BUTTON_ID}`);
      applyFunctionVisibility();
      return toolbar;
    }
    function updateV2ToolbarState() {
      if (!shellState.v2Toolbar) return;
      const states = {
        doodle: panels.isOpen("doodle"),
        emoji: panels.isOpen("emoji"),
        bubble: panels.isOpen("bubble"),
        file: panels.isOpen("file"),
        voice: panels.isOpen("voice"),
        redpacket: panels.isOpen("redpacket"),
        scratchcard: panels.isOpen("scratchcard"),
        cache: features2.cache.isOpen()
      };
      for (const [name, button] of shellState.v2Buttons) {
        const active = Boolean(states[name]);
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      }
      if (shellState.v2MoreButton) {
        const active = isMoreMenuOpen();
        shellState.v2MoreButton.classList.toggle("is-active", active);
        shellState.v2MoreButton.setAttribute("aria-pressed", active ? "true" : "false");
        shellState.v2MoreButton.setAttribute("aria-expanded", active ? "true" : "false");
      }
      for (const button of shellState.v2Toolbar.querySelectorAll("[data-v2-gift]")) {
        const active = button.dataset.v2Gift === "received" ? features2.gift.isReceivedOpen() : features2.gift.isSendOpen();
        button.classList.toggle("is-active", active);
      }
    }
    function getV2Button(key) {
      return shellState.v2Buttons.get(key) || null;
    }
    function getLauncher(key) {
      switch (key) {
        case "doodle":
          return shellState.launcher;
        case "emoji":
          return shellState.emojiLauncher;
        case "bubble":
          return shellState.bubbleLauncher;
        case "file":
          return shellState.fileLauncher;
        case "voice":
          return shellState.voiceLauncher;
        case "redpacket":
          return shellState.redPacketLauncher;
        case "scratchcard":
          return shellState.scratchCardLauncher;
        case "gift":
          return shellState.giftLauncher;
        case "received-gift":
          return shellState.receivedGiftLauncher;
        case "share":
          return shellState.shareLauncher;
        case "cache":
          return shellState.cacheLauncher;
        default:
          return null;
      }
    }
    function getPanelAnchor(key) {
      if (shellState.uiMode === "embedded") {
        const button = getV2Button(key);
        if (button && !button.hidden) return button;
        return getMoreButton();
      }
      const launcher = getLauncher(key);
      if (isElementVisible(launcher)) return launcher;
      return getMoreButton() || launcher;
    }
    function hideV2Ui() {
      if (shellState.v2Toolbar) shellState.v2Toolbar.hidden = true;
      panels.closeAll();
      features2.cache.close();
    }
    function ensureV2Toolbar() {
      if (!isActive()) return;
      const chatDiv = document.getElementById("chat-room-div");
      const chatLog = document.getElementById("TextAreaChatLog");
      const input = document.getElementById("InputChat");
      const wrapper = document.getElementById("chat-room-wrapper");
      const visible = Boolean(window.ChatRoomData && chatDiv && chatLog && input && wrapper) && !wrapper.hasAttribute("hidden") && !chatDiv.hasAttribute("hidden") && !chatLog.hasAttribute("hidden");
      if (!visible) {
        hideV2Ui();
        return;
      }
      const inputRect = input.getBoundingClientRect();
      if (inputRect.width <= 0 || inputRect.height <= 0) {
        hideV2Ui();
        return;
      }
      removeLegacyLaunchers();
      let toolbar = shellState.v2Toolbar || document.getElementById(V2_TOOLBAR_ID);
      let changed = false;
      if (!toolbar) {
        toolbar = createV2Toolbar();
        shellState.v2Toolbar = toolbar;
        changed = true;
      } else if (shellState.v2Toolbar !== toolbar) {
        shellState.v2Toolbar = toolbar;
        if (!shellState.v2Buttons.size) {
          shellState.v2Buttons.clear();
          for (const button of toolbar.querySelectorAll("[data-v2-panel]")) {
            shellState.v2Buttons.set(button.dataset.v2Panel, button);
          }
        }
        if (!shellState.v2FunctionButtons.size) {
          shellState.v2FunctionButtons.clear();
          for (const button of toolbar.querySelectorAll("[data-v2-function]")) {
            shellState.v2FunctionButtons.set(button.dataset.v2Function, button);
          }
          shellState.v2MoreButton = toolbar.querySelector(`#${MORE_BUTTON_ID}`);
          applyFunctionVisibility();
        }
      }
      const bot = document.getElementById("chat-room-bot");
      if (bot) {
        if (toolbar.parentElement !== chatDiv || toolbar.nextElementSibling !== bot) {
          chatDiv.insertBefore(toolbar, bot);
          changed = true;
        }
      } else if (toolbar.parentElement !== chatDiv) {
        chatDiv.appendChild(toolbar);
        changed = true;
      }
      if (toolbar.hidden) {
        toolbar.hidden = false;
        changed = true;
      }
      if (changed) requestChatLogResize();
      updateV2ToolbarState();
      features2.gift.updateBadge();
      features2.gift.position();
      features2.emoji.panel.position?.();
      features2.bubble.position();
    }
    function createToggleLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = TOGGLE_LAUNCHER_ID;
      button.title = "\u6536\u8D77\u6309\u94AE\u548C\u9762\u677F";
      button.setAttribute("aria-label", "\u6536\u8D77\u6216\u5C55\u5F00 FairyPost \u6309\u94AE");
      button.setAttribute("aria-expanded", "true");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M16.5 5.5 8 12l8.5 6.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
	<path d="M5.5 5.5v13" fill="none" stroke="#5b9dff" stroke-width="1.7" stroke-linecap="round"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleLauncherBar();
      });
      return button;
    }
    function createEmojiLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = EMOJI_LAUNCHER_ID;
      button.title = "\u8868\u60C5\u5305";
      button.setAttribute("aria-label", "\u8868\u60C5\u5305");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<circle cx="8.7" cy="10.2" r="1.1" fill="currentColor"/>
	<circle cx="15.3" cy="10.2" r="1.1" fill="currentColor"/>
	<path d="M8 14.2c1.2 1.5 2.5 2.2 4 2.2s2.8-.7 4-2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        features2.emoji.toggle();
      });
      return button;
    }
    function createShareLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = SHARE_LAUNCHER_ID;
      button.title = "\u5206\u4EABFairyPost";
      button.setAttribute("aria-label", "\u5206\u4EABFairyPost");
      button.setAttribute("aria-haspopup", "menu");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.8-2.8a4.2 4.2 0 0 0-5.9-5.9l-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	<path d="M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.8 2.8a4.2 4.2 0 0 0 5.9 5.9l1.5-1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        features2.share.toggle(button);
      });
      return button;
    }
    function createLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = LAUNCHER_ID;
      button.title = "FairyPost \u6D82\u9E26\u677F";
      button.setAttribute("aria-label", "FairyPost \u6D82\u9E26\u677F");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.1 0 2-.9 2-2 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h1.6a5.4 5.4 0 0 0 5.4-5.4C22 5.5 17.5 2.8 12 2.8Z"
		fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<circle cx="7.4" cy="10.2" r="1.4" fill="#ff5d5d"/>
	<circle cx="10.2" cy="6.8" r="1.4" fill="#ffd166"/>
	<circle cx="14.4" cy="7.2" r="1.4" fill="#4cd964"/>
	<circle cx="17.2" cy="10.8" r="1.4" fill="#5b9dff"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        features2.doodle.toggle();
      });
      return button;
    }
    function createFileLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = FILE_LAUNCHER_ID;
      button.title = "FairyPost \u6587\u4EF6\u4F20\u8F93";
      button.setAttribute("aria-label", "FairyPost \u6587\u4EF6\u4F20\u8F93");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M3.2 6.4h6.2l1.7 2h9.7v9.2a1.8 1.8 0 0 1-1.8 1.8H3.2a1.8 1.8 0 0 1-1.8-1.8V8.2a1.8 1.8 0 0 1 1.8-1.8Z"
		fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M1.8 9.4h18.2" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.75"/>
	<path d="M13.5 12.1v4.2M11.4 14.2h4.2" fill="none" stroke="#5b9dff" stroke-width="1.8" stroke-linecap="round"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        features2.file.toggle();
      });
      return button;
    }
    function createVoiceLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = VOICE_LAUNCHER_ID;
      button.title = "FairyPost \u8BED\u97F3";
      button.setAttribute("aria-label", "FairyPost \u8BED\u97F3");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<rect x="9" y="3" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v3M8.5 20h7"
		fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
	<path d="M12 5.5v4" fill="none" stroke="#5b9dff" stroke-width="1.5" stroke-linecap="round"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        features2.voice.toggle();
      });
      return button;
    }
    function createRedPacketLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = RED_PACKET_LAUNCHER_ID;
      button.title = "FairyPost \u7EA2\u5305";
      button.setAttribute("aria-label", "FairyPost \u7EA2\u5305");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<path d="m4.5 6.2 7.5 5.8 7.5-5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
	<path d="M8 13.2h8M9.5 16h5" fill="none" stroke="#ffd166" stroke-width="1.6" stroke-linecap="round"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        features2.redPacket.toggle();
      });
      return button;
    }
    function createScratchCardLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = SCRATCH_CARD_LAUNCHER_ID;
      button.title = "FairyPost\u522E\u522E\u5361";
      button.setAttribute("aria-label", "FairyPost\u522E\u522E\u5361");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = scratchCardIcon();
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        features2.scratchCard.toggle();
      });
      return button;
    }
    function createCacheLauncher() {
      injectStyle();
      const button = document.createElement("button");
      button.type = "button";
      button.id = CACHE_LAUNCHER_ID;
      button.title = "\u6E05\u9664\u7F13\u5B58";
      button.setAttribute("aria-label", "\u6E05\u9664\u7F13\u5B58");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4 7.2h16M9.2 7.2V4.8h5.6v2.4M6.6 7.2l1 12.1h8.8l1-12.1"
		fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>
	<path d="M10 10.4v5.6M14 10.4v5.6" fill="none" stroke="#ff9b6b" stroke-width="1.5" stroke-linecap="round"/>
	</svg>`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        features2.cache.open();
      });
      return button;
    }
    function isEmbedded() {
      return shellState.uiMode === "embedded";
    }
    function isFloating() {
      return shellState.uiMode === "floating";
    }
    function isToolbarTarget(target) {
      return Boolean(shellState.v2Toolbar?.contains(target));
    }
    function isLauncherTarget(key, target) {
      return Boolean(getLauncher(key)?.contains(target));
    }
    function cleanup2() {
      unsubscribeSettings?.();
      unsubscribeSettings = null;
      removeLauncher();
      shellState.style?.remove();
      shellState.style = null;
    }
    unsubscribeSettings = subscribeFairyPostSettings((settings) => {
      shellState.functionVisibility = settings.functionIcons;
      applyFunctionVisibility();
    });
    return {
      injectStyle,
      ensureLauncher,
      applyLauncherVisibility,
      toggleLauncherBar,
      removeLauncher,
      switchUiMode,
      requestChatLogResize,
      updateV2ToolbarState,
      getV2Button,
      getLauncher,
      getPanelAnchor,
      hideV2Ui,
      ensureV2Toolbar,
      isEmbedded,
      isFloating,
      isToolbarTarget,
      isLauncherTarget,
      getMorePanel: () => morePanel,
      isMoreMenuOpen,
      closeMoreMenu,
      cleanup: cleanup2
    };
  }

  // src/app.js
  var PLUGIN_HIDDEN_CONTENTS = /* @__PURE__ */ new Set([
    CONTENT,
    REQUEST_CONTENT,
    PRESENCE_CONTENT,
    RED_PACKET_CONTENT,
    RED_PACKET_CLAIM_CONTENT,
    RED_PACKET_RESULT_CONTENT,
    RED_PACKET_REJECT_CONTENT,
    SCRATCH_CARD_CONTENT,
    SCRATCH_CARD_REQUEST_CONTENT,
    SCRATCH_CARD_RESULT_CONTENT,
    SCRATCH_CARD_REJECT_CONTENT,
    MESSAGE_LIKE_CONTENT,
    MESSAGE_UNLIKE_CONTENT,
    MESSAGE_QUESTION_CONTENT,
    MESSAGE_UNQUESTION_CONTENT,
    MESSAGE_STRIKE_CONTENT,
    GIFT_CONTENT,
    GIFT_ACK_CONTENT,
    BUBBLE_CONTENT,
    BUBBLE_SETTINGS_CONTENT
  ]);
  var packetRouter = createPacketRouter();
  var panelManager = createPanelManager();
  var features = {};
  var shell = createUiShell({
    panels: panelManager,
    features,
    isActive: () => state.active,
    resetTick: () => {
      state.lastTick = 0;
    }
  });
  var busyService = {
    isSending: () => state.sending,
    setSending: (value) => {
      state.sending = Boolean(value);
    }
  };
  var uiServices = {
    injectStyle: shell.injectStyle,
    closeMenus() {
      features.doodle?.closeMenus();
    },
    toast: localToast,
    getPanelAnchor: shell.getPanelAnchor,
    getLauncher: shell.getLauncher,
    getV2Button: shell.getV2Button,
    isEmbedded: shell.isEmbedded,
    updateV2ToolbarState: shell.updateV2ToolbarState,
    refreshSendingState() {
      features.file?.updatePanel();
      features.redPacket?.updatePanel();
      features.scratchCard?.updatePanel();
    }
  };
  var featureContext = {
    panels: panelManager,
    ui: uiServices,
    busy: busyService
  };
  var doodleFeature = createDoodleFeature(featureContext);
  features.doodle = doodleFeature;
  var shareFeature = createShareFeature(featureContext);
  features.share = shareFeature;
  var cacheFeature = createCacheFeature(featureContext, {
    clearOldMedia,
    purgeOldGifts,
    cleanupBubbleImageCache
  });
  features.cache = cacheFeature;
  var reactions = createReactionsFeature({
    continueDrawingFromCard: doodleFeature.continueDrawingFromCard
  });
  var redPacketFeature = createRedPacketFeature(featureContext);
  var scratchCardFeature = createScratchCardFeature(featureContext);
  var fileFeature = createFileFeature(featureContext);
  var voiceFeature = createVoiceFeature(featureContext);
  var emojiFeature = createEmojiFeature(featureContext);
  features.redPacket = redPacketFeature;
  features.scratchCard = scratchCardFeature;
  features.file = fileFeature;
  features.voice = voiceFeature;
  features.emoji = emojiFeature;
  features.gift = {
    createLauncher: createGiftLauncher,
    toggle: toggleGiftPanel,
    toggleReceived: toggleReceivedGiftPanel,
    close: closeGiftUi,
    closePicker: closeGiftPicker,
    closeConfirm: closeGiftConfirm,
    isOpen: isGiftUiOpen,
    isSendOpen: isGiftSendPanelOpen,
    isReceivedOpen: isGiftReceivedPanelOpen,
    escape: escapeGiftUi,
    updateBadge: updateGiftBadge,
    position: positionGiftPanels,
    isTarget: isGiftUiTarget,
    icon: giftIcon,
    cleanup: cleanupGiftUi
  };
  features.bubble = {
    createLauncher: createBubbleLauncher,
    toggle: toggleBubblePanel,
    close: closeBubbleUi,
    isOpen: isBubblePanelOpen,
    isTarget: isBubbleUiTarget,
    position: positionBubblePanelUi,
    cleanup: cleanupBubbleUi,
    icon: bubbleIcon
  };
  var preferenceSettingsFeature = createPreferenceSettingsFeature(featureContext);
  function parseModVersion(value) {
    const match = /^(\d+)\.(\d+)\.(\d+)/.exec(String(value || ""));
    if (!match) return null;
    return {
      major: Number(match[1]),
      minor: Number(match[2]),
      patch: Number(match[3])
    };
  }
  var CURRENT_MOD_VERSION = parseModVersion(MOD_VERSION);
  function isSameMinorVersion(value) {
    const version = parseModVersion(value);
    if (!version || !CURRENT_MOD_VERSION) return false;
    return version.major === CURRENT_MOD_VERSION.major && version.minor === CURRENT_MOD_VERSION.minor;
  }
  function findPluginEntry(data) {
    if (!data || !Array.isArray(data.Dictionary)) return null;
    return data.Dictionary.find((item) => item && item.Tag === data.Content) || null;
  }
  function observePluginPeer(data, sender) {
    if (!data || data.Type !== "Hidden") return;
    if (!PLUGIN_HIDDEN_CONTENTS.has(data.Content)) return;
    const member = Number(sender?.MemberNumber) || 0;
    if (!member) return;
    const entry = findPluginEntry(data);
    if (!entry || !parseModVersion(entry.MV)) return;
    markPeer(member, String(entry.MV));
  }
  function shouldIgnorePluginPacket(data) {
    if (!data || !PLUGIN_HIDDEN_CONTENTS.has(data.Content)) return false;
    if (data.Content === PRESENCE_CONTENT) return false;
    const entry = findPluginEntry(data);
    return !entry || !isSameMinorVersion(entry.MV);
  }
  function localToast(text) {
    if (doodleFeature.isOpen() && doodleFeature.showStatus(text)) return;
    try {
      if (typeof ChatRoomSendLocal === "function") ChatRoomSendLocal(String(text));
    } catch {
    }
  }
  function onDocumentFocusIn(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("#InputChat")) shareFeature.hideToast();
  }
  function closeOtherPanelsForGift2() {
    panelManager.closeAll("gift");
  }
  function closeOtherPanelsForBubble2() {
    panelManager.closeAll("bubble");
  }
  function registerPanels() {
    panelManager.register("doodle", doodleFeature.panel);
    panelManager.register("share", shareFeature.panel);
    panelManager.register("file", fileFeature.panel);
    panelManager.register("voice", voiceFeature.panel);
    panelManager.register("redpacket", redPacketFeature.panel);
    panelManager.register("scratchcard", scratchCardFeature.panel);
    panelManager.register("gift", {
      isOpen: isGiftUiOpen,
      close: closeGiftUi,
      position: positionGiftPanels,
      isTarget: (target) => Boolean(
        isGiftUiTarget(target) || shell.getLauncher("gift")?.contains(target) || shell.getLauncher("received-gift")?.contains(target)
      )
    });
    panelManager.register("emoji", emojiFeature.panel);
    panelManager.register("bubble", {
      isOpen: isBubblePanelOpen,
      close: closeBubbleUi,
      position: positionBubblePanelUi,
      isTarget: isBubbleUiTarget
    });
    panelManager.register("more", shell.getMorePanel());
  }
  function registerPacketRoutes() {
    const route = (content, handler) => packetRouter.register(content, handler);
    route(PRESENCE_CONTENT, handlePresence);
    for (const [content, handler] of redPacketFeature.routes) route(content, handler);
    for (const [content, handler] of scratchCardFeature.routes) route(content, handler);
    for (const [content, handler] of reactions.routes) route(content, handler);
    route(GIFT_CONTENT, handleGiftPacket);
    route(GIFT_ACK_CONTENT, handleGiftAckPacket);
    route(BUBBLE_CONTENT, handleBubblePacket);
    route(BUBBLE_SETTINGS_CONTENT, handleBubbleSettingsPacket);
    route(REQUEST_CONTENT, handleRequestPacket);
    route(CONTENT, handleTransferPacket);
  }
  function onHiddenMessage(data, sender) {
    if (!state.active) return false;
    if (!data || data.Type !== "Hidden") return false;
    observePluginPeer(data, sender);
    if (shouldIgnorePluginPacket(data)) return true;
    return packetRouter.dispatch(data.Content, data, sender);
  }
  function onDocumentPointerDown(event) {
    if (cacheFeature.isOpen()) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (target instanceof Element && target.closest(".contextual-menu, .contextual-menu-backdrop")) return;
    shareFeature.closeIfOutside(target);
    if (!panelManager.isAnyOpen()) return;
    doodleFeature.closeActiveMenuOutside(target);
    const insideV2Toolbar = shell.isToolbarTarget(target);
    const insideCacheLauncher = shell.isLauncherTarget("cache", target);
    const insideShare = shareFeature.isTarget(target);
    if (insideV2Toolbar || insideCacheLauncher || insideShare) return;
    if (panelManager.isInsideAny(target)) return;
    panelManager.closeAll();
  }
  function isEditableTarget(target) {
    if (!(target instanceof Element)) return false;
    if (target.closest("input, textarea, select")) return true;
    return Boolean(target.isContentEditable || target.closest("[contenteditable]"));
  }
  function handleBoardShortcut(event) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return false;
    const key = String(event.key || "").toLowerCase();
    const action = {
      KeyC: "copy",
      KeyV: "paste",
      KeyZ: "undo"
    }[event.code] || {
      c: "copy",
      v: "paste",
      z: "undo"
    }[key];
    if (!action) return false;
    if (isEditableTarget(event.target)) return false;
    if (isBubblePanelOpen()) {
      if (action === "copy") void copyBubbleBoardToClipboard();
      else if (action === "paste") void insertBubbleImageFromClipboard();
      else undoBubble();
    } else if (doodleFeature.isOpen()) {
      if (action === "copy") void doodleFeature.copyBoard();
      else if (action === "paste") void doodleFeature.pasteBoard();
      else doodleFeature.undo();
    } else {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    return true;
  }
  function onDocumentKeyDown(event) {
    if (handleBoardShortcut(event)) return;
    if (event.key !== "Escape") return;
    if (window.ContextualMenu?.isOpen?.()) return;
    if (shareFeature.isOpen()) {
      shareFeature.close();
      return;
    }
    if (shell.isMoreMenuOpen()) {
      shell.closeMoreMenu();
      return;
    }
    if (escapeGiftUi()) return;
    if (emojiFeature.isOpen()) {
      emojiFeature.close();
      return;
    }
    if (isBubblePanelOpen()) {
      closeBubbleUi();
      return;
    }
    if (cacheFeature.isOpen()) {
      cacheFeature.close();
      return;
    }
    if (voiceFeature.isOpen()) {
      voiceFeature.close();
      return;
    }
    if (redPacketFeature.isOpen()) {
      redPacketFeature.close();
      return;
    }
    if (scratchCardFeature.isOpen()) {
      scratchCardFeature.close();
      return;
    }
    if (fileFeature.isOpen()) {
      fileFeature.close();
      return;
    }
    doodleFeature.escape();
  }
  function onWindowResize() {
    doodleFeature.closeMenus();
    shareFeature.close();
    shell.ensureLauncher();
    panelManager.positionOpen();
    doodleFeature.updateTextOverlay();
  }
  function uiTick() {
    if (!state.active) return;
    const now = Date.now();
    if (now - state.lastTick < 200) return;
    state.lastTick = now;
    const wrapper = document.getElementById("chat-room-wrapper");
    const chatDiv = document.getElementById("chat-room-div");
    if (!wrapper || wrapper.hasAttribute("hidden") || !chatDiv || chatDiv.hasAttribute("hidden")) {
      if (shell.isFloating()) return;
      shell.hideV2Ui();
      return;
    }
    shell.ensureLauncher();
    panelManager.positionOpen();
    panelManager.tickOpen();
    shell.updateV2ToolbarState();
    features.gift.updateBadge();
  }
  function cleanup() {
    state.active = false;
    clearTransferState();
    try {
      state.mod?.unload?.();
    } catch (error) {
      console.warn("[FairyPost] mod unload failed", error);
    }
    state.mod = null;
    cleanupPeerPresence();
    reactions.cleanup();
    doodleFeature.cleanup();
    fileFeature.cleanup();
    voiceFeature.cleanup();
    redPacketFeature.cleanup();
    scratchCardFeature.cleanup();
    cacheFeature.close();
    cleanupGiftUi();
    emojiFeature.cleanup();
    cleanupBubbleUi();
    shareFeature.cleanup();
    clearMediaCardRegistry();
    cacheFeature.cleanup();
    shell.cleanup();
    if (state.docPointerHandler) {
      document.removeEventListener("pointerdown", state.docPointerHandler, true);
      state.docPointerHandler = null;
    }
    if (state.keyHandler) {
      document.removeEventListener("keydown", state.keyHandler, true);
      state.keyHandler = null;
    }
    if (state.focusHandler) {
      document.removeEventListener("focusin", state.focusHandler, true);
      state.focusHandler = null;
    }
    if (state.resizeHandler) {
      window.removeEventListener("resize", state.resizeHandler);
      state.resizeHandler = null;
    }
    preferenceSettingsFeature.cleanup();
  }
  function installHooks(api) {
    const hook = (name, priority, handler) => {
      try {
        api.hookFunction(name, priority, handler);
      } catch (error) {
        console.warn(`[FairyPost] hook ${name} failed`, error);
      }
    };
    hook("ChatRoomLoad", 10, (args, next) => {
      const result = next(args);
      Promise.resolve(result).then(() => shell.ensureLauncher()).catch(() => {
      });
      return result;
    });
    hook("ChatRoomRun", 10, (args, next) => {
      const result = next(args);
      uiTick();
      return result;
    });
    hook("ChatRoomUnload", 10, (args, next) => {
      if (shell.isEmbedded()) {
        doodleFeature.close();
        fileFeature.close();
        voiceFeature.cleanup();
        redPacketFeature.cleanup();
        scratchCardFeature.cleanup();
        cacheFeature.close();
        closeGiftUi();
        emojiFeature.close();
        closeBubbleUi();
        shell.removeLauncher();
      }
      clearTransferState();
      return next(args);
    });
    hook("ChatRoomLeave", 5, (args, next) => {
      doodleFeature.close();
      fileFeature.close();
      voiceFeature.cleanup();
      redPacketFeature.cleanup();
      scratchCardFeature.cleanup();
      reactions.clear();
      cacheFeature.close();
      cleanupGiftUi({ preserveReceived: true });
      emojiFeature.cleanup();
      cleanupBubbleUi();
      shareFeature.close();
      shell.removeLauncher();
      return next(args);
    });
    installPeerHooks(api);
    installBubbleHooks(api);
    hook("ServerAccountQueryResult", 10, (args, next) => {
      const result = next(args);
      try {
        handleGiftAccountQueryResult(args[0]);
      } catch {
      }
      return result;
    });
    hook("ServerAccountBeep", 10, (args, next) => {
      const result = next(args);
      try {
        handleGiftBeepPacket(args[0]);
      } catch {
      }
      return result;
    });
  }
  function registerMessageHandler() {
    ChatRoomRegisterMessageHandler({
      Description: "FairyPost messages",
      Priority: -5,
      Callback: (data, sender) => onHiddenMessage(data, sender)
    });
  }
  function init() {
    const mod = window.bcModSdk.registerMod({
      name: MOD_NAME,
      fullName: MOD_FULL_NAME,
      version: MOD_VERSION,
      repository: SHARE_GITHUB_TEXT
    }, { allowReplace: true });
    state.mod = mod;
    const api = typeof mod.api?.hookFunction === "function" ? mod.api : mod;
    state.api = api;
    shell.injectStyle();
    installHooks(api);
    registerPanels();
    setGiftPanelCloseOthers(closeOtherPanelsForGift2);
    setBubblePanelCloseOthers(closeOtherPanelsForBubble2);
    registerPacketRoutes();
    try {
      registerMessageHandler();
    } catch (error) {
      console.error("[FairyPost] message handler registration failed", error);
    }
    reactions.installMenu();
    preferenceSettingsFeature.register();
    state.docPointerHandler = onDocumentPointerDown;
    state.keyHandler = onDocumentKeyDown;
    state.focusHandler = onDocumentFocusIn;
    state.resizeHandler = onWindowResize;
    document.addEventListener("pointerdown", state.docPointerHandler, true);
    document.addEventListener("keydown", state.keyHandler, true);
    document.addEventListener("focusin", state.focusHandler, true);
    window.addEventListener("resize", state.resizeHandler);
    window.addEventListener("beforeunload", cleanup, { once: true });
    setTimeout(() => shell.ensureLauncher(), 0);
    console.info(`[FairyPost] loaded v${MOD_VERSION}`);
  }
  async function boot() {
    for (let i = 0; i < 300 && !window.bcModSdk; i++) {
      await sleep(100);
    }
    if (!window.bcModSdk) {
      console.warn("[FairyPost] bcModSdk not found, plugin disabled");
      return;
    }
    await Promise.race([
      window.GameReadyState?.load ?? Promise.resolve(),
      sleep(15e3)
    ]).catch(() => {
    });
    for (let i = 0; i < 100 && typeof ChatRoomRegisterMessageHandler !== "function"; i++) {
      await sleep(100);
    }
    if (typeof ChatRoomRegisterMessageHandler !== "function") {
      console.warn("[FairyPost] ChatRoomRegisterMessageHandler not found, plugin disabled");
      return;
    }
    try {
      init();
    } catch (error) {
      console.error("[FairyPost] init failed", error);
    }
  }
  var previousInstance = window.__FairyPost;
  if (previousInstance && typeof previousInstance.destroy === "function") {
    try {
      previousInstance.destroy();
    } catch (error) {
      console.warn("[FairyPost] previous instance cleanup failed", error);
    }
  }
  window.__FairyPost = {
    open: () => doodleFeature.open(),
    close: () => doodleFeature.close(),
    clear: () => doodleFeature.resetCanvas(),
    send: () => doodleFeature.sendDoodle(),
    destroy: cleanup,
    state: () => {
      const doodle = doodleFeature.getState();
      const transferStats = getTransferStats();
      return {
        version: MOD_VERSION,
        inRoom: Boolean(window.ChatRoomData),
        open: doodle.open,
        boardW: doodle.boardW,
        boardH: doodle.boardH,
        dirty: doodle.dirty,
        sending: state.sending,
        imageLoading: doodle.imageLoading,
        textSize: doodle.textSize,
        texting: doodle.texting,
        textStage: doodle.textStage,
        placementStage: doodle.placementStage,
        fileOpen: fileFeature.isOpen(),
        fileSelected: fileFeature.hasSelection(),
        fileSize: fileFeature.getSelectedSize(),
        mediaCards: getMediaCardCount(),
        cacheOpen: cacheFeature.isOpen(),
        peers: getPeerCount(),
        peerIcons: getPeerIconCount(),
        incomingTransfers: transferStats.incoming,
        outgoingTransfers: transferStats.outgoing,
        registered: Boolean(state.mod)
      };
    }
  };
  function startApp() {
    void boot();
  }

  // src/main.js
  startApp();
})();
