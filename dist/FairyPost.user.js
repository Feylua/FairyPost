// ==UserScript==
// @name         FairyPost
// @namespace    fairy-post
// @version      1.6.5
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
  var MOD_VERSION = "1.6.5";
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
    emojiPanel: null,
    emojiItems: [],
    emojiRevision: "",
    emojiLoaded: false,
    emojiLoading: false,
    emojiLoadPromise: null,
    emojiSending: false,
    v2Toolbar: null,
    v2Buttons: /* @__PURE__ */ new Map(),
    fileLauncher: null,
    voiceLauncher: null,
    redPacketLauncher: null,
    scratchCardLauncher: null,
    cacheLauncher: null,
    giftLauncher: null,
    receivedGiftLauncher: null,
    shareLauncher: null,
    shareMenu: null,
    giftPanel: null,
    receivedGiftPanel: null,
    giftPicker: null,
    giftPanelHiddenByPicker: false,
    giftPickerAnchor: "send",
    giftPickerLayout: "list",
    giftConfirm: null,
    giftDraft: {
      target: null,
      item: null,
      status: "",
      targetSource: null
    },
    receivedGifts: [],
    giftPickerMode: null,
    giftPickerContext: null,
    giftConfirmContext: null,
    cacheModal: null,
    redPacketPanel: null,
    scratchCardPanel: null,
    outgoingRedPackets: /* @__PURE__ */ new Map(),
    incomingRedPackets: /* @__PURE__ */ new Map(),
    outgoingScratchCards: /* @__PURE__ */ new Map(),
    incomingScratchCards: /* @__PURE__ */ new Map(),
    contextualMenuApi: null,
    messageLikes: /* @__PURE__ */ new Map(),
    messageQuestions: /* @__PURE__ */ new Map(),
    struckMessages: /* @__PURE__ */ new Set(),
    mediaCards: /* @__PURE__ */ new Set(),
    panel: null,
    filePanel: null,
    voicePanel: null,
    voiceClip: null,
    voiceRecording: null,
    voiceTimer: null,
    fileInput: null,
    fileSelection: null,
    fileLoading: false,
    fileLoadId: 0,
    style: null,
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
    historyLimit: 3,
    drawing: false,
    dirty: false,
    sending: false,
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
    sizeMeterTimer: null,
    incomingTransfers: /* @__PURE__ */ new Map(),
    outgoingTransfers: /* @__PURE__ */ new Map(),
    completedTransfers: /* @__PURE__ */ new Set(),
    presence: /* @__PURE__ */ new Map(),
    iconRects: [],
    lastIconAt: /* @__PURE__ */ new Map(),
    drawnPeers: /* @__PURE__ */ new Set(),
    peerTooltip: null,
    peerStatusHookInstalled: false,
    peerStatusDraws: 0,
    peerDrawStats: { status: 0, errors: 0 },
    lastTick: 0,
    docPointerHandler: null,
    keyHandler: null,
    focusHandler: null,
    resizeHandler: null
  };

  // src/core/image.js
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

  // src/core/utils.js
  var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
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
  function appendChatCard(card) {
    const log = document.getElementById("TextAreaChatLog");
    if (!log) return;
    if (typeof ChatRoomAppendChat === "function") {
      ChatRoomAppendChat(card);
    } else {
      log.appendChild(card);
    }
  }
  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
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
    const maxChunks = kind === "doodle" ? Math.ceil(MAX_B64_CHARS / CHUNK_B64_CHARS) : kind === "emoji" ? 1 : MAX_CHUNKS;
    if (!Number.isInteger(index) || index < 0) return null;
    if (!Number.isInteger(count) || count < 1 || count > maxChunks) return null;
    if (index >= count) return null;
    if (!Number.isInteger(total) || total < 1 || total > maxTotal) return null;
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

  // src/ui/styles.css
  var styles_default = '#fairy-post-toggle-launcher,\n#fairy-post-emoji-launcher,\n#fairy-post-bubble-launcher,\n#fairy-post-share-launcher,\n#fairy-post-launcher,\n#fairy-post-file-launcher,\n#fairy-post-voice-launcher,\n#fairy-post-redpacket-launcher,\n#fairy-post-scratchcard-launcher,\n#fairy-post-gift-launcher,\n#fairy-post-received-gift-launcher,\n#fairy-post-ui-switch-launcher,\n#fairy-post-cache-launcher {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 34px;\n	height: 34px;\n	padding: 0;\n	margin: 0;\n	border: 1px solid #666;\n	border-radius: 6px;\n	background: rgba(30, 30, 38, 0.92);\n	color: #fff;\n	cursor: pointer;\n	display: none;\n	align-items: center;\n	justify-content: center;\n	z-index: 40;\n	pointer-events: auto;\n	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);\n	opacity: 0.92;\n	visibility: hidden;\n}\n#fairy-post-toggle-launcher:hover,\n#fairy-post-emoji-launcher:hover,\n#fairy-post-bubble-launcher:hover,\n#fairy-post-share-launcher:hover,\n#fairy-post-launcher:hover,\n#fairy-post-file-launcher:hover,\n#fairy-post-voice-launcher:hover,\n#fairy-post-redpacket-launcher:hover,\n#fairy-post-scratchcard-launcher:hover,\n#fairy-post-gift-launcher:hover,\n#fairy-post-received-gift-launcher:hover,\n#fairy-post-ui-switch-launcher:hover,\n#fairy-post-cache-launcher:hover {\n	background: #3a3a46;\n	opacity: 1;\n}\n#fairy-post-launcher[aria-expanded="true"],\n#fairy-post-file-launcher[aria-expanded="true"],\n#fairy-post-voice-launcher[aria-expanded="true"],\n#fairy-post-redpacket-launcher[aria-expanded="true"],\n#fairy-post-scratchcard-launcher[aria-expanded="true"],\n#fairy-post-cache-launcher[aria-expanded="true"] {\n	background: #3d6df0;\n	border-color: #7a9cff;\n	opacity: 1;\n}\n#fairy-post-toggle-launcher svg,\n#fairy-post-emoji-launcher svg,\n#fairy-post-bubble-launcher svg,\n#fairy-post-share-launcher svg,\n#fairy-post-launcher svg,\n#fairy-post-file-launcher svg,\n#fairy-post-voice-launcher svg,\n#fairy-post-redpacket-launcher svg,\n#fairy-post-scratchcard-launcher svg,\n#fairy-post-gift-launcher svg,\n#fairy-post-received-gift-launcher svg,\n#fairy-post-ui-switch-launcher svg,\n#fairy-post-cache-launcher svg {\n	display: block;\n	width: 22px;\n	height: 22px;\n	pointer-events: none;\n}\n#fairy-post-toggle-launcher svg {\n	transition: transform 0.15s ease;\n}\n#fairy-post-toggle-launcher.collapsed svg {\n	transform: rotate(180deg);\n}\n\n#fairy-post-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 600px;\n	max-width: calc(100vw - 16px);\n	background: transparent;\n	border: none;\n	box-shadow: none;\n	overflow: visible;\n	z-index: 100000;\n	font-family: Arial, Helvetica, sans-serif;\n	visibility: visible;\n	display: flow-root;\n}\n#fairy-post-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-file-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 460px;\n	max-width: calc(100vw - 16px);\n	padding: 10px;\n	background: #2b2b34;\n	border: 1px solid #555;\n	border-radius: 8px;\n	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100000;\n	display: block;\n}\n#fairy-post-file-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-file-panel .fairy-post-file-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	font-size: 13px;\n	font-weight: bold;\n	color: #fff;\n	margin-bottom: 8px;\n}\n#fairy-post-file-panel .fairy-post-file-close {\n	width: 26px;\n	height: 24px;\n	padding: 0;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font-size: 16px;\n	line-height: 1;\n}\n#fairy-post-file-panel .fairy-post-file-preview {\n	min-height: 54px;\n	padding: 8px;\n	background: #222229;\n	border: 1px solid #444;\n	border-radius: 5px;\n	box-sizing: border-box;\n}\n#fairy-post-file-panel .fairy-post-file-name {\n	font-size: 13px;\n	font-weight: bold;\n	color: #fff;\n	word-break: break-all;\n}\n#fairy-post-file-panel .fairy-post-file-meta {\n	margin-top: 4px;\n	font-size: 11px;\n	color: #aaa;\n	word-break: break-word;\n}\n#fairy-post-file-panel .fairy-post-file-actions {\n	display: flex;\n	align-items: center;\n	gap: 8px;\n	margin-top: 10px;\n}\n#fairy-post-file-panel .fairy-post-file-actions button {\n	height: 30px;\n	padding: 0 11px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-file-panel .fairy-post-file-actions button:hover {\n	background: #4a4a58;\n}\n#fairy-post-file-panel .fairy-post-file-actions button:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-file-panel #fairy-post-file-send {\n	margin-left: 0;\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-file-panel #fairy-post-file-send:hover {\n	background: #4f7df5;\n}\n#fairy-post-file-panel .fairy-post-file-status {\n	margin-top: 8px;\n	font-size: 11px;\n	line-height: 1.3;\n	color: #ffb3b3;\n	white-space: pre-wrap;\n	word-break: break-word;\n}\n#fairy-post-file-panel .fairy-post-file-status[hidden] {\n	display: none !important;\n}\n#fairy-post-file-panel .fairy-post-file-size-meter {\n	flex: 0 1 112px;\n	display: flex;\n	flex-direction: column;\n	justify-content: center;\n	gap: 3px;\n	width: 112px;\n	min-width: 96px;\n	margin-left: auto;\n	box-sizing: border-box;\n}\n.fairy-post-file-size-track {\n	width: 100%;\n	height: 6px;\n	background: #17171d;\n	border: 1px solid #555;\n	border-radius: 3px;\n	overflow: hidden;\n	box-sizing: border-box;\n}\n.fairy-post-file-size-fill {\n	width: 0%;\n	height: 100%;\n	background: #43a047;\n	transition: width 0.15s linear, background-color 0.15s linear;\n}\n.fairy-post-file-size-text {\n	color: #bbb;\n	font: 10px/1.1 Arial, Helvetica, sans-serif;\n	text-align: right;\n	white-space: nowrap;\n}\n#fairy-post-file-input {\n	position: fixed;\n	left: -10000px;\n	top: 0;\n	width: 1px;\n	height: 1px;\n	opacity: 0;\n	pointer-events: none;\n}\n#fairy-post-board {\n	position: relative;\n	width: 100%;\n	max-width: 100%;\n	aspect-ratio: 600 / 360;\n}\n#fairy-post-resize-handle {\n	position: absolute;\n	top: 0;\n	right: 0;\n	width: 20px;\n	height: 20px;\n	z-index: 8;\n	cursor: nesw-resize;\n	touch-action: none;\n	border-top-right-radius: 6px;\n	background: linear-gradient(135deg, transparent 0%, transparent 52%, rgba(61, 109, 240, 0.9) 53%, rgba(61, 109, 240, 0.9) 100%);\n	opacity: 0.75;\n}\n#fairy-post-resize-handle:hover {\n	opacity: 1;\n}\n#fairy-post-resize-handle::after {\n	content: "";\n	position: absolute;\n	top: 4px;\n	right: 4px;\n	width: 8px;\n	height: 8px;\n	border-top: 2px solid #fff;\n	border-right: 2px solid #fff;\n	box-sizing: border-box;\n}\n#fairy-post-panel.fairy-post-placing #fairy-post-resize-handle {\n	display: none;\n}\n#fairy-post-panel.fairy-post-resizing {\n	user-select: none;\n}\n#fairy-post-text-overlay {\n	position: absolute;\n	z-index: 10;\n	box-sizing: border-box;\n	border: 1px dashed #7a9cff;\n	background: rgba(61, 109, 240, 0.08);\n	transform-origin: center center;\n	touch-action: none;\n	overflow: visible;\n}\n#fairy-post-text-overlay[hidden] {\n	display: none !important;\n}\n#fairy-post-text-overlay.stage2 {\n	border-color: #ffd166;\n	cursor: grab;\n}\n#fairy-post-text-overlay.stage2.rotating {\n	cursor: grabbing;\n}\n#fairy-post-text-content {\n	width: 100%;\n	height: 100%;\n	box-sizing: border-box;\n	outline: none;\n	overflow: hidden;\n	white-space: pre;\n	word-break: normal;\n	cursor: text;\n}\n#fairy-post-text-overlay.stage2 #fairy-post-text-content {\n	cursor: grab;\n	user-select: none;\n}\n#fairy-post-text-content:empty::before {\n	content: attr(data-placeholder);\n	color: rgba(160, 160, 170, 0.85);\n	pointer-events: none;\n}\n#fairy-post-text-drag {\n	position: absolute;\n	left: 0;\n	top: -23px;\n	height: 18px;\n	padding: 0 7px;\n	border: 1px solid #5b86ff;\n	border-radius: 4px;\n	background: #2b2b34;\n	color: #dbe6ff;\n	cursor: move;\n	font: 11px/16px Arial, Helvetica, sans-serif;\n	user-select: none;\n	white-space: nowrap;\n}\n#fairy-post-text-rotate {\n	position: absolute;\n	right: -12px;\n	top: -12px;\n	width: 24px;\n	height: 24px;\n	border: 1px solid #ffd166;\n	border-radius: 50%;\n	background: #2b2b34;\n	color: #ffd166;\n	cursor: grab;\n	font: 16px/22px Arial, Helvetica, sans-serif;\n	text-align: center;\n	user-select: none;\n}\n#fairy-post-text-rotate[hidden] {\n	display: none !important;\n}\n#fairy-post-toolbar button[hidden] {\n	display: none !important;\n}\n#fairy-post-canvas {\n	display: block;\n	position: absolute;\n	inset: 0;\n	width: 100%;\n	height: 100%;\n	background: #fff;\n	cursor: crosshair;\n	touch-action: none;\n	border: none;\n	border-radius: 6px;\n	box-shadow: 0 0 0 1px #666, 0 8px 30px rgba(0, 0, 0, 0.55);\n}\n#fairy-post-stage {\n	display: block;\n	position: absolute;\n	inset: 0;\n	width: 100%;\n	height: 100%;\n	z-index: 5;\n	cursor: default;\n	touch-action: none;\n	border-radius: 6px;\n}\n#fairy-post-stage[hidden],\n#fairy-post-toolbar[hidden],\n#fairy-post-placement-bar[hidden] {\n	display: none !important;\n}\n#fairy-post-image-input {\n	position: fixed;\n	left: -10000px;\n	top: 0;\n	width: 1px;\n	height: 1px;\n	opacity: 0;\n	pointer-events: none;\n}\n#fairy-post-toolbar {\n	display: flex;\n	position: relative;\n	align-items: center;\n	gap: 8px;\n	width: 100%;\n	height: 44px;\n	padding: 0 10px;\n	margin-top: 8px;\n	background: #2b2b34;\n	color: #ddd;\n	box-sizing: border-box;\n	border: 1px solid #555;\n	border-radius: 6px;\n	box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);\n}\n#fairy-post-toolbar button {\n	height: 28px;\n	padding: 0 10px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-toolbar button:hover {\n	background: #4a4a58;\n}\n#fairy-post-toolbar button:active {\n	transform: translateY(1px);\n}\n#fairy-post-toolbar button[data-action="close"] {\n	width: 28px;\n	padding: 0;\n	font-size: 18px;\n	line-height: 1;\n}\n#fairy-post-toolbar button[data-action="image"] {\n	width: 34px;\n	padding: 0;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n}\n#fairy-post-toolbar button[data-action="image"] svg {\n	display: block;\n	width: 20px;\n	height: 20px;\n	pointer-events: none;\n}\n#fairy-post-toolbar button[data-action="send"] {\n	margin-left: 0;\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-toolbar button[data-action="send"]:hover {\n	background: #4f7df5;\n}\n#fairy-post-toolbar button:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n	transform: none;\n}\n#fairy-post-toolbar button[data-menu] {\n	display: flex;\n	align-items: center;\n	gap: 6px;\n	white-space: nowrap;\n}\n#fairy-post-toolbar button[data-menu][aria-expanded="true"] {\n	background: #3d6df0;\n	border-color: #7a9cff;\n}\n#fairy-post-size-meter {\n	margin-left: auto;\n	display: flex;\n	flex-direction: column;\n	justify-content: center;\n	gap: 3px;\n	width: 112px;\n	min-width: 96px;\n	box-sizing: border-box;\n}\n#fairy-post-size-track {\n	width: 100%;\n	height: 6px;\n	background: #17171d;\n	border: 1px solid #555;\n	border-radius: 3px;\n	overflow: hidden;\n	box-sizing: border-box;\n}\n#fairy-post-size-fill {\n	width: 0%;\n	height: 100%;\n	background: #43a047;\n	transition: width 0.15s linear, background-color 0.15s linear;\n}\n#fairy-post-size-text {\n	color: #bbb;\n	font: 10px/1.1 Arial, Helvetica, sans-serif;\n	text-align: right;\n	white-space: nowrap;\n}\n#fairy-post-panel.fairy-post-placing #fairy-post-toolbar button {\n	pointer-events: none;\n	opacity: 0.35;\n}\n#fairy-post-status {\n	display: flex;\n	justify-content: flex-end;\n	margin-top: 4px;\n	padding-right: 60px;\n	pointer-events: none;\n	box-sizing: border-box;\n}\n#fairy-post-status[hidden] {\n	display: none !important;\n}\n#fairy-post-status > span {\n	max-width: 100%;\n	padding: 3px 7px;\n	background: rgba(30, 30, 38, 0.94);\n	border: 1px solid #7a3b3b;\n	border-radius: 4px;\n	color: #ffb3b3;\n	font: 11px/1.3 Arial, Helvetica, sans-serif;\n	text-align: right;\n	white-space: pre-wrap;\n	word-break: break-word;\n	box-sizing: border-box;\n}\n.fairy-post-file-row {\n	display: flex;\n	align-items: center;\n	gap: 9px;\n	max-width: 100%;\n}\n.fairy-post-file-icon {\n	flex: 0 0 auto;\n	width: 34px;\n	height: 34px;\n	border-radius: 5px;\n	background: #2f3a55;\n	color: #9bb7ff;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	font-size: 18px;\n}\n.fairy-post-file-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-file-card-name {\n	font-size: 0.95em;\n	font-weight: bold;\n	color: #000;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-file-card-meta {\n	margin-top: 2px;\n	font-size: 0.82em;\n	color: #aaa;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-file-download {\n	flex: 0 0 auto;\n	padding: 4px 10px;\n	border: 1px solid #5b86ff;\n	border-radius: 4px;\n	background: #3d6df0;\n	color: #fff;\n	cursor: pointer;\n	font: 12px/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-file-download:hover {\n	background: #4f7df5;\n}\n.fairy-post-media-actions {\n	display: flex;\n	justify-content: flex-end;\n	margin-top: 4px;\n}\n.fairy-post-media-clear {\n	padding: 3px 9px;\n	border: 1px solid #775;\n	border-radius: 4px;\n	background: #302b23;\n	color: #ffd9a6;\n	cursor: pointer;\n	font: 11px/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-media-clear:hover {\n	background: #473b2c;\n}\n.fairy-post-file-clear {\n	margin-left: 6px;\n}\n.fairy-post-cleared {\n	margin-top: 4px;\n	padding: 5px 0;\n	color: #999;\n	font: italic 0.9em/1.3 Arial, Helvetica, sans-serif;\n}\n#fairy-post-voice-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 420px;\n	max-width: calc(100vw - 16px);\n	padding: 10px;\n	background: #2b2b34;\n	border: 1px solid #555;\n	border-radius: 8px;\n	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100000;\n}\n#fairy-post-voice-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-voice-panel .fairy-post-voice-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	margin-bottom: 8px;\n	font-size: 13px;\n	font-weight: bold;\n	color: #fff;\n}\n#fairy-post-voice-panel .fairy-post-voice-close {\n	width: 26px;\n	height: 24px;\n	padding: 0;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font-size: 16px;\n	line-height: 1;\n}\n#fairy-post-voice-panel .fairy-post-voice-preview {\n	min-height: 78px;\n	padding: 8px;\n	background: #222229;\n	border: 1px solid #444;\n	border-radius: 5px;\n	box-sizing: border-box;\n}\n#fairy-post-voice-time {\n	font-size: 12px;\n	color: #bbb;\n	margin-bottom: 7px;\n}\n#fairy-post-voice-audio {\n	width: 100%;\n	height: 32px;\n}\n#fairy-post-voice-audio[hidden] {\n	display: none !important;\n}\n#fairy-post-voice-panel .fairy-post-voice-actions {\n	display: flex;\n	align-items: center;\n	gap: 8px;\n	margin-top: 10px;\n}\n#fairy-post-voice-panel .fairy-post-voice-actions button {\n	height: 30px;\n	padding: 0 11px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-voice-panel .fairy-post-voice-actions button:hover {\n	background: #4a4a58;\n}\n#fairy-post-voice-panel .fairy-post-voice-actions button:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-voice-panel #fairy-post-voice-send {\n	margin-left: auto;\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-voice-panel #fairy-post-voice-send:hover {\n	background: #4f7df5;\n}\n#fairy-post-voice-panel #fairy-post-voice-record.recording {\n	background: #8e2f2f;\n	border-color: #d05a5a;\n}\n#fairy-post-voice-panel .fairy-post-voice-status {\n	margin-top: 8px;\n	font-size: 11px;\n	line-height: 1.3;\n	color: #ffb3b3;\n	white-space: pre-wrap;\n	word-break: break-word;\n}\n#fairy-post-voice-panel .fairy-post-voice-status[hidden] {\n	display: none !important;\n}\n.fairy-post-voice-row {\n	display: flex;\n	align-items: center;\n	gap: 9px;\n	max-width: 100%;\n}\n.fairy-post-voice-icon {\n	flex: 0 0 auto;\n	width: 34px;\n	height: 34px;\n	border-radius: 5px;\n	background: #3b2f4f;\n	color: #d6b8ff;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	font-size: 18px;\n}\n.fairy-post-voice-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-voice-title {\n	font-size: 0.95em;\n	font-weight: bold;\n	color: #000;\n}\n.fairy-post-voice-meta {\n	margin-top: 2px;\n	font-size: 0.82em;\n	color: #aaa;\n}\n.fairy-post-voice-card-audio {\n	display: block;\n	width: 100%;\n	max-width: 520px;\n	height: 32px;\n	margin-top: 5px;\n}\n#fairy-post-redpacket-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 360px;\n	max-width: calc(100vw - 16px);\n	padding: 10px;\n	background: #2b2b34;\n	border: 1px solid #8a3434;\n	border-radius: 8px;\n	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100000;\n}\n#fairy-post-redpacket-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	margin-bottom: 8px;\n	font-size: 13px;\n	font-weight: bold;\n	color: #ffd9d9;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-close {\n	width: 26px;\n	height: 24px;\n	padding: 0;\n	border: 1px solid #6b3a3a;\n	border-radius: 4px;\n	background: #3a2a2a;\n	color: #eee;\n	cursor: pointer;\n	font-size: 16px;\n	line-height: 1;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-field {\n	display: flex;\n	align-items: center;\n	gap: 8px;\n	margin-top: 7px;\n	font-size: 12px;\n	color: #ddd;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-field label {\n	flex: 0 0 68px;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-field input {\n	flex: 1 1 auto;\n	min-width: 0;\n	height: 30px;\n	padding: 0 8px;\n	border: 1px solid #5a4242;\n	border-radius: 4px;\n	background: #222229;\n	color: #fff;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-available {\n	margin-top: 8px;\n	font-size: 11px;\n	color: #b9b9b9;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-actions {\n	display: flex;\n	align-items: center;\n	gap: 8px;\n	margin-top: 10px;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-send {\n	margin-left: auto;\n	height: 30px;\n	padding: 0 14px;\n	border: 1px solid #d05a5a;\n	border-radius: 4px;\n	background: #b33a3a;\n	color: #fff;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-send:hover {\n	background: #c94646;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-send:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-status {\n	margin-top: 8px;\n	font-size: 11px;\n	line-height: 1.3;\n	color: #ffb3b3;\n	white-space: pre-wrap;\n	word-break: break-word;\n}\n#fairy-post-redpacket-panel .fairy-post-redpacket-status[hidden] {\n	display: none !important;\n}\n.fairy-post-redpacket-row {\n	display: flex;\n	align-items: center;\n	gap: 9px;\n	max-width: 100%;\n}\n.fairy-post-redpacket-icon {\n	flex: 0 0 auto;\n	width: 34px;\n	height: 34px;\n	border-radius: 5px;\n	background: linear-gradient(145deg, #b93434, #7f1f1f);\n	color: #ffd9a0;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	font-size: 17px;\n	font-weight: bold;\n	box-shadow: inset 0 0 0 1px rgba(255, 220, 160, 0.35);\n}\n.fairy-post-redpacket-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-redpacket-title {\n	font-size: 0.95em;\n	font-weight: bold;\n	color: #ffd9a0;\n}\n.fairy-post-redpacket-meta {\n	margin-top: 2px;\n	font-size: 0.82em;\n	color: #aaa;\n}\n.fairy-post-redpacket-claim {\n	flex: 0 0 auto;\n	height: 28px;\n	padding: 0 11px;\n	border: 1px solid #d05a5a;\n	border-radius: 4px;\n	background: #b33a3a;\n	color: #fff;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n.fairy-post-redpacket-claim:hover:not(:disabled) {\n	background: #c94646;\n}\n.fairy-post-redpacket-claim:disabled {\n	opacity: 0.6;\n	cursor: default;\n}\n.fairy-post-redpacket-note {\n	margin-top: 4px;\n	font-size: 0.82em;\n	color: #ffb3b3;\n}\n#fairy-post-scratchcard-panel {\n	position: fixed;\n	left: 0;\n	top: 0;\n	width: 460px;\n	max-width: calc(100vw - 16px);\n	max-height: calc(100vh - 16px);\n	padding: 10px;\n	background: #2b2b34;\n	border: 1px solid #7a632f;\n	border-radius: 8px;\n	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100000;\n	overflow-y: auto;\n}\n#fairy-post-scratchcard-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	margin-bottom: 8px;\n	font-size: 13px;\n	font-weight: bold;\n	color: #ffe8ad;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-close {\n	width: 26px;\n	height: 24px;\n	padding: 0;\n	border: 1px solid #6b5628;\n	border-radius: 4px;\n	background: #3a3221;\n	color: #eee;\n	cursor: pointer;\n	font-size: 16px;\n	line-height: 1;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-rows {\n	display: flex;\n	flex-direction: column;\n	gap: 6px;\n	max-height: 300px;\n	padding-right: 2px;\n	overflow-y: auto;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-row {\n	display: flex;\n	align-items: center;\n	gap: 6px;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-label,\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-mode-label {\n	flex: 0 0 auto;\n	color: #cfc6ac;\n	font-size: 12px;\n	line-height: 1.2;\n	white-space: nowrap;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-text,\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-count,\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-mode {\n	height: 30px;\n	padding: 0 8px;\n	border: 1px solid #5a4d32;\n	border-radius: 4px;\n	background: #222229;\n	color: #fff;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-text {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-count {\n	flex: 0 0 82px;\n	width: 82px;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-remove {\n	flex: 0 0 auto;\n	width: 30px;\n	height: 30px;\n	padding: 0;\n	border: 1px solid #5a4d32;\n	border-radius: 4px;\n	background: #3a3221;\n	color: #eee;\n	cursor: pointer;\n	font-size: 16px;\n	line-height: 1;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-remove:hover {\n	background: #4b4029;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-add {\n	margin-top: 8px;\n	height: 28px;\n	padding: 0 12px;\n	border: 1px solid #6b5628;\n	border-radius: 4px;\n	background: #3a3221;\n	color: #ffe8ad;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-add:hover:not(:disabled) {\n	background: #4b4029;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-add:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-footer {\n	display: flex;\n	align-items: center;\n	gap: 8px;\n	margin-top: 10px;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-mode {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-send {\n	flex: 0 0 auto;\n	height: 30px;\n	padding: 0 14px;\n	border: 1px solid #c9a84a;\n	border-radius: 4px;\n	background: #8a6d2f;\n	color: #fff;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-send:hover:not(:disabled) {\n	background: #a3833b;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-send:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-status {\n	margin-top: 8px;\n	font-size: 11px;\n	line-height: 1.3;\n	color: #ffb3b3;\n	white-space: pre-wrap;\n	word-break: break-word;\n}\n#fairy-post-scratchcard-panel .fairy-post-scratchcard-status[hidden] {\n	display: none !important;\n}\n.fairy-post-scratchcard-card-row {\n	display: flex;\n	align-items: center;\n	gap: 9px;\n	max-width: 100%;\n}\n.fairy-post-scratchcard-icon {\n	flex: 0 0 auto;\n	width: 34px;\n	height: 34px;\n	border-radius: 5px;\n	background: linear-gradient(145deg, #8a6d2f, #4d3a16);\n	color: #ffe08a;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	font-size: 17px;\n	font-weight: bold;\n	box-shadow: inset 0 0 0 1px rgba(255, 224, 138, 0.35);\n}\n.fairy-post-scratchcard-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-scratchcard-title {\n	font-size: 0.95em;\n	font-weight: bold;\n	color: #ffe08a;\n}\n.fairy-post-scratchcard-meta {\n	margin-top: 2px;\n	font-size: 0.82em;\n	color: #aaa;\n}\n.fairy-post-scratchcard-button {\n	flex: 0 0 auto;\n	height: 28px;\n	padding: 0 11px;\n	border: 1px solid #c9a84a;\n	border-radius: 4px;\n	background: #8a6d2f;\n	color: #fff;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	font-weight: bold;\n}\n.fairy-post-scratchcard-button:hover:not(:disabled) {\n	background: #a3833b;\n}\n.fairy-post-scratchcard-button:disabled {\n	opacity: 0.6;\n	cursor: default;\n}\n.fairy-post-scratchcard-note {\n	margin-top: 4px;\n	font-size: 0.82em;\n	color: #ffe0a0;\n}\n.fairy-post-scratchcard-note[hidden] {\n	display: none !important;\n}\n#fairy-post-cache-modal {\n	position: fixed;\n	inset: 0;\n	z-index: 200000;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	background: rgba(0, 0, 0, 0.55);\n}\n#fairy-post-cache-modal[hidden] {\n	display: none !important;\n}\n#fairy-post-cache-modal .fairy-post-cache-box {\n	width: 380px;\n	max-width: calc(100vw - 30px);\n	padding: 16px;\n	background: #2b2b34;\n	border: 1px solid #666;\n	border-radius: 8px;\n	box-shadow: 0 12px 36px rgba(0, 0, 0, 0.7);\n	box-sizing: border-box;\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n}\n#fairy-post-cache-modal .fairy-post-cache-title {\n	font-size: 14px;\n	font-weight: bold;\n	color: #fff;\n	margin-bottom: 8px;\n}\n#fairy-post-cache-modal .fairy-post-cache-message {\n	font-size: 13px;\n	line-height: 1.5;\n	color: #ccc;\n}\n#fairy-post-cache-modal .fairy-post-cache-actions {\n	display: flex;\n	justify-content: flex-end;\n	gap: 8px;\n	margin-top: 16px;\n}\n#fairy-post-cache-modal .fairy-post-cache-actions button {\n	height: 30px;\n	padding: 0 14px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-cache-modal .fairy-post-cache-actions button:hover {\n	background: #4a4a58;\n}\n#fairy-post-cache-modal .fairy-post-cache-actions button[data-cache-action="confirm"] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-peer-tooltip {\n	position: fixed;\n	z-index: 200000;\n	pointer-events: none;\n	padding: 2px 6px;\n	border-radius: 3px;\n	background: rgba(0, 0, 0, 0.85);\n	color: #fff;\n	border: 1px solid rgba(255, 255, 255, 0.45);\n	font: 12px/1.3 Arial, Helvetica, sans-serif;\n	white-space: nowrap;\n	box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);\n}\n#fairy-post-peer-tooltip[hidden] {\n	display: none !important;\n}\n.fairy-post-peer-tooltip-warning {\n	margin-top: 2px;\n	color: #ff6b6b;\n	font-weight: bold;\n}\n#fairy-post-share-toast {\n	position: fixed;\n	z-index: 300000;\n	padding: 5px 9px;\n	border-radius: 4px;\n	background: rgba(0, 0, 0, 0.82);\n	color: #fff;\n	font: 12px/1.3 Arial, Helvetica, sans-serif;\n	white-space: nowrap;\n	pointer-events: none;\n	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);\n}\n#fairy-post-share-toast[hidden] {\n	display: none !important;\n}\n.fairy-post-share-menu {\n	position: fixed;\n	z-index: 300001;\n	display: flex;\n	flex-direction: column;\n	gap: 2px;\n	min-width: 180px;\n	max-width: calc(100vw - 16px);\n	padding: 4px;\n	border: 1px solid #555;\n	border-radius: 6px;\n	background: #2b2b34;\n	box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);\n	box-sizing: border-box;\n}\n.fairy-post-share-menu[hidden] {\n	display: none !important;\n}\n.fairy-post-share-menu button {\n	display: flex;\n	align-items: center;\n	width: 100%;\n	padding: 7px 10px;\n	border: 1px solid transparent;\n	border-radius: 4px;\n	background: transparent;\n	color: #eee;\n	text-align: left;\n	cursor: pointer;\n	font: 12px/1.2 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n.fairy-post-share-menu button:hover {\n	background: #3d3d4a;\n	border-color: #555;\n}\n.fairy-post-failure-row {\n	display: flex;\n	align-items: center;\n	gap: 8px;\n	max-width: 100%;\n}\n.fairy-post-failure-text {\n	flex: 1 1 auto;\n	color: #ff8a80;\n	font-size: 0.95em;\n}\n.fairy-post-failure-btn {\n	flex: 0 0 auto;\n	margin-left: auto;\n	padding: 3px 9px;\n	border: 1px solid #a33;\n	border-radius: 4px;\n	background: #3a2525;\n	color: #ffd6d6;\n	cursor: pointer;\n	font: 12px/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-failure-btn:hover {\n	background: #553030;\n}\n.fairy-post-failure-btn:disabled {\n	opacity: 0.55;\n	cursor: default;\n}\n#fairy-post-placement-bar {\n	display: flex;\n	align-items: center;\n	gap: 8px;\n	width: 100%;\n	height: 44px;\n	padding: 0 10px;\n	margin-top: 8px;\n	background: #2b2b34;\n	color: #ddd;\n	box-sizing: border-box;\n	border: 1px solid #555;\n	border-radius: 6px;\n	box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);\n}\n#fairy-post-placement-bar button {\n	height: 28px;\n	padding: 0 10px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-placement-bar button:hover {\n	background: #4a4a58;\n}\n#fairy-post-placement-bar button[data-place-action="confirm"] {\n	margin-left: auto;\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-placement-bar button[data-place-action="confirm"]:hover {\n	background: #4f7df5;\n}\n#fairy-post-placement-bar button[hidden] {\n	display: none !important;\n}\n#fairy-post-placement-step {\n	color: #bbb;\n	font-size: 12px;\n	white-space: nowrap;\n}\n.fairy-post-swatch {\n	display: inline-block;\n	width: 15px;\n	height: 15px;\n	border-radius: 50%;\n	background: #000;\n	border: 2px solid #fff;\n	box-sizing: border-box;\n}\n.fairy-post-size-line {\n	display: inline-block;\n	width: 24px;\n	background: #ddd;\n	border-radius: 2px;\n	flex: 0 0 auto;\n}\n\n.fairy-post-menu {\n	position: absolute;\n	left: 0;\n	bottom: calc(100% + 6px);\n	z-index: 20;\n	display: flex;\n	flex-direction: column;\n	gap: 4px;\n	min-width: 88px;\n	padding: 6px;\n	background: #2b2b34;\n	border: 1px solid #666;\n	border-radius: 6px;\n	box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);\n	box-sizing: border-box;\n}\n#fairy-post-toolbar .fairy-post-menu[hidden] {\n	display: none !important;\n}\n#fairy-post-toolbar .fairy-post-menu button {\n	display: flex;\n	align-items: center;\n	justify-content: flex-start;\n	gap: 8px;\n	width: 100%;\n	height: 30px;\n	padding: 0 8px;\n	border: 1px solid transparent;\n	border-radius: 4px;\n	background: transparent;\n	color: #eee;\n	text-align: left;\n}\n#fairy-post-toolbar .fairy-post-menu button:hover {\n	background: #3d3d4a;\n	border-color: #555;\n}\n#fairy-post-toolbar .fairy-post-menu button.is-active {\n	background: #3d6df0;\n	border-color: #7a9cff;\n}\n#fairy-post-toolbar .fairy-post-menu[data-menu-panel="image"] {\n	left: auto;\n	right: 0;\n	min-width: 300px;\n}\n#fairy-post-toolbar .fairy-post-image-url {\n	display: flex;\n	align-items: center;\n	gap: 5px;\n}\n#fairy-post-toolbar .fairy-post-image-url[hidden] {\n	display: none !important;\n}\n#fairy-post-toolbar .fairy-post-image-url input {\n	flex: 1 1 auto;\n	min-width: 0;\n	height: 28px;\n	padding: 0 7px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #222229;\n	color: #eee;\n	font: 11px/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n#fairy-post-toolbar .fairy-post-image-url input::placeholder {\n	color: #888;\n}\n#fairy-post-toolbar .fairy-post-image-url button {\n	flex: 0 0 auto;\n	width: auto;\n	padding: 0 10px;\n}\n#fairy-post-toolbar .fairy-post-menu[data-menu-panel="color"] {\n	display: grid;\n	grid-template-columns: repeat(4, 30px);\n	gap: 6px;\n	min-width: 0;\n}\n#fairy-post-toolbar .fairy-post-menu[data-menu-panel="color"][hidden] {\n	display: none !important;\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-color-option {\n	width: 30px;\n	height: 30px;\n	padding: 0;\n	border: 2px solid #ddd;\n	border-radius: 50%;\n	background: var(--swatch, #000);\n	box-sizing: border-box;\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-color-option:hover {\n	border-color: #fff;\n	transform: scale(1.08);\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-color-option.is-active {\n	border-color: #fff;\n	box-shadow: 0 0 0 2px #3d6df0;\n}\n\n/* New v1.2.3 toolbar */\n#fairy-post-v2-toolbar {\n	display: flex;\n	align-items: center;\n	gap: 8px;\n	width: 100%;\n	height: 38px;\n	padding: 2px 4px;\n	box-sizing: border-box;\n	background: #fff;\n	border: none;\n	color: #111;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	overflow-x: auto;\n	overflow-y: hidden;\n	pointer-events: auto;\n	z-index: 5;\n}\n#fairy-post-v2-toolbar[hidden] {\n	display: none !important;\n}\n#fairy-post-v2-toolbar button {\n	display: inline-flex;\n	align-items: center;\n	justify-content: center;\n	flex: 0 0 auto;\n	width: 34px;\n	height: 34px;\n	padding: 0;\n	border: none;\n	border-radius: 0;\n	background: transparent;\n	color: #111;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n	white-space: nowrap;\n}\n#fairy-post-v2-toolbar button:hover {\n	background: #eee;\n}\n#fairy-post-v2-toolbar button.is-active {\n	background: #e5e5e5;\n	color: #111;\n}\n#fairy-post-v2-toolbar button svg {\n	width: 30px;\n	height: 30px;\n	stroke: currentColor;\n	stroke-width: 1.7;\n	stroke-linecap: round;\n	stroke-linejoin: round;\n	pointer-events: none;\n}\n\n/* Gift UI */\n#fairy-post-v2-toolbar button {\n	position: relative;\n}\n.fairy-post-gift-badge {\n	position: absolute;\n	top: 0;\n	right: 0;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	min-width: 15px;\n	height: 15px;\n	padding: 0 3px;\n	box-sizing: border-box;\n	border-radius: 8px;\n	background: #d32f2f;\n	color: #fff;\n	font: bold 9px/1 Arial, Helvetica, sans-serif;\n	pointer-events: none;\n	z-index: 2;\n}\n.fairy-post-gift-badge[hidden] {\n	display: none !important;\n}\n\n#fairy-post-gift-panel,\n#fairy-post-received-gift-panel {\n	position: fixed;\n	left: 8px;\n	top: auto;\n	bottom: 150px;\n	transform: none;\n	width: 560px;\n	max-width: calc(100vw - 16px);\n	max-height: calc(100vh - 32px);\n	padding: 10px;\n	box-sizing: border-box;\n	display: flex;\n	flex-direction: column;\n	gap: 10px;\n	background: #fff;\n	border: 1px solid #111;\n	border-radius: 0;\n	box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);\n	color: #111;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100010;\n	overflow-x: hidden;\n	overflow-y: auto;\n}\n#fairy-post-gift-panel[hidden],\n#fairy-post-received-gift-panel[hidden] {\n	display: none !important;\n}\n#fairy-post-received-gift-panel {\n	width: 300px;\n	padding: 8px;\n	gap: 8px;\n}\n.fairy-post-gift-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	font-size: 14px;\n	font-weight: bold;\n	color: #111;\n}\n.fairy-post-gift-header button {\n	width: 26px;\n	height: 24px;\n	padding: 0;\n	border: 1px solid #111;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font-size: 16px;\n	line-height: 1;\n}\n.fairy-post-gift-columns {\n	display: flex;\n	gap: 12px;\n	justify-content: center;\n	align-items: flex-start;\n}\n.fairy-post-gift-column {\n	flex: 1 1 0;\n	min-width: 0;\n	display: flex;\n	flex-direction: column;\n	align-items: center;\n	gap: 6px;\n}\n.fairy-post-gift-column .fairy-post-gift-buttons {\n	flex-wrap: wrap;\n}\n.fairy-post-gift-preview-block {\n	display: flex;\n	flex-direction: column;\n	gap: 5px;\n	align-items: center;\n}\n.fairy-post-gift-preview-title {\n	font-size: 11px;\n	font-weight: bold;\n	color: #111;\n}\n.fairy-post-gift-preview {\n	width: 170px;\n	height: 122px;\n	padding: 6px;\n	box-sizing: border-box;\n	display: flex;\n	flex-direction: column;\n	align-items: center;\n	justify-content: center;\n	gap: 4px;\n	background: #fff;\n	border: 1px solid #111;\n	color: #111;\n	overflow: hidden;\n}\n.fairy-post-gift-preview-icon {\n	width: 76px;\n	height: 76px;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	background: #fff;\n	color: #111;\n	overflow: hidden;\n}\n.fairy-post-gift-preview-icon canvas,\n.fairy-post-gift-preview-icon img {\n	width: 76px;\n	height: 76px;\n	object-fit: contain;\n}\n.fairy-post-gift-preview-icon canvas {\n	position: static;\n	top: auto;\n	bottom: auto;\n	left: auto;\n	right: auto;\n	margin: 0;\n}\n.fairy-post-gift-preview-icon.is-empty {\n	font-size: 11px;\n	color: #888;\n	background: transparent;\n	border: 0;\n	text-align: center;\n	white-space: nowrap;\n}\n.fairy-post-gift-target-icon svg {\n	width: 54px;\n	height: 54px;\n}\n.fairy-post-gift-preview-name {\n	width: 100%;\n	text-align: center;\n	font-size: 11px;\n	font-weight: bold;\n	color: #111;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-gift-buttons {\n	display: flex;\n	gap: 8px;\n	justify-content: center;\n}\n.fairy-post-gift-buttons button,\n.fairy-post-gift-send {\n	height: 30px;\n	padding: 0 12px;\n	border: 1px solid #111;\n	border-radius: 0;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-gift-buttons button:hover {\n	background: #eee;\n}\n.fairy-post-gift-send {\n	align-self: flex-end;\n	background: #111;\n	color: #fff;\n	font-weight: bold;\n}\n.fairy-post-gift-send:hover {\n	background: #333;\n}\n.fairy-post-gift-send:disabled,\n.fairy-post-gift-buttons button:disabled {\n	opacity: 0.55;\n	cursor: default;\n}\n.fairy-post-gift-status {\n	min-height: 15px;\n	font-size: 11px;\n	color: #555;\n	text-align: center;\n}\n.fairy-post-gift-status.is-error {\n	color: #a00000;\n}\n.fairy-post-gift-status[hidden] {\n	display: none !important;\n}\n\n.fairy-post-received-gift-list {\n	display: flex;\n	flex-direction: column;\n	gap: 8px;\n	flex: 1 1 auto;\n	min-height: 0;\n	overflow-y: auto;\n}\n.fairy-post-received-gift-row {\n	display: flex;\n	align-items: center;\n	gap: 2px;\n	padding: 0;\n	border: 0;\n	background: transparent;\n}\n.fairy-post-received-gift-preview {\n	flex: 0 0 auto;\n}\n.fairy-post-received-gift-main {\n	display: flex;\n	flex-direction: column;\n	align-items: center;\n	flex: 0 0 196px;\n	width: 196px;\n	max-width: 196px;\n	min-width: 0;\n	gap: 3px;\n}\n.fairy-post-received-gift-main .fairy-post-received-gift-sender {\n	width: 100%;\n	max-width: 100%;\n	text-align: center;\n	line-height: 1.2;\n}\n.fairy-post-received-gift-preview .fairy-post-gift-preview {\n	width: 112px;\n	height: 86px;\n}\n.fairy-post-received-gift-preview .fairy-post-gift-preview-icon,\n.fairy-post-received-gift-preview .fairy-post-gift-preview-icon canvas,\n.fairy-post-received-gift-preview .fairy-post-gift-preview-icon img {\n	width: 52px;\n	height: 52px;\n}\n.fairy-post-received-gift-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-received-gift-sender {\n	font-size: 12px;\n	font-weight: bold;\n	color: #111;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-received-gift-kind {\n	margin-top: 3px;\n	font-size: 11px;\n	color: #555;\n}\n.fairy-post-received-gift-actions {\n	display: flex;\n	flex-direction: column;\n	flex: 0 0 auto;\n	gap: 4px;\n}\n.fairy-post-received-gift-actions button {\n	width: 48px;\n	min-width: 0;\n	padding: 0 2px 0 4px;\n	height: 28px;\n	border: 1px solid #111;\n	border-radius: 0;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-received-gift-actions button[data-gift-accept] {\n	background: #111;\n	color: #fff;\n}\n.fairy-post-received-gift-actions button:hover {\n	background: #eee;\n	color: #111;\n}\n.fairy-post-received-gift-empty {\n	padding: 24px 0;\n	text-align: center;\n	font-size: 12px;\n	color: #666;\n}\n.fairy-post-received-gift-empty[hidden] {\n	display: none !important;\n}\n\n#fairy-post-gift-picker {\n	position: fixed;\n	left: 8px;\n	top: auto;\n	bottom: 150px;\n	width: 620px;\n	max-width: calc(100vw - 16px);\n	max-height: calc(100vh - 32px);\n	z-index: 100020;\n	pointer-events: none;\n}\n#fairy-post-gift-picker[hidden] {\n	display: none !important;\n}\n.fairy-post-gift-picker-sheet {\n	position: relative;\n	width: 100%;\n	max-height: 100%;\n	display: flex;\n	flex-direction: column;\n	background: #fff;\n	border: 1px solid #111;\n	box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);\n	transform: translateY(18px);\n	opacity: 0;\n	transition: transform 0.16s ease, opacity 0.16s ease;\n	pointer-events: auto;\n}\n#fairy-post-gift-picker.is-open .fairy-post-gift-picker-sheet {\n	transform: translateY(0);\n	opacity: 1;\n}\n#fairy-post-gift-picker.is-grid .fairy-post-gift-picker-sheet {\n	height: 100%;\n}\n#fairy-post-gift-picker.is-character {\n	width: calc(11em + 32px);\n	font-size: 12px;\n	--fairy-post-gift-picker-row-height: 43px;\n}\n#fairy-post-gift-picker.is-list {\n	--fairy-post-gift-picker-row-height: 45px;\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-row {\n	padding: 6px;\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-row,\n#fairy-post-gift-picker.is-list .fairy-post-gift-picker-row {\n	box-sizing: border-box;\n	height: var(--fairy-post-gift-picker-row-height);\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-label {\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-detail {\n	display: block;\n	margin-top: 2px;\n	font-size: 10px;\n	color: #888;\n}\n.fairy-post-gift-picker-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	padding: 8px 10px;\n	border-bottom: 1px solid #111;\n	font-size: 13px;\n	font-weight: bold;\n	color: #111;\n}\n.fairy-post-gift-picker-header button {\n	width: 26px;\n	height: 24px;\n	padding: 0;\n	border: 1px solid #111;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font-size: 16px;\n	line-height: 1;\n}\n.fairy-post-gift-picker-list {\n	flex: 1 1 auto;\n	min-height: 0;\n	overflow-y: auto;\n	padding: 6px;\n}\n#fairy-post-gift-picker.is-character .fairy-post-gift-picker-list {\n	box-sizing: border-box;\n	max-height: calc(var(--fairy-post-gift-picker-row-height) * 5 + 12px);\n}\n#fairy-post-gift-picker.is-list .fairy-post-gift-picker-list {\n	box-sizing: border-box;\n	max-height: calc(var(--fairy-post-gift-picker-row-height) * 5 + 12px);\n}\n.fairy-post-gift-picker-list.is-grid {\n	display: grid;\n	grid-template-columns: repeat(4, minmax(0, 1fr));\n	gap: 8px;\n	align-content: start;\n}\n.fairy-post-gift-picker-list.is-grid .fairy-post-gift-picker-empty {\n	grid-column: 1 / -1;\n}\n.fairy-post-gift-picker-cell {\n	min-width: 0;\n	padding: 0;\n	border: 0;\n	background: transparent;\n	cursor: pointer;\n}\n.fairy-post-gift-picker-cell:hover .fairy-post-gift-preview {\n	border-color: #555;\n	background: #f4f4f4;\n}\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview {\n	width: 100%;\n}\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview .fairy-post-gift-preview {\n	width: 100%;\n	height: 122px;\n}\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview .fairy-post-gift-preview-icon,\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview .fairy-post-gift-preview-icon canvas,\n.fairy-post-gift-picker-cell .fairy-post-gift-picker-preview .fairy-post-gift-preview-icon img {\n	width: 64px;\n	height: 64px;\n}\n.fairy-post-gift-picker-row {\n	width: 100%;\n	display: flex;\n	align-items: center;\n	gap: 10px;\n	padding: 6px;\n	border: 1px solid transparent;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	text-align: left;\n	font: 12px/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-gift-picker-row:hover {\n	border-color: #111;\n	background: #f2f2f2;\n}\n.fairy-post-gift-picker-preview {\n	flex: 0 0 auto;\n}\n.fairy-post-gift-picker-preview .fairy-post-gift-preview {\n	width: 112px;\n	height: 82px;\n}\n.fairy-post-gift-picker-preview .fairy-post-gift-preview-icon,\n.fairy-post-gift-picker-preview .fairy-post-gift-preview-icon canvas,\n.fairy-post-gift-picker-preview .fairy-post-gift-preview-icon img {\n	width: 48px;\n	height: 48px;\n}\n.fairy-post-gift-picker-info {\n	flex: 1 1 auto;\n	min-width: 0;\n}\n.fairy-post-gift-picker-label {\n	font-size: 12px;\n	font-weight: bold;\n	color: #111;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n}\n.fairy-post-gift-picker-detail {\n	margin-top: 3px;\n	font-size: 11px;\n	color: #555;\n}\n.fairy-post-gift-picker-empty {\n	padding: 28px 0;\n	text-align: center;\n	color: #666;\n	font-size: 12px;\n}\n\n#fairy-post-gift-confirm {\n	position: fixed;\n	inset: 0;\n	z-index: 100030;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	background: rgba(0, 0, 0, 0.35);\n}\n#fairy-post-gift-confirm[hidden] {\n	display: none !important;\n}\n.fairy-post-gift-confirm-box {\n	width: 360px;\n	max-width: calc(100vw - 24px);\n	padding: 14px;\n	box-sizing: border-box;\n	background: #fff;\n	border: 1px solid #111;\n	box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);\n	color: #111;\n	font: 12px/1.4 Arial, Helvetica, sans-serif;\n}\n.fairy-post-gift-confirm-title {\n	font-size: 14px;\n	font-weight: bold;\n	margin-bottom: 8px;\n}\n.fairy-post-gift-confirm-message {\n	color: #333;\n}\n.fairy-post-gift-confirm-actions {\n	display: flex;\n	justify-content: flex-end;\n	gap: 8px;\n	margin-top: 14px;\n}\n.fairy-post-gift-confirm-actions button {\n	height: 28px;\n	padding: 0 12px;\n	border: 1px solid #111;\n	background: #fff;\n	color: #111;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-gift-confirm-actions button[data-gift-confirm-ok] {\n	background: #111;\n	color: #fff;\n}\n\n/* Floating UI gift theme, matching the v1.2.2 floating panels */\n#fairy-post-gift-panel.fairy-post-gift-floating,\n#fairy-post-received-gift-panel.fairy-post-gift-floating {\n	background: #2b2b34;\n	border-color: #555;\n	border-radius: 8px;\n	color: #ddd;\n	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);\n}\n.fairy-post-gift-floating .fairy-post-gift-header {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-header button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 4px;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview-title {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview {\n	background: #222229;\n	border-color: #444;\n	border-radius: 5px;\n	color: #ddd;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview-icon {\n	background: transparent;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview-icon.is-empty {\n	color: #aaa;\n}\n.fairy-post-gift-floating .fairy-post-gift-preview-name {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-buttons button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 4px;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-gift-buttons button:hover {\n	background: #4a4a58;\n}\n.fairy-post-gift-floating .fairy-post-gift-send {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	border-radius: 4px;\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-send:hover {\n	background: #4f7df5;\n}\n.fairy-post-gift-floating .fairy-post-gift-status {\n	color: #aaa;\n}\n.fairy-post-gift-floating .fairy-post-gift-status.is-error {\n	color: #ffb3b3;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-row {\n	background: transparent;\n	border-color: transparent;\n	border-radius: 0;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-sender {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-kind,\n.fairy-post-gift-floating .fairy-post-received-gift-empty {\n	color: #aaa;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-actions button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 4px;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-actions button:hover {\n	background: #4a4a58;\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-actions button[data-gift-accept] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-received-gift-actions button[data-gift-accept]:hover {\n	background: #4f7df5;\n}\n\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-sheet {\n	background: #2b2b34;\n	border-color: #555;\n	border-radius: 8px 8px 0 0;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-header {\n	border-bottom-color: #555;\n	color: #fff;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-header button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 4px;\n	color: #eee;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-row {\n	background: #2b2b34;\n	color: #ddd;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-row:hover {\n	background: #3a3a45;\n	border-color: #666;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-cell:hover .fairy-post-gift-preview {\n	background: #3a3a45;\n	border-color: #666;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-label {\n	color: #fff;\n}\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-detail,\n#fairy-post-gift-picker.fairy-post-gift-floating .fairy-post-gift-picker-empty {\n	color: #aaa;\n}\n\n#fairy-post-gift-confirm.fairy-post-gift-floating .fairy-post-gift-confirm-box {\n	background: #2b2b34;\n	border-color: #555;\n	border-radius: 8px;\n	color: #ddd;\n	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);\n}\n.fairy-post-gift-floating .fairy-post-gift-confirm-title {\n	color: #fff;\n}\n.fairy-post-gift-floating .fairy-post-gift-confirm-message {\n	color: #ddd;\n}\n.fairy-post-gift-floating .fairy-post-gift-confirm-actions button {\n	background: #3a3a45;\n	border-color: #555;\n	border-radius: 4px;\n	color: #eee;\n}\n.fairy-post-gift-floating .fairy-post-gift-confirm-actions button[data-gift-confirm-ok] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	color: #fff;\n}\n\n/* Emoji panel */\n#fairy-post-emoji-panel {\n	position: fixed;\n	left: 8px;\n	top: auto;\n	bottom: 150px;\n	width: 544px;\n	max-width: calc(100vw - 16px);\n	max-height: calc(100vh - 32px);\n	padding: 6px;\n	box-sizing: border-box;\n	background: #2b2b34;\n	border: 1px solid #555;\n	border-radius: 8px;\n	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100010;\n	display: flex;\n	flex-direction: column;\n	overflow: hidden;\n}\n#fairy-post-emoji-panel[hidden] {\n	display: none !important;\n}\n.fairy-post-emoji-header {\n	display: flex;\n	align-items: center;\n	justify-content: space-between;\n	gap: 8px;\n	padding: 2px 4px 6px;\n	font-size: 13px;\n	font-weight: bold;\n	color: #fff;\n}\n.fairy-post-emoji-header > span:first-child {\n	flex: 0 0 auto;\n}\n.fairy-post-emoji-status {\n	flex: 1 1 auto;\n	min-width: 0;\n	overflow: hidden;\n	text-align: right;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n	font-size: 10px;\n	font-weight: normal;\n	color: #aaa;\n}\n.fairy-post-emoji-status[hidden] {\n	display: none !important;\n}\n.fairy-post-emoji-header button {\n	flex: 0 0 auto;\n	margin-left: auto;\n	width: 26px;\n	height: 24px;\n	padding: 0;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font-size: 16px;\n	line-height: 1;\n}\n#fairy-post-emoji-grid {\n	display: grid;\n	grid-template-columns: repeat(4, 120px);\n	gap: 8px;\n	flex: 1 1 auto;\n	min-height: 0;\n	max-height: 376px;\n	overflow-x: hidden;\n	overflow-y: auto;\n	padding: 0 2px 2px;\n}\n.fairy-post-emoji-cell {\n	width: 120px;\n	height: 120px;\n	padding: 0;\n	box-sizing: border-box;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #222229;\n	color: #aaa;\n	cursor: pointer;\n	overflow: hidden;\n	font: 10px/1.2 Arial, Helvetica, sans-serif;\n}\n.fairy-post-emoji-cell:hover {\n	border-color: #7a9cff;\n	background: #30303a;\n}\n.fairy-post-emoji-cell img {\n	display: block;\n	max-width: 100%;\n	max-height: 100%;\n	width: auto;\n	height: auto;\n	object-fit: contain;\n	pointer-events: none;\n}\n.fairy-post-emoji-cell.is-error {\n	padding: 6px;\n	word-break: break-all;\n	text-align: center;\n}\n.fairy-post-emoji-footer {\n	display: flex;\n	align-items: center;\n	justify-content: flex-start;\n	gap: 8px;\n	flex: 0 0 auto;\n	min-width: 0;\n	margin-top: 4px;\n	padding: 6px 4px 2px;\n	border-top: 1px solid #41414b;\n}\n.fairy-post-emoji-hint {\n	min-width: 0;\n	overflow: hidden;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n	color: #aaa;\n	font-size: 10px;\n	line-height: 1.2;\n}\n.fairy-post-emoji-footer button {\n	flex: 0 0 auto;\n	padding: 4px 10px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font-size: 12px;\n	line-height: 1.2;\n}\n.fairy-post-emoji-footer button:hover {\n	border-color: #7a9cff;\n	background: #454552;\n}\n.fairy-post-emoji-local-status {\n	margin-left: auto;\n	min-width: 0;\n	overflow: hidden;\n	text-align: right;\n	text-overflow: ellipsis;\n	white-space: nowrap;\n	color: #ff8a8a;\n	font-size: 10px;\n}\n.fairy-post-emoji-local-status[hidden] {\n	display: none !important;\n}\n\n/* Bubble panel */\n#fairy-post-bubble-panel {\n	position: fixed;\n	left: 8px;\n	top: auto;\n	bottom: 150px;\n	width: 668px;\n	max-width: calc(100vw - 16px);\n	max-height: calc(100vh - 32px);\n	padding: 8px;\n	box-sizing: border-box;\n	background: #2b2b34;\n	border: 1px solid #555;\n	border-radius: 8px;\n	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);\n	color: #ddd;\n	font-family: Arial, Helvetica, sans-serif;\n	z-index: 100010;\n	overflow: auto;\n}\n#fairy-post-bubble-panel[hidden] {\n	display: none !important;\n}\n.fairy-post-bubble-content {\n	display: flex;\n	flex-wrap: nowrap;\n	align-items: flex-start;\n	justify-content: flex-start;\n	gap: 10px;\n}\n.fairy-post-bubble-column {\n	display: flex;\n	flex-direction: column;\n	gap: 6px;\n	flex: 0 0 auto;\n}\n.fairy-post-bubble-title {\n	height: 16px;\n	line-height: 16px;\n	font-size: 12px;\n	font-weight: bold;\n	color: #cfd6e6;\n	text-align: left;\n}\n.fairy-post-bubble-board {\n	position: relative;\n	width: 256px;\n	height: 256px;\n	flex: 0 0 auto;\n	isolation: isolate;\n}\n#fairy-post-bubble-canvas {\n	display: block;\n	position: static;\n	top: auto;\n	right: auto;\n	bottom: auto;\n	left: auto;\n	margin: 0;\n	transform: none;\n	width: 256px;\n	height: 256px;\n	background-color: #e8e8e8;\n	background-image:\n		linear-gradient(45deg, #c8c8c8 25%, transparent 25%, transparent 75%, #c8c8c8 75%),\n		linear-gradient(45deg, #c8c8c8 25%, transparent 25%, transparent 75%, #c8c8c8 75%);\n	background-size: 16px 16px;\n	background-position: 0 0, 8px 8px;\n	cursor: crosshair;\n	touch-action: none;\n	border-radius: 6px;\n	box-shadow: 0 0 0 1px #666;\n}\n.fairy-post-bubble-guide {\n	position: absolute;\n	left: 0;\n	top: 0;\n	display: block;\n	width: 256px;\n	height: 256px;\n	box-sizing: border-box;\n	pointer-events: none;\n	z-index: 10;\n	overflow: visible;\n}\n.fairy-post-bubble-guide path {\n	fill: rgba(61, 109, 240, 0.1);\n	stroke: #3d6df0;\n	stroke-width: 2;\n	stroke-dasharray: 6 4;\n	stroke-linejoin: round;\n	vector-effect: non-scaling-stroke;\n}\n.fairy-post-bubble-panel.is-placing .fairy-post-bubble-guide {\n	z-index: 25;\n}\n#fairy-post-bubble-preview {\n	display: block;\n	position: static;\n	top: auto;\n	right: auto;\n	bottom: auto;\n	left: auto;\n	margin: 0;\n	transform: none;\n	width: 256px;\n	height: 256px;\n	flex: 0 0 auto;\n	background-color: transparent;\n	border-radius: 6px;\n	box-sizing: border-box;\n}\n#fairy-post-bubble-preview[hidden] {\n	display: none !important;\n}\n.fairy-post-bubble-preview-slot {\n	position: relative;\n	width: 256px;\n	height: 256px;\n	flex: 0 0 auto;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n	overflow: hidden;\n	background: #1b1b21;\n	border-radius: 6px;\n	box-shadow: 0 0 0 1px #666;\n	color: #888;\n	font-size: 14px;\n}\n.fairy-post-bubble-actions {\n	display: flex;\n	flex-direction: column;\n	gap: 6px;\n	width: 116px;\n	flex: 0 0 auto;\n	margin-top: 22px;\n}\n.fairy-post-bubble-actions button {\n	height: 32px;\n	padding: 0 6px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-bubble-actions button:hover {\n	background: #4a4a58;\n}\n.fairy-post-bubble-actions button:disabled {\n	opacity: 0.45;\n	cursor: not-allowed;\n}\n.fairy-post-bubble-actions button.fairy-post-bubble-delete {\n	background: #a83232;\n	border-color: #d14a4a;\n	color: #fff;\n}\n.fairy-post-bubble-actions button.fairy-post-bubble-delete:hover {\n	background: #c0392b;\n}\n.fairy-post-bubble-settings {\n	display: flex;\n	flex-direction: column;\n	gap: 4px;\n	margin-top: 2px;\n}\n.fairy-post-bubble-setting-title {\n	margin-top: 4px;\n	color: #cfd6e6;\n	font-size: 11px;\n	font-weight: bold;\n	line-height: 14px;\n}\n.fairy-post-bubble-setting-row {\n	display: flex;\n	align-items: center;\n	gap: 4px;\n	color: #cfd6e6;\n	font-size: 11px;\n	line-height: 24px;\n}\n.fairy-post-bubble-setting-row > span:first-child {\n	width: 10px;\n	flex: 0 0 10px;\n}\n.fairy-post-bubble-setting-row input {\n	width: 60px;\n	height: 24px;\n	padding: 0 4px;\n	box-sizing: border-box;\n	background: #1e1e25;\n	border: 1px solid #555;\n	border-radius: 3px;\n	color: #eee;\n	font: 11px/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-bubble-setting-row input:focus {\n	outline: 1px solid #5b84ff;\n	outline-offset: 0;\n}\n.fairy-post-bubble-setting-row input::-webkit-outer-spin-button,\n.fairy-post-bubble-setting-row input::-webkit-inner-spin-button {\n	margin: 0;\n	-webkit-appearance: none;\n}\n.fairy-post-bubble-setting-unit {\n	width: 14px;\n	flex: 0 0 14px;\n	color: #9da5b5;\n}\n#fairy-post-bubble-toolbar {\n	display: flex;\n	position: relative;\n	align-items: center;\n	gap: 8px;\n	width: 100%;\n	height: 44px;\n	padding: 0 10px;\n	margin-top: 8px;\n	background: #2b2b34;\n	color: #ddd;\n	box-sizing: border-box;\n	border: 1px solid #555;\n	border-radius: 6px;\n	box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);\n}\n#fairy-post-bubble-toolbar button {\n	height: 28px;\n	padding: 0 10px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n#fairy-post-bubble-toolbar button:hover {\n	background: #4a4a58;\n}\n#fairy-post-bubble-toolbar button:active {\n	transform: translateY(1px);\n}\n#fairy-post-bubble-toolbar button[data-bubble-action="close"] {\n	width: 28px;\n	padding: 0;\n	font-size: 18px;\n	line-height: 1;\n}\n#fairy-post-bubble-toolbar button[data-bubble-menu="image"] {\n	width: 34px;\n	padding: 0;\n	display: flex;\n	align-items: center;\n	justify-content: center;\n}\n#fairy-post-bubble-toolbar button[data-bubble-menu="image"] svg {\n	display: block;\n	width: 20px;\n	height: 20px;\n	pointer-events: none;\n}\n#fairy-post-bubble-toolbar button[data-bubble-action="save"] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n#fairy-post-bubble-toolbar button[data-bubble-action="save"]:hover {\n	background: #4f7df5;\n}\n#fairy-post-bubble-toolbar button:disabled {\n	opacity: 0.5;\n	cursor: not-allowed;\n	transform: none;\n}\n#fairy-post-bubble-toolbar button[data-bubble-menu] {\n	display: flex;\n	align-items: center;\n	gap: 6px;\n	white-space: nowrap;\n}\n#fairy-post-bubble-toolbar button[data-bubble-menu][aria-expanded="true"] {\n	background: #3d6df0;\n	border-color: #7a9cff;\n}\n.fairy-post-bubble-size-meter {\n	margin-left: auto;\n	display: flex;\n	flex-direction: column;\n	justify-content: center;\n	gap: 3px;\n	width: 112px;\n	min-width: 96px;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-size-track {\n	width: 100%;\n	height: 6px;\n	background: #17171d;\n	border: 1px solid #555;\n	border-radius: 3px;\n	overflow: hidden;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-size-fill {\n	width: 0%;\n	height: 100%;\n	background: #43a047;\n	transition: width 0.15s linear, background-color 0.15s linear;\n}\n.fairy-post-bubble-size-text {\n	color: #bbb;\n	font: 10px/1.1 Arial, Helvetica, sans-serif;\n	text-align: right;\n	white-space: nowrap;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu[hidden] {\n	display: none !important;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button {\n	display: flex;\n	align-items: center;\n	justify-content: flex-start;\n	gap: 8px;\n	width: 100%;\n	height: 30px;\n	padding: 0 8px;\n	border: 1px solid transparent;\n	border-radius: 4px;\n	background: transparent;\n	color: #eee;\n	text-align: left;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button:hover {\n	background: #3d3d4a;\n	border-color: #555;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button.is-active {\n	background: #3d6df0;\n	border-color: #7a9cff;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu[data-menu-panel="image"] {\n	left: auto;\n	right: 0;\n	min-width: 300px;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url {\n	display: flex;\n	align-items: center;\n	gap: 5px;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url[hidden] {\n	display: none !important;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url input {\n	flex: 1 1 auto;\n	min-width: 0;\n	height: 28px;\n	padding: 0 7px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #222229;\n	color: #eee;\n	font: 11px/1 Arial, Helvetica, sans-serif;\n	box-sizing: border-box;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url input::placeholder {\n	color: #888;\n}\n#fairy-post-bubble-toolbar .fairy-post-image-url button {\n	flex: 0 0 auto;\n	width: auto;\n	padding: 0 10px;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu[data-menu-panel="color"] {\n	display: grid;\n	grid-template-columns: repeat(4, 30px);\n	gap: 6px;\n	min-width: 0;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu[data-menu-panel="color"][hidden] {\n	display: none !important;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-color-option {\n	width: 30px;\n	height: 30px;\n	padding: 0;\n	border: 2px solid #ddd;\n	border-radius: 50%;\n	background: var(--swatch, #000);\n	box-sizing: border-box;\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-color-option:hover {\n	border-color: #fff;\n	transform: scale(1.08);\n}\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-color-option.is-active {\n	border-color: #fff;\n	box-shadow: 0 0 0 2px #3d6df0;\n}\n#fairy-post-bubble-status {\n	display: flex;\n	justify-content: flex-end;\n	margin-top: 4px;\n	pointer-events: none;\n	box-sizing: border-box;\n}\n#fairy-post-bubble-status[hidden] {\n	display: none !important;\n}\n#fairy-post-bubble-status > span {\n	max-width: 100%;\n	padding: 3px 7px;\n	background: rgba(30, 30, 38, 0.94);\n	border: 1px solid #7a3b3b;\n	border-radius: 4px;\n	color: #ffb3b3;\n	font-size: 12px;\n}\n#fairy-post-bubble-image-input {\n	position: fixed;\n	left: -10000px;\n	top: 0;\n	width: 1px;\n	height: 1px;\n	opacity: 0;\n	pointer-events: none;\n}\n.fairy-post-bubble-stage {\n	position: absolute;\n	left: 0;\n	top: 0;\n	display: block;\n	width: 256px;\n	height: 256px;\n	z-index: 20;\n	touch-action: none;\n	border-radius: 6px;\n	background: transparent;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-stage[hidden] {\n	display: none !important;\n}\n.fairy-post-bubble-panel.is-placing .fairy-post-bubble-toolbar button {\n	pointer-events: none;\n	opacity: 0.35;\n}\n.fairy-post-bubble-placement {\n	display: flex;\n	align-items: center;\n	gap: 6px;\n	margin-top: 6px;\n	padding: 4px 6px;\n	background: #222229;\n	border: 1px solid #555;\n	border-radius: 5px;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-placement[hidden] {\n	display: none !important;\n}\n.fairy-post-bubble-placement-step {\n	flex: 1 1 auto;\n	text-align: center;\n	color: #bbb;\n	font-size: 12px;\n	white-space: nowrap;\n}\n.fairy-post-bubble-placement button {\n	height: 28px;\n	padding: 0 9px;\n	border: 1px solid #555;\n	border-radius: 4px;\n	background: #3a3a45;\n	color: #eee;\n	cursor: pointer;\n	font: 12px/1 Arial, Helvetica, sans-serif;\n}\n.fairy-post-bubble-placement button[data-bubble-place="confirm"] {\n	background: #3d6df0;\n	border-color: #5b86ff;\n	font-weight: bold;\n}\n.fairy-post-bubble-text-overlay {\n	position: absolute;\n	z-index: 30;\n	border: 1px dashed #7a9cff;\n	border-radius: 3px;\n	background: rgba(61, 109, 240, 0.08);\n	transform-origin: center center;\n	touch-action: none;\n	overflow: visible;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-text-content {\n	display: block;\n	width: 100%;\n	height: 100%;\n	padding: 6px;\n	border: none;\n	border-radius: 3px;\n	background: transparent;\n	color: inherit;\n	outline: none;\n	overflow: hidden;\n	white-space: pre;\n	word-break: normal;\n	cursor: text;\n	box-sizing: border-box;\n}\n.fairy-post-bubble-text-content:empty::before {\n	content: attr(data-placeholder);\n	color: rgba(160, 160, 170, 0.85);\n	pointer-events: none;\n}\n.fairy-post-bubble-text-drag {\n	position: absolute;\n	left: 0;\n	top: -23px;\n	height: 18px;\n	line-height: 18px;\n	padding: 0 7px;\n	border: 1px solid #5b86ff;\n	border-radius: 4px;\n	background: #2b2b34;\n	color: #dbe6ff;\n	cursor: move;\n	font: 11px/18px Arial, Helvetica, sans-serif;\n	user-select: none;\n	white-space: nowrap;\n}\n.fairy-post-bubble-text-rotate {\n	position: absolute;\n	right: -12px;\n	top: -12px;\n	width: 24px;\n	height: 24px;\n	padding: 0;\n	border: 1px solid #ffd166;\n	border-radius: 50%;\n	background: #2b2b34;\n	color: #ffd166;\n	cursor: grab;\n	font: 16px/22px Arial, Helvetica, sans-serif;\n	user-select: none;\n}\n.fairy-post-message-reactions {\n	display: flex;\n	flex-wrap: wrap;\n	align-items: flex-start;\n	margin: 2px 20px 4px;\n}\n.fairy-post-message-likes,\n.fairy-post-message-strike,\n.fairy-post-message-question {\n	display: block;\n	width: fit-content;\n	max-width: calc(100% - 4px);\n	margin: 2px;\n	padding: 3px 8px;\n	border: 1px solid #000;\n	border-radius: 6px;\n	color: #e6e6e6;\n	font: 10px/1.35 Arial, Helvetica, sans-serif;\n	white-space: normal;\n	word-break: break-word;\n	box-sizing: border-box;\n}\n.fairy-post-message-likes {\n	background: #c2185b;\n	border-color: #c2185b;\n}\n.fairy-post-message-strike {\n	background: #b00000;\n	border-color: #b00000;\n}\n.fairy-post-message-question {\n	background: #6a1b9a;\n	border-color: #6a1b9a;\n}\n.fairy-post-message-struck-text {\n	text-decoration: line-through;\n}\n#fairy-post-toolbar .fairy-post-menu button.fairy-post-export-option,\n#fairy-post-bubble-toolbar .fairy-post-menu button.fairy-post-export-option {\n	color: #ffd166;\n}\n';

  // src/ui/media.js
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
    state.mediaCards.add(entry);
    return entry;
  }
  function clearMediaEntry(entry) {
    if (!entry || entry.cleared) return;
    entry.cleared = true;
    state.mediaCards.delete(entry);
    if (entry.transferId) {
      state.outgoingTransfers.delete(entry.transferId);
    }
    try {
      entry.clear();
    } catch (error) {
      console.warn("[FairyPost] clear media failed", error);
    }
  }
  function clearOldMedia(maxAgeMs) {
    const now = Date.now();
    for (const entry of [...state.mediaCards]) {
      if (!entry.card?.isConnected) {
        clearMediaEntry(entry);
      } else if (now - entry.createdAt > maxAgeMs) {
        clearMediaEntry(entry);
      }
    }
  }
  function renderDoodleImage(base64, sender, width, height, transferId = null, options = {}) {
    const log = document.getElementById("TextAreaChatLog");
    if (!log) return;
    const isEmoji = options.kind === "emoji";
    const imageWidth = isEmoji ? Number(width) > 0 ? Number(width) : state.boardW : isValidBoardSize(width, height) ? width : state.boardW;
    const imageHeight = isEmoji ? Number(height) > 0 ? Number(height) : state.boardH : isValidBoardSize(width, height) ? height : state.boardH;
    const mime = isEmoji ? options.mime || "image/png" : "image/png";
    const card = document.createElement("div");
    card.className = "ChatMessage ChatMessageAction";
    card.dataset.time = getChatTime();
    card.dataset.sender = String(sender.MemberNumber);
    card.dataset.fairyPost = isEmoji ? "emoji" : "image";
    if (!isEmoji) card.dataset.fairyPostTransferId = transferId || legacyDoodleTransferId(base64);
    card.style.maxWidth = "100%";
    card.style.padding = "4px 0";
    card.style.setProperty("--label-color", sender.LabelColor || "#888888");
    const image = new Image();
    image.width = imageWidth;
    image.height = imageHeight;
    image.alt = `${getNickname(sender)}${isEmoji ? "\u7684\u8868\u60C5\u5305" : "\u7684\u6D82\u9E26"}`;
    image.decoding = "async";
    image.loading = "eager";
    image.style.cssText = `display:block;width:100%;max-width:${imageWidth}px;height:auto;background:#fff;border-radius:2px;`;
    image.src = `data:${mime};base64,${base64}`;
    const onImageError = () => card.remove();
    const onImageLoad = () => {
      try {
        if (typeof ElementIsScrolledToEnd === "function" && ElementIsScrolledToEnd("TextAreaChatLog") && typeof ElementScrollToEnd === "function") {
          ElementScrollToEnd("TextAreaChatLog");
        }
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
    try {
      appendChatCard(card);
    } catch (error) {
      console.warn("[FairyPost] append chat card failed", error);
      log.appendChild(card);
    }
    const entry = registerMediaEntry({
      type: "image",
      card,
      transferId,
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
    card.style.padding = "4px 0";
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
    try {
      appendChatCard(card);
    } catch (error) {
      console.warn("[FairyPost] append file card failed", error);
      log.appendChild(card);
    }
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
    card.style.padding = "4px 0";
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

  // src/gift/gift.js
  var GIFT_CLOSE_SELECTOR = "[data-gift-close]";
  var GIFT_ACTION_SELECTOR = "[data-gift-action]";
  var GIFT_REJECT_SELECTOR = "[data-gift-reject]";
  var GIFT_ACCEPT_SELECTOR = "[data-gift-accept]";
  var GIFT_ROW_ATTR = "data-gift-id";
  var giftPanelCloseOthers = null;
  function setGiftPanelCloseOthers(callback) {
    giftPanelCloseOthers = typeof callback === "function" ? callback : null;
  }
  function closeOtherPanelsForGift() {
    try {
      giftPanelCloseOthers?.();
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
  var pendingGiftDeliveries = /* @__PURE__ */ new Map();
  var pendingBeepGiftReceives = /* @__PURE__ */ new Map();
  var onlineFriendWaiters = [];
  var onlineFriendRequestInFlight = false;
  var onlineFriendRequestTimer = null;
  var giftSending = false;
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
    const pending = pendingGiftDeliveries.get(id);
    if (!pending || pending.targetMemberNumber !== targetMember) return false;
    clearTimeout(pending.timer);
    pendingGiftDeliveries.delete(id);
    sendGiftChatNotice(`${pending.targetName}#${pending.targetMemberNumber} \u5DF2\u6536\u5230\u4F60\u7684\u793C\u7269`);
    return true;
  }
  function trackGiftDelivery(giftId, target) {
    const member = Number(target?.MemberNumber) || 0;
    if (!giftId || !member) return;
    const previous = pendingGiftDeliveries.get(giftId);
    if (previous) clearTimeout(previous.timer);
    const targetName = getNickname(target);
    const timer = window.setTimeout(() => {
      const pending = pendingGiftDeliveries.get(giftId);
      if (!pending) return;
      pendingGiftDeliveries.delete(giftId);
      sendGiftChatNotice(
        `${pending.targetName}#${pending.targetMemberNumber} \u672A\u6536\u5230\u4F60\u7684\u793C\u7269\uFF0C\u53EF\u80FD\u662F\u63D2\u4EF6\u7248\u672C\u4E0D\u517C\u5BB9\u6216\u7F51\u7EDC\u6CE2\u52A8`
      );
    }, GIFT_DELIVERY_TIMEOUT_MS);
    pendingGiftDeliveries.set(giftId, {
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
    if (onlineFriendRequestTimer) {
      clearTimeout(onlineFriendRequestTimer);
      onlineFriendRequestTimer = null;
    }
    onlineFriendRequestInFlight = false;
    const waiters = onlineFriendWaiters.splice(0);
    for (const waiter of waiters) {
      if (error) waiter.reject(error);
      else waiter.resolve(friends);
    }
  }
  function handleGiftAccountQueryResult(data) {
    if (!data || data.Query !== "OnlineFriends") return false;
    if (!onlineFriendRequestInFlight) return true;
    if (!Array.isArray(data.Result)) {
      finishOnlineFriendRequest([], new Error("Invalid online friend result"));
      return true;
    }
    finishOnlineFriendRequest(normalizeOnlineFriends(data.Result));
    return true;
  }
  function requestOnlineFriends() {
    return new Promise((resolve, reject) => {
      onlineFriendWaiters.push({ resolve, reject });
      if (onlineFriendRequestInFlight) return;
      onlineFriendRequestInFlight = true;
      onlineFriendRequestTimer = window.setTimeout(() => {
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
  function cloneJson(value) {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return null;
    }
  }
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
    const count = state.receivedGifts.length;
    for (const id of [GIFT_BADGE_ID, GIFT_BADGE_FLOATING_ID]) {
      const badge = document.getElementById(id);
      if (!badge) continue;
      badge.textContent = String(count);
      badge.hidden = count <= 0;
    }
  }
  function ensureGiftPanel() {
    if (state.giftPanel) return state.giftPanel;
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
    state.giftPanel = panel;
    return panel;
  }
  function ensureReceivedPanel() {
    if (state.receivedGiftPanel) return state.receivedGiftPanel;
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
    state.receivedGiftPanel = panel;
    return panel;
  }
  function ensurePicker() {
    if (state.giftPicker) return state.giftPicker;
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
    state.giftPicker = picker;
    return picker;
  }
  function ensureConfirm() {
    if (state.giftConfirm) return state.giftConfirm;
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
    state.giftConfirm = modal;
    return modal;
  }
  function applyGiftTheme(element) {
    if (element) element.classList.add("fairy-post-gift-floating");
  }
  function getGiftAnchor(kind) {
    if (state.uiMode === "embedded") {
      return document.querySelector(`[data-v2-gift="${kind}"]`);
    }
    return document.getElementById(kind === "received" ? RECEIVED_GIFT_LAUNCHER_ID : GIFT_LAUNCHER_ID);
  }
  function positionGiftPanel(panel, kind) {
    if (!panel || panel.hidden) return;
    const button = getGiftAnchor(kind);
    if (!button) {
      panel.style.left = "8px";
      panel.style.top = "auto";
      panel.style.bottom = "150px";
      panel.style.transform = "none";
      return;
    }
    const rect = button.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || 560;
    const left = Math.max(8, Math.min(rect.left - panelWidth / 3, window.innerWidth - panelWidth - 8));
    const bottom = Math.max(8, window.innerHeight - rect.top + 8);
    panel.style.left = `${left}px`;
    panel.style.top = "auto";
    panel.style.bottom = `${bottom}px`;
    panel.style.transform = "none";
    const maxHeight = Math.max(180, rect.top - 16);
    panel.style.maxHeight = `${kind === "received" ? Math.min(420, maxHeight) : maxHeight}px`;
  }
  function positionGiftPicker() {
    const picker = state.giftPicker;
    if (!picker || picker.hidden) return;
    const button = getGiftAnchor(state.giftPickerAnchor || "send");
    if (!button) {
      picker.style.left = "8px";
      picker.style.top = "auto";
      picker.style.bottom = "150px";
      return;
    }
    const rect = button.getBoundingClientRect();
    const pickerWidth = picker.offsetWidth || 620;
    const left = Math.max(8, Math.min(rect.left - pickerWidth / 3, window.innerWidth - pickerWidth - 8));
    const toolbar = document.getElementById("fairy-post-v2-toolbar");
    const toolbarTop = state.uiMode === "embedded" && toolbar ? toolbar.getBoundingClientRect().top : rect.top;
    const bottom = Math.max(0, window.innerHeight - toolbarTop);
    const available = Math.max(180, toolbarTop - 8);
    picker.style.left = `${left}px`;
    picker.style.top = "auto";
    picker.style.bottom = `${bottom}px`;
    if (state.giftPickerLayout === "grid") {
      const height = Math.min(420, available);
      picker.style.height = `${height}px`;
      picker.style.maxHeight = `${height}px`;
    } else {
      picker.style.height = "auto";
      const cap = state.giftPickerLayout === "character" ? 320 : 360;
      picker.style.maxHeight = `${Math.min(cap, available)}px`;
    }
  }
  function positionGiftPanels() {
    positionGiftPanel(state.giftPanel, "send");
    positionGiftPanel(state.receivedGiftPanel, "received");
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
    state.giftDraft.status = "";
    renderGiftPanel();
    setGiftStatus("");
    positionGiftPanel(panel, "send");
    requestAnimationFrame(() => positionGiftPanel(panel, "send"));
  }
  function closeGiftPanel() {
    if (state.giftPanel) state.giftPanel.hidden = true;
  }
  function toggleGiftPanel() {
    if (state.giftPanel && !state.giftPanel.hidden) closeGiftPanel();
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
    if (state.receivedGiftPanel) state.receivedGiftPanel.hidden = true;
  }
  function toggleReceivedGiftPanel() {
    if (state.receivedGiftPanel && !state.receivedGiftPanel.hidden) closeReceivedGiftPanel();
    else openReceivedGiftPanel();
  }
  function closeGiftPicker(restoreGiftPanel = true) {
    const shouldRestore = restoreGiftPanel && state.giftPanelHiddenByPicker;
    if (state.giftPicker) {
      state.giftPicker.hidden = true;
      state.giftPicker.classList.remove("is-open");
    }
    state.giftPickerContext = null;
    state.giftPanelHiddenByPicker = false;
    if (shouldRestore && state.giftPanel) {
      state.giftPanel.hidden = false;
      renderGiftPanel();
      positionGiftPanel(state.giftPanel, "send");
    }
  }
  function closeGiftConfirm() {
    if (state.giftConfirm) state.giftConfirm.hidden = true;
    state.giftConfirmContext = null;
  }
  function closeGiftUi() {
    closeGiftPanel();
    closeReceivedGiftPanel();
    closeGiftPicker(false);
    closeGiftConfirm();
  }
  function isGiftUiTarget(target) {
    return Boolean(
      state.giftPanel?.contains(target) || state.receivedGiftPanel?.contains(target) || state.giftPicker?.contains(target) || state.giftConfirm?.contains(target)
    );
  }
  function setGiftStatus(message, error = false) {
    state.giftDraft.status = message;
    const element = state.giftPanel?.querySelector("[data-gift-status]");
    if (element) {
      element.textContent = message || "";
      element.hidden = !message;
      element.classList.toggle("is-error", Boolean(error));
    }
    const received = state.receivedGiftPanel?.querySelector("[data-received-gift-status]");
    if (received) {
      received.textContent = message || "";
      received.hidden = !message;
      received.classList.toggle("is-error", Boolean(error));
    }
  }
  function renderGiftPanel() {
    const panel = state.giftPanel;
    if (!panel) return;
    renderTargetPreview(panel.querySelector("[data-gift-target-preview]"), state.giftDraft.target);
    renderItemPreview(panel.querySelector("[data-gift-item-preview]"), state.giftDraft.item);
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
  var assetByNameCache = null;
  var assetByNameSignature = "";
  function findAssetByName(name) {
    try {
      const groups = window.AssetGroup || [];
      const assetMapSize = window.AssetMap?.size || 0;
      const signature = `${groups.length}:${groups.reduce((sum, group) => sum + (group?.Asset?.length || 0), 0)}:${assetMapSize}`;
      if (!assetByNameCache || signature !== assetByNameSignature) {
        assetByNameCache = /* @__PURE__ */ new Map();
        assetByNameSignature = signature;
        for (const group of groups) {
          for (const asset of group.Asset || []) {
            if (asset?.Name && !assetByNameCache.has(asset.Name)) {
              assetByNameCache.set(asset.Name, asset);
            }
          }
        }
        if (window.AssetMap) {
          for (const asset of window.AssetMap.values()) {
            if (asset?.Name && !assetByNameCache.has(asset.Name)) {
              assetByNameCache.set(asset.Name, asset);
            }
          }
        }
      }
      return assetByNameCache.get(name) || null;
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
  function pluginCharacters() {
    const list = Array.isArray(window.ChatRoomCharacter) ? window.ChatRoomCharacter : [];
    const self = selfMemberNumber();
    return list.filter((character) => {
      const member = Number(character?.MemberNumber) || 0;
      return member && member !== self && state.presence.has(member);
    });
  }
  function onGiftPanelClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest(GIFT_CLOSE_SELECTOR)) {
      closeGiftPanel();
      return;
    }
    if (giftSending) return;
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
          state.giftDraft.target = character;
          state.giftDraft.targetSource = "room";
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
    if (!state.giftPanel || state.giftPanel.hidden) return;
    setGiftStatus("");
    const items = friends.map((friend) => ({
      key: `online-${friend.MemberNumber}`,
      label: friend.Nickname,
      detail: `#${friend.MemberNumber}`,
      onSelect: () => {
        state.giftDraft.target = friend;
        state.giftDraft.targetSource = "online";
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
            state.giftDraft.item = {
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
            state.giftDraft.item = {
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
    state.giftPickerAnchor = anchor === "received" ? "received" : "send";
    state.giftPickerLayout = layout;
    picker.classList.toggle("is-character", layout === "character");
    picker.classList.toggle("is-list", layout === "list");
    picker.classList.toggle("is-grid", layout === "grid");
    if (state.giftPanel && !state.giftPanel.hidden) {
      state.giftPanel.hidden = true;
      state.giftPanelHiddenByPicker = true;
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
    state.giftPickerContext = { title, items, emptyText };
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
    state.giftConfirmContext = { onConfirm };
  }
  function onConfirmClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest("[data-gift-confirm-cancel]")) {
      closeGiftConfirm();
      return;
    }
    if (target.closest("[data-gift-confirm-ok]")) {
      const callback = state.giftConfirmContext?.onConfirm;
      closeGiftConfirm();
      if (typeof callback === "function") callback();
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
      const gift = state.receivedGifts.find((entry) => entry.id === id);
      if (!gift) return;
      if (gift.kind === "outfit") openOutfitPicker("accept", gift);
      else openCraftPicker("accept", gift);
    }
  }
  function renderReceivedPanel() {
    const panel = state.receivedGiftPanel;
    if (!panel) return;
    const list = panel.querySelector("[data-received-gift-list]");
    const empty = panel.querySelector("[data-received-gift-empty]");
    if (!list) return;
    list.replaceChildren();
    if (empty) empty.hidden = state.receivedGifts.length > 0;
    for (const gift of state.receivedGifts) {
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
    const index = state.receivedGifts.findIndex((gift) => gift.id === id);
    if (index >= 0) state.receivedGifts.splice(index, 1);
  }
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
    if (giftSending) return;
    const target = state.giftDraft.target;
    const item = state.giftDraft.item;
    if (!target) {
      setGiftStatus("\u8BF7\u5148\u9009\u62E9\u8D60\u9001\u5BF9\u8C61", true);
      return;
    }
    if (!item) {
      setGiftStatus("\u8BF7\u5148\u9009\u62E9\u8D60\u9001\u7269\u54C1", true);
      return;
    }
    const targetSource = state.giftDraft.targetSource === "online" ? "online" : "room";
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
    giftSending = true;
    const sendButton = state.giftPanel?.querySelector('[data-gift-action="send"]');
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
      state.giftDraft.target = null;
      state.giftDraft.item = null;
      state.giftDraft.targetSource = null;
      state.giftDraft.status = "";
      renderGiftPanel();
      setGiftStatus("");
      closeGiftPanel();
    } catch (error) {
      console.warn("[FairyPost] gift send failed", error);
      setGiftStatus("\u53D1\u9001\u5931\u8D25", true);
    } finally {
      giftSending = false;
      if (sendButton) sendButton.disabled = false;
    }
  }
  function receiveGiftData(giftId, data, sender, transport) {
    const member = Number(sender?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber()) return true;
    const payload = decompressGiftPayload(data);
    if (!validGiftPayload(payload)) return true;
    const id = `${member}-${giftId || makeGiftId()}`;
    if (!state.receivedGifts.some((gift) => gift.id === id)) {
      state.receivedGifts.push({
        id,
        kind: payload.Kind,
        data: payload.Data,
        name: payload.Name.trim(),
        senderName: getNickname(sender),
        senderNumber: member,
        receivedAt: Date.now()
      });
      while (state.receivedGifts.length > MAX_RECEIVED_GIFTS) state.receivedGifts.shift();
      updateGiftBadge();
      if (state.receivedGiftPanel && !state.receivedGiftPanel.hidden) renderReceivedPanel();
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
    let receive = pendingBeepGiftReceives.get(key);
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
        if (pendingBeepGiftReceives.get(key) === receive) pendingBeepGiftReceives.delete(key);
      }, GIFT_BEEP_RECEIVE_TIMEOUT_MS);
      pendingBeepGiftReceives.set(key, receive);
    }
    if (receive.count !== count || receive.length !== length) return true;
    if (receive.chunks[index] !== void 0) return true;
    receive.chunks[index] = chunk;
    receive.received++;
    if (receive.received < receive.count) return true;
    clearTimeout(receive.timer);
    pendingBeepGiftReceives.delete(key);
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
    const before = state.receivedGifts.length;
    state.receivedGifts = state.receivedGifts.filter((gift) => gift.receivedAt >= cutoff);
    if (state.receivedGifts.length !== before) {
      updateGiftBadge();
      if (state.receivedGiftPanel && !state.receivedGiftPanel.hidden) renderReceivedPanel();
    }
  }
  function cleanupGiftUi({ preserveReceived = false } = {}) {
    closeGiftUi();
    for (const pending of pendingGiftDeliveries.values()) clearTimeout(pending.timer);
    pendingGiftDeliveries.clear();
    state.giftDraft.target = null;
    state.giftDraft.item = null;
    state.giftDraft.targetSource = null;
    if (!preserveReceived) {
      for (const receive of pendingBeepGiftReceives.values()) clearTimeout(receive.timer);
      pendingBeepGiftReceives.clear();
      state.receivedGifts = [];
    }
    state.giftPanel?.remove();
    state.receivedGiftPanel?.remove();
    state.giftPicker?.remove();
    state.giftConfirm?.remove();
    state.giftPanel = null;
    state.receivedGiftPanel = null;
    state.giftPicker = null;
    state.giftConfirm = null;
    updateGiftBadge();
  }

  // src/bubble/bubble-mask.js
  var BUBBLE_MASK_PATH = "M 103.0 12.0 C 107.5 11.2 113.5 11.7 117.0 12.0 C 120.5 12.3 121.3 12.8 124.0 14.0 C 126.7 15.2 130.0 16.3 133.0 19.0 C 136.0 21.7 139.7 28.2 142.0 30.0 C 144.3 31.8 145.2 30.7 147.0 30.0 C 148.8 29.3 150.8 27.0 153.0 26.0 C 155.2 25.0 156.7 24.3 160.0 24.0 C 163.3 23.7 168.7 23.2 173.0 24.0 C 177.3 24.8 182.7 27.2 186.0 29.0 C 189.3 30.8 191.8 33.7 193.0 35.0 C 194.2 36.3 192.5 36.3 193.0 37.0 C 193.5 37.7 195.0 37.7 196.0 39.0 C 197.0 40.3 198.2 42.7 199.0 45.0 C 199.8 47.3 200.7 49.3 201.0 53.0 C 201.3 56.7 198.2 63.7 201.0 67.0 C 203.8 70.3 214.8 71.5 218.0 73.0 C 221.2 74.5 219.0 75.2 220.0 76.0 C 221.0 76.8 223.3 77.3 224.0 78.0 C 224.7 78.7 223.3 79.2 224.0 80.0 C 224.7 80.8 226.8 81.5 228.0 83.0 C 229.2 84.5 230.0 85.0 231.0 89.0 C 232.0 93.0 233.8 102.3 234.0 107.0 C 234.2 111.7 233.0 114.0 232.0 117.0 C 231.0 120.0 230.2 122.2 228.0 125.0 C 225.8 127.8 221.5 132.0 219.0 134.0 C 216.5 136.0 214.7 136.5 213.0 137.0 C 211.3 137.5 210.3 136.5 209.0 137.0 C 207.7 137.5 205.7 137.2 205.0 140.0 C 204.3 142.8 205.5 150.3 205.0 154.0 C 204.5 157.7 203.7 159.2 202.0 162.0 C 200.3 164.8 196.5 169.5 195.0 171.0 C 193.5 172.5 193.7 170.5 193.0 171.0 C 192.3 171.5 192.8 172.7 191.0 174.0 C 189.2 175.3 184.7 177.8 182.0 179.0 C 179.3 180.2 178.5 180.7 175.0 181.0 C 171.5 181.3 165.5 181.8 161.0 181.0 C 156.5 180.2 150.5 177.3 148.0 176.0 C 145.5 174.7 147.2 173.5 146.0 173.0 C 144.8 172.5 142.5 172.2 141.0 173.0 C 139.5 173.8 139.7 176.2 137.0 178.0 C 134.3 179.8 130.8 182.8 125.0 184.0 C 119.2 185.2 108.2 185.8 102.0 185.0 C 95.8 184.2 91.7 181.5 88.0 179.0 C 84.3 176.5 81.8 172.8 80.0 170.0 C 78.2 167.2 78.7 163.5 77.0 162.0 C 75.3 160.5 72.8 160.8 70.0 161.0 C 67.2 161.2 64.0 163.2 60.0 163.0 C 56.0 162.8 49.8 161.3 46.0 160.0 C 42.2 158.7 39.7 157.0 37.0 155.0 C 34.3 153.0 31.8 150.3 30.0 148.0 C 28.2 145.7 27.0 143.3 26.0 141.0 C 25.0 138.7 24.3 137.3 24.0 134.0 C 23.7 130.7 23.2 125.2 24.0 121.0 C 24.8 116.8 27.0 112.0 29.0 109.0 C 31.0 106.0 34.8 105.0 36.0 103.0 C 37.2 101.0 36.7 98.7 36.0 97.0 C 35.3 95.3 33.2 95.5 32.0 93.0 C 30.8 90.5 29.3 86.2 29.0 82.0 C 28.7 77.8 29.2 71.8 30.0 68.0 C 30.8 64.2 32.0 62.0 34.0 59.0 C 36.0 56.0 39.2 52.3 42.0 50.0 C 44.8 47.7 48.0 46.2 51.0 45.0 C 54.0 43.8 56.2 43.2 60.0 43.0 C 63.8 42.8 71.3 44.3 74.0 44.0 C 76.7 43.7 75.3 43.3 76.0 41.0 C 76.7 38.7 77.3 32.0 78.0 30.0 C 78.7 28.0 79.3 30.0 80.0 29.0 C 80.7 28.0 80.3 26.0 82.0 24.0 C 83.7 22.0 86.5 19.0 90.0 17.0 C 93.5 15.0 98.5 12.8 103.0 12.0 Z";

  // src/bubble/bubble.js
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
    documentPointerHandler: null
  };
  var bubbleLayerEnabled = false;
  function formatKb(value) {
    return `${(Math.max(0, value) / 1024).toFixed(1)}KB`;
  }
  function getBubbleFontFamily() {
    try {
      const family = getComputedStyle(document.body).fontFamily;
      if (family) return family;
    } catch {
    }
    return "Arial, Helvetica, sans-serif";
  }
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
    bubble.preview.style.backgroundSize = `${BOARD_SIZE}px ${BOARD_SIZE}px`;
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
  function selfMemberNumber2() {
    return Number(window.Player?.MemberNumber) || 0;
  }
  function findBubbleCharacter(member) {
    const self = selfMemberNumber2();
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
    rebuildBubbleCharacter(selfMemberNumber2());
    for (const member of bubble.remoteBubbles.keys()) {
      rebuildBubbleCharacter(member);
    }
  }
  function isInRoom() {
    return Boolean(window.ChatRoomData) && typeof window.ServerSend === "function";
  }
  function sendBubbleState(target = 0) {
    if (!isInRoom()) return false;
    const content = bubble.savedContentBase64 || "";
    if (content && content.length > BUBBLE_SIZE_LIMIT) return false;
    const member = Number(target) || 0;
    if (member && member === selfMemberNumber2()) return false;
    const entry = {
      Tag: BUBBLE_CONTENT,
      V: PROTO,
      MV: MOD_VERSION,
      Has: Boolean(content),
      D: content,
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
    if (!isInRoom()) return false;
    const member = Number(target) || 0;
    if (member && member === selfMemberNumber2()) return false;
    const entry = {
      Tag: BUBBLE_SETTINGS_CONTENT,
      V: PROTO,
      MV: MOD_VERSION,
      Has: Boolean(bubble.savedContentBase64),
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
      if (member && member !== selfMemberNumber2()) visible.add(member);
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
    if (!member || member === selfMemberNumber2()) return true;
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
    if (!member || member === selfMemberNumber2()) return true;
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
    const isSelf = member === selfMemberNumber2();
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
    const isSelf = member === selfMemberNumber2();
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
      if (bubbleLayerEnabled) {
        try {
          drawBubbleOnCharacterCanvas(args[0]);
        } catch (error) {
          console.warn("[FairyPost] bubble character layer draw failed", error);
        }
      }
      return result;
    });
    const cropHook = layerHook ? hook("DrawImageEx", 10, onBubbleCharacterDraw) : false;
    bubbleLayerEnabled = Boolean(layerHook && cropHook);
    hook("ChatRoomCharacterViewDrawOverlay", 10, (args, next) => {
      try {
        const C = args[0];
        if (!bubbleLayerEnabled || !C || bubble.layerStatus.get(C) !== true) {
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
        if (member && member !== selfMemberNumber2()) {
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
      if (isInRoom()) announceBubble();
    }, 1200);
  }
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
  function getBubbleAnchor() {
    if (state.uiMode === "embedded") {
      return document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-panel="bubble"]`);
    }
    return state.bubbleLauncher;
  }
  function positionBubblePanel() {
    const panel = bubble.panel;
    if (!panel || panel.hidden) return;
    const anchor = getBubbleAnchor();
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || 668;
    panel.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8))}px`;
    panel.style.top = "auto";
    panel.style.bottom = `${Math.max(8, window.innerHeight - rect.top + 8)}px`;
    panel.style.maxHeight = `${Math.max(180, rect.top - 16)}px`;
  }
  function positionBubblePanelUi() {
    positionBubblePanel();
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
    if (!bubble.toolbar) return;
    const button = bubble.toolbar.querySelector('[data-bubble-action="undo"]');
    if (!button) return;
    button.textContent = `\u64A4\u9500 ${bubble.history.length}/${HISTORY_LIMIT}`;
    button.disabled = bubble.history.length === 0;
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
    if (changed) rebuildBubbleCharacter(selfMemberNumber2());
  }
  function discardBubbleHeadDraft() {
    if (!bubble.headSettingsDirty) return;
    const changed = isBubbleHeadSettingsChanged();
    bubble.headDraft = { ...bubble.headConfirmed };
    bubble.headSettingsDirty = false;
    syncBubbleHeadSettingInputs();
    if (changed) rebuildBubbleCharacter(selfMemberNumber2());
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
    rebuildBubbleCharacter(selfMemberNumber2());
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
    rebuildBubbleCharacter(selfMemberNumber2());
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
    if (bubble.history.length > HISTORY_LIMIT) bubble.history.shift();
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
      textElement.textContent = `--/${formatKb(BUBBLE_SIZE_LIMIT)}`;
      return;
    }
    const ratio = BUBBLE_SIZE_LIMIT > 0 ? base64Length / BUBBLE_SIZE_LIMIT : 0;
    const width = Math.max(0, Math.min(1, ratio)) * 100;
    let color = "#43a047";
    if (ratio >= 2 / 3) color = "#e53935";
    else if (ratio >= 1 / 3) color = "#fdd835";
    fillElement.style.width = `${width.toFixed(1)}%`;
    fillElement.style.background = color;
    textElement.textContent = `${formatKb(base64Length)}/${formatKb(BUBBLE_SIZE_LIMIT)}`;
    meter.setAttribute("aria-valuenow", String(base64Length));
    meter.setAttribute("aria-valuetext", textElement.textContent);
  }
  function updateBubbleColorButton() {
    if (!bubble.toolbar) return;
    const swatch = bubble.toolbar.querySelector(".fairy-post-swatch");
    if (swatch) swatch.style.background = bubble.color;
    for (const option of bubble.toolbar.querySelectorAll("[data-bubble-color]")) {
      option.classList.toggle("is-active", option.dataset.bubbleColor === bubble.color);
    }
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
    if (bubble.tool === "text") {
      menu.innerHTML = TEXT_SIZES.map((size) => `<button type="button" data-bubble-text-size="${size}">${size}px</button>`).join("");
    } else {
      menu.innerHTML = BRUSH_SIZES.map((size) => `<button type="button" data-bubble-size="${size}"><span class="fairy-post-size-line" style="height:${size}px"></span>${size}px</button>`).join("");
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
		<button type="button" class="fairy-post-bubble-delete" data-bubble-action="delete" title="\u5220\u9664\u5F53\u524D\u6C14\u6CE1">\u5220\u9664\u6C14\u6CE1</button>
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
	<button type="button" data-bubble-menu="color" aria-expanded="false" title="\u989C\u8272"><span class="fairy-post-swatch"></span>\u989C\u8272</button>
	<div id="${SIZE_METER_ID2}" class="fairy-post-bubble-size-meter" title="\u88C1\u526A\u540E\u5185\u5BB9 PNG Base64 \u5927\u5C0F" role="progressbar" aria-valuemin="0" aria-valuemax="${BUBBLE_SIZE_LIMIT}" aria-valuenow="0">
		<div id="${SIZE_TRACK_ID2}" class="fairy-post-bubble-size-track"><div id="${SIZE_FILL_ID2}" class="fairy-post-bubble-size-fill"></div></div>
		<div id="${SIZE_TEXT_ID2}" class="fairy-post-bubble-size-text">0.0KB/${formatKb(BUBBLE_SIZE_LIMIT)}</div>
	</div>
	<button type="button" data-bubble-action="undo" disabled title="\u64A4\u9500\u4E0A\u4E00\u6B65">\u64A4\u9500 0/${HISTORY_LIMIT}</button>
	<button type="button" data-bubble-action="clear" title="\u6E05\u7A7A\u753B\u677F">\u6E05\u7A7A\u753B\u677F</button>
	<button type="button" data-bubble-action="save" disabled title="\u4FDD\u5B58\u6C14\u6CE1">\u4FDD\u5B58\u6C14\u6CE1</button>

	<div class="fairy-post-menu" data-menu-panel="tool" hidden>
		${TOOL_DEFS.map((tool) => `<button type="button" data-bubble-tool="${tool.id}">${tool.name}</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="size" hidden>
		${BRUSH_SIZES.map((size) => `<button type="button" data-bubble-size="${size}"><span class="fairy-post-size-line" style="height:${size}px"></span>${size}px</button>`).join("")}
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
    bubble.canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    if (bubble.stage) {
      bubble.stage.addEventListener("pointerdown", onBubbleStagePointerDown);
      bubble.stage.addEventListener("pointermove", onBubbleStagePointerMove);
      bubble.stage.addEventListener("pointerup", onBubbleStagePointerUp);
      bubble.stage.addEventListener("pointercancel", onBubbleStagePointerUp);
      bubble.stage.addEventListener("contextmenu", (event) => event.preventDefault());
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
      closeBubbleMenus();
      menu.hidden = !open;
      menuButton.setAttribute("aria-expanded", open ? "true" : "false");
      if (!menu.hidden && bubble.toolbar) {
        menu.style.right = "auto";
        const maxLeft = Math.max(6, bubble.toolbar.clientWidth - menu.offsetWidth - 6);
        menu.style.left = `${Math.max(6, Math.min(menuButton.offsetLeft, maxLeft))}px`;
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
    editor.overlay.style.left = `${editor.x}px`;
    editor.overlay.style.top = `${editor.y}px`;
    editor.overlay.style.width = `${editor.boxW}px`;
    editor.overlay.style.height = `${editor.boxH}px`;
    editor.overlay.style.transform = `rotate(${editor.rotation}deg)`;
    editor.content.style.fontFamily = editor.fontFamily;
    editor.content.style.fontSize = `${editor.fontSize}px`;
    editor.content.style.color = editor.color;
    editor.content.style.lineHeight = `${editor.lineHeight}px`;
    editor.content.style.padding = `${TEXT_PAD}px`;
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
      editor.drag = {
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: editor.x,
        startY: editor.y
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
        editor.drag.startX + (event.clientX - editor.drag.startClientX),
        0,
        Math.max(0, BOARD_SIZE - editor.boxW)
      );
      editor.y = clamp(
        editor.drag.startY + (event.clientY - editor.drag.startClientY),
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
    if (!bubble.ctx || bubble.textEditor) return;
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
  function clearBubbleBoard() {
    cancelBubbleText();
    if (!bubble.ctx) return;
    bubble.ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    bubble.history.length = 0;
    updateBubbleUndoButton();
    setBubbleDirty(false);
    scheduleBubbleSizeUpdate();
  }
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
        rebuildBubbleCharacter(selfMemberNumber2());
      }
    };
    image.src = `data:image/png;base64,${contentBase64}`;
    bubble.savedContentBase64 = contentBase64;
    bubble.savedContentImage = image;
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
    rebuildBubbleCharacter(selfMemberNumber2());
    announceBubble();
    setBubbleStatus("");
  }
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
  function openBubblePanel() {
    closeOtherPanelsForBubble();
    const panel = ensureBubblePanel();
    if (!panel) return;
    resetBubbleHeadDraft();
    panel.hidden = false;
    state.bubbleLauncher?.setAttribute("aria-expanded", "true");
    closeBubbleMenus();
    renderBubbleToolbarState();
    updateBubbleSizeMeter();
    void loadBubbleBackground();
    positionBubblePanel();
    requestAnimationFrame(() => {
      if (bubble.panel && !bubble.panel.hidden) positionBubblePanel();
    });
  }
  function closeBubblePanel() {
    if (!bubble.panel) return;
    cancelBubbleText();
    cancelBubbleImagePlacement();
    closeBubbleMenus();
    discardBubbleHeadDraft();
    bubble.panel.hidden = true;
    state.bubbleLauncher?.setAttribute("aria-expanded", "false");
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
    return Boolean(bubble.panel?.contains(target) || state.bubbleLauncher?.contains(target));
  }
  function cleanupBubbleUi() {
    closeBubblePanel();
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
  var FOLDER_X = 260;
  var FOLDER_Y = 5;
  var FOLDER_SIZE = 35;
  var initialPresenceTimer = null;
  function selfMemberNumber3() {
    return Number(window.Player?.MemberNumber) || 0;
  }
  function isInRoom2() {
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
    if (!member || member === selfMemberNumber3()) return;
    const previous = state.presence.get(member);
    state.presence.set(member, {
      version: cleanVersion(version) || previous?.version || ""
    });
  }
  function sendPresence(target = 0) {
    if (!isInRoom2() || typeof window.ServerSend !== "function") return;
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
    if (!isInRoom2()) return;
    sendPresence();
  }
  function handlePresence(data, sender) {
    if (!data || data.Content !== PRESENCE_CONTENT) return false;
    const member = Number(sender?.MemberNumber) || 0;
    if (!member || member === selfMemberNumber3()) return true;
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
    state.peerTooltip = element;
    return element;
  }
  function hidePeerTooltip() {
    const element = state.peerTooltip || document.getElementById("fairy-post-peer-tooltip");
    if (element) element.hidden = true;
  }
  function updatePeerTooltip() {
    const element = ensureTooltip();
    const canvas = (typeof window.MainCanvas !== "undefined" ? window.MainCanvas : null)?.canvas ?? document.getElementById("MainCanvas");
    if (!state.iconRects.length || !isChatRoom() || !canvas) {
      element.hidden = true;
      return;
    }
    const mouseX = Number(window.MouseX);
    const mouseY = Number(window.MouseY);
    if (!Number.isFinite(mouseX) || !Number.isFinite(mouseY)) {
      element.hidden = true;
      return;
    }
    const hit = state.iconRects.find((rect) => mouseX >= rect.x && mouseX <= rect.x + rect.size && mouseY >= rect.y && mouseY <= rect.y + rect.size);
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
    const left = Math.min(pageX + 12, window.innerWidth - element.offsetWidth - 8);
    const top = Math.min(pageY + 16, window.innerHeight - element.offsetHeight - 8);
    element.style.left = `${Math.max(4, left)}px`;
    element.style.top = `${Math.max(4, top)}px`;
  }
  function drawPeerFolder(C, charX, charY, zoom) {
    const stats = state.peerDrawStats;
    try {
      const member = Number(C?.MemberNumber) || 0;
      if (!member) return;
      const isSelf = member === selfMemberNumber3();
      if (!isSelf && !state.presence.has(member)) return;
      if (!iconsVisible()) return;
      const x0 = Number(charX);
      const y0 = Number(charY);
      const z = Number(zoom);
      if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(z)) return;
      const peer = isSelf ? null : state.presence.get(member);
      const version = isSelf ? MOD_VERSION : peer?.version || "";
      if (!isSelf && !parseVersion(version)) return;
      const incompatible = !isSelf && !isCompatibleVersion(version);
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const last = state.lastIconAt.get(member) || 0;
      if (now - last < 4) return;
      state.lastIconAt.set(member, now);
      const size = FOLDER_SIZE * z;
      const x = x0 + (FOLDER_X - FOLDER_SIZE) * z;
      const y = y0 + FOLDER_Y * z;
      state.iconRects.push({ x, y, size, version, incompatible });
      state.drawnPeers.add(member);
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
    state.peerDrawStats.status++;
    state.peerStatusDraws++;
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
      if (state.peerStatusDraws > 0) return result;
      const C = args[0];
      const list = window.ChatRoomCharacterDrawlist;
      if (!Array.isArray(list) || !list.includes(C)) return result;
      if (iconsVisible()) drawPeerFolder(C, args[1], args[2], args[3]);
    } catch {
    }
    return result;
  }
  function resetPresence() {
    state.presence.clear();
    state.iconRects.length = 0;
    state.drawnPeers.clear();
    state.lastIconAt.clear();
    state.peerStatusDraws = 0;
    hidePeerTooltip();
  }
  function cleanupPeerPresence() {
    if (initialPresenceTimer) {
      clearTimeout(initialPresenceTimer);
      initialPresenceTimer = null;
    }
    resetPresence();
    state.peerTooltip?.remove();
    state.peerTooltip = null;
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
      state.iconRects.length = 0;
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
        if (member && member !== selfMemberNumber3()) sendPresence(member);
      } catch {
      }
      return result;
    });
    hook("ChatRoomSyncMemberLeave", 10, (args, next) => {
      try {
        const member = Number(args?.[0]?.SourceMemberNumber) || 0;
        if (member) {
          state.presence.delete(member);
          state.drawnPeers.delete(member);
          state.lastIconAt.delete(member);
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
      if (!isInRoom2()) {
        if (initialPresenceTimer) {
          clearTimeout(initialPresenceTimer);
          initialPresenceTimer = null;
        }
        resetPresence();
      } else {
        state.iconRects.length = 0;
        hidePeerTooltip();
      }
      return next(args);
    });
    initialPresenceTimer = window.setTimeout(() => {
      initialPresenceTimer = null;
      if (isInRoom2()) announcePresence();
    }, 1200);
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
  var EMOJI_REPO = "Feylua/FairyPost";
  var EMOJI_BRANCH = "main";
  var EMOJI_DIRECTORY = "emoji";
  var EMOJI_IMAGE_RE = /\.(?:png|jpe?g|gif|webp|bmp|svg)$/i;
  var EMOJI_FALLBACK_NAMES = ["Sleepy.png", "Welcome.png"];
  var EMOJI_COMPRESS_MAX_DIMENSION = 2048;
  var EMOJI_COMPRESS_QUALITIES = [0.9, 0.75, 0.6, 0.45, 0.3, 0.2, 0.1];
  var shareToastTimer = null;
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
    if (state.panel && !state.panel.hidden && showStatus(text)) return;
    try {
      if (typeof ChatRoomSendLocal === "function") ChatRoomSendLocal(String(text));
    } catch {
    }
  }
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
    return state.uiMode === "embedded" ? document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-share]`) : state.shareLauncher;
  }
  function updateShareButtonState(expanded) {
    const v2ShareButton = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-share]`);
    if (v2ShareButton) v2ShareButton.setAttribute("aria-expanded", String(expanded));
    if (state.shareLauncher) state.shareLauncher.setAttribute("aria-expanded", String(expanded));
  }
  function positionShareMenu(anchor = getShareAnchor()) {
    const menu = state.shareMenu;
    if (!menu || menu.hidden || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = menu.offsetWidth || 220;
    const height = menu.offsetHeight || 96;
    const gap = 8;
    const left = Math.max(
      8,
      Math.min(
        window.innerWidth - width - 8,
        rect.left + rect.width / 2 - width / 2
      )
    );
    let top = rect.top - height - gap;
    if (top < 8) top = Math.min(window.innerHeight - height - 8, rect.bottom + gap);
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.max(8, Math.round(top))}px`;
  }
  function ensureShareMenu() {
    if (state.shareMenu) return state.shareMenu;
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
    state.shareMenu = menu;
    return menu;
  }
  function closeShareMenu() {
    if (!state.shareMenu) return;
    state.shareMenu.hidden = true;
    updateShareButtonState(false);
  }
  function toggleShareMenu(anchor = getShareAnchor()) {
    const menu = ensureShareMenu();
    if (!menu.hidden) {
      closeShareMenu();
      return;
    }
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
      const left = Math.max(
        8,
        Math.min(
          window.innerWidth - toast.offsetWidth - 8,
          rect.left + rect.width / 2 - toast.offsetWidth / 2
        )
      );
      const top = Math.max(8, rect.top - toast.offsetHeight - 8);
      toast.style.left = `${left}px`;
      toast.style.top = `${top}px`;
    }
    clearTimeout(shareToastTimer);
    shareToastTimer = setTimeout(() => {
      toast.hidden = true;
      shareToastTimer = null;
    }, 2e3);
  }
  function hideShareToast() {
    clearTimeout(shareToastTimer);
    shareToastTimer = null;
    const toast = document.getElementById("fairy-post-share-toast");
    if (toast) toast.hidden = true;
  }
  function scratchCardIcon() {
    return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<path d="M7 9.8h6M7 12.5h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	<circle cx="17" cy="12" r="2.6" fill="none" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="1.5 1.5"/>
</svg>`;
  }
  function onDocumentFocusIn(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("#InputChat")) hideShareToast();
  }
  function injectStyle() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = styles_default;
    state.style = style;
  }
  function ensureLauncher() {
    if (!state.active) return;
    if (state.uiMode === "embedded") {
      ensureV2Toolbar();
      return;
    }
    const chatDiv = document.getElementById("chat-room-div");
    const chatLog = document.getElementById("TextAreaChatLog");
    const input = document.getElementById("InputChat");
    if (!window.ChatRoomData || !chatDiv || !chatLog || !input) {
      if (state.uiMode === "floating") return;
      closeVoicePanel();
      removeLauncher();
      return;
    }
    const inputRect = input.getBoundingClientRect();
    if (inputRect.width <= 0 || inputRect.height <= 0) {
      if (state.uiMode === "floating") return;
      closePanel();
      closeFilePanel();
      closeVoicePanel();
      closeRedPacketPanel();
      closeScratchCardPanel();
      for (const button of [state.toggleLauncher, state.emojiLauncher, state.bubbleLauncher, state.launcher, state.fileLauncher, state.voiceLauncher, state.redPacketLauncher, state.scratchCardLauncher, state.cacheLauncher, state.giftLauncher, state.receivedGiftLauncher, state.shareLauncher, state.uiSwitchLauncher]) {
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
    state.toggleLauncher = toggleLauncher;
    let launcher = document.getElementById(LAUNCHER_ID);
    if (!launcher) {
      launcher = createLauncher();
      document.body.appendChild(launcher);
    }
    state.launcher = launcher;
    let emojiLauncher = document.getElementById(EMOJI_LAUNCHER_ID);
    if (!emojiLauncher) {
      emojiLauncher = createEmojiLauncher();
      document.body.appendChild(emojiLauncher);
    }
    state.emojiLauncher = emojiLauncher;
    let bubbleLauncher = document.getElementById(BUBBLE_LAUNCHER_ID);
    if (!bubbleLauncher) {
      bubbleLauncher = createBubbleLauncher();
      document.body.appendChild(bubbleLauncher);
    }
    state.bubbleLauncher = bubbleLauncher;
    let fileLauncher = document.getElementById(FILE_LAUNCHER_ID);
    if (!fileLauncher) {
      fileLauncher = createFileLauncher();
      document.body.appendChild(fileLauncher);
    }
    state.fileLauncher = fileLauncher;
    let voiceLauncher = document.getElementById(VOICE_LAUNCHER_ID);
    if (!voiceLauncher) {
      voiceLauncher = createVoiceLauncher();
      document.body.appendChild(voiceLauncher);
    }
    state.voiceLauncher = voiceLauncher;
    let redPacketLauncher = document.getElementById(RED_PACKET_LAUNCHER_ID);
    if (!redPacketLauncher) {
      redPacketLauncher = createRedPacketLauncher();
      document.body.appendChild(redPacketLauncher);
    }
    state.redPacketLauncher = redPacketLauncher;
    let scratchCardLauncher = document.getElementById(SCRATCH_CARD_LAUNCHER_ID);
    if (!scratchCardLauncher) {
      scratchCardLauncher = createScratchCardLauncher();
      document.body.appendChild(scratchCardLauncher);
    }
    state.scratchCardLauncher = scratchCardLauncher;
    let cacheLauncher = document.getElementById(CACHE_LAUNCHER_ID);
    if (!cacheLauncher) {
      cacheLauncher = createCacheLauncher();
      document.body.appendChild(cacheLauncher);
    }
    state.cacheLauncher = cacheLauncher;
    let giftLauncher = document.getElementById(GIFT_LAUNCHER_ID);
    if (!giftLauncher) {
      giftLauncher = createGiftLauncher("send");
      document.body.appendChild(giftLauncher);
    }
    state.giftLauncher = giftLauncher;
    let receivedGiftLauncher = document.getElementById(RECEIVED_GIFT_LAUNCHER_ID);
    if (!receivedGiftLauncher) {
      receivedGiftLauncher = createGiftLauncher("received");
      document.body.appendChild(receivedGiftLauncher);
    }
    state.receivedGiftLauncher = receivedGiftLauncher;
    let shareLauncher = document.getElementById(SHARE_LAUNCHER_ID);
    if (!shareLauncher) {
      shareLauncher = createShareLauncher();
      document.body.appendChild(shareLauncher);
    }
    state.shareLauncher = shareLauncher;
    let uiSwitchLauncher = document.getElementById(UI_SWITCH_LAUNCHER_ID);
    if (!uiSwitchLauncher) {
      uiSwitchLauncher = createUiSwitchLauncher();
      document.body.appendChild(uiSwitchLauncher);
    }
    state.uiSwitchLauncher = uiSwitchLauncher;
    const left = inputRect.left + 4;
    const top = inputRect.top - 34 - 6;
    state.floatingBase = { left, top };
    positionFloatingLaunchers();
    for (const button of [toggleLauncher, emojiLauncher, bubbleLauncher, launcher, fileLauncher, voiceLauncher, redPacketLauncher, scratchCardLauncher, cacheLauncher, giftLauncher, receivedGiftLauncher, shareLauncher, uiSwitchLauncher]) {
      installFloatingDrag(button);
    }
    applyLauncherVisibility();
    updateGiftBadge();
  }
  function applyLauncherVisibility() {
    const show = !state.buttonsCollapsed;
    if (!show) closeShareMenu();
    for (const button of [state.emojiLauncher, state.bubbleLauncher, state.launcher, state.fileLauncher, state.voiceLauncher, state.redPacketLauncher, state.scratchCardLauncher, state.cacheLauncher, state.giftLauncher, state.receivedGiftLauncher, state.shareLauncher, state.uiSwitchLauncher]) {
      if (!button) continue;
      button.style.display = show ? "flex" : "none";
      button.style.visibility = show ? "visible" : "hidden";
    }
    if (state.toggleLauncher) {
      state.toggleLauncher.style.display = "flex";
      state.toggleLauncher.style.visibility = "visible";
      state.toggleLauncher.classList.toggle("collapsed", state.buttonsCollapsed);
      state.toggleLauncher.setAttribute("aria-expanded", show ? "true" : "false");
      state.toggleLauncher.title = show ? "\u6536\u8D77\u6309\u94AE\u548C\u9762\u677F" : "\u5C55\u5F00\u6309\u94AE\u548C\u9762\u677F";
    }
  }
  function toggleLauncherBar() {
    state.buttonsCollapsed = !state.buttonsCollapsed;
    if (state.buttonsCollapsed) {
      closePanel();
      closeFilePanel();
      closeVoicePanel();
      closeRedPacketPanel();
      closeScratchCardPanel();
      closeCacheModal();
      closeGiftUi();
      closeEmojiPanel();
      closeBubbleUi();
      closeMenus();
    }
    applyLauncherVisibility();
  }
  function removeLauncher() {
    state.v2Toolbar?.remove();
    state.v2Toolbar = null;
    state.v2Buttons.clear();
    state.toggleLauncher?.remove();
    state.emojiLauncher?.remove();
    state.bubbleLauncher?.remove();
    state.uiSwitchLauncher?.remove();
    state.giftLauncher?.remove();
    state.receivedGiftLauncher?.remove();
    state.shareLauncher?.remove();
    state.launcher?.remove();
    state.fileLauncher?.remove();
    state.voiceLauncher?.remove();
    state.redPacketLauncher?.remove();
    state.scratchCardLauncher?.remove();
    state.cacheLauncher?.remove();
    state.toggleLauncher = null;
    state.emojiLauncher = null;
    state.bubbleLauncher = null;
    state.uiSwitchLauncher = null;
    state.giftLauncher = null;
    state.receivedGiftLauncher = null;
    state.shareLauncher = null;
    state.launcher = null;
    state.fileLauncher = null;
    state.voiceLauncher = null;
    state.redPacketLauncher = null;
    state.scratchCardLauncher = null;
    state.cacheLauncher = null;
  }
  function removeLegacyLaunchers() {
    for (const id of [EMOJI_LAUNCHER_ID, BUBBLE_LAUNCHER_ID, LAUNCHER_ID, FILE_LAUNCHER_ID, VOICE_LAUNCHER_ID, RED_PACKET_LAUNCHER_ID, SCRATCH_CARD_LAUNCHER_ID, GIFT_LAUNCHER_ID, RECEIVED_GIFT_LAUNCHER_ID, SHARE_LAUNCHER_ID, UI_SWITCH_LAUNCHER_ID, CACHE_LAUNCHER_ID, TOGGLE_LAUNCHER_ID]) {
      const element = document.getElementById(id);
      if (element) element.remove();
    }
    state.toggleLauncher = null;
    state.emojiLauncher = null;
    state.bubbleLauncher = null;
    state.uiSwitchLauncher = null;
    state.giftLauncher = null;
    state.receivedGiftLauncher = null;
    state.shareLauncher = null;
    state.launcher = null;
    state.fileLauncher = null;
    state.voiceLauncher = null;
    state.redPacketLauncher = null;
    state.scratchCardLauncher = null;
    state.cacheLauncher = null;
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
  function positionFloatingLaunchers() {
    const base = state.floatingBase;
    if (!base) return;
    const ox = state.floatingOffset.x;
    const oy = state.floatingOffset.y;
    const items = [
      [state.toggleLauncher, -38],
      [state.emojiLauncher, 0],
      [state.bubbleLauncher, 38],
      [state.launcher, 76],
      [state.fileLauncher, 114],
      [state.voiceLauncher, 152],
      [state.redPacketLauncher, 190],
      [state.scratchCardLauncher, 228],
      [state.giftLauncher, 266],
      [state.receivedGiftLauncher, 304],
      [state.shareLauncher, 342],
      [state.cacheLauncher, 380],
      [state.uiSwitchLauncher, 418]
    ];
    for (const [button, offset] of items) {
      if (!button) continue;
      button.style.left = `${Math.max(0, base.left + offset + ox)}px`;
      button.style.top = `${Math.max(0, base.top + oy)}px`;
    }
  }
  function installFloatingDrag(button) {
    if (!button || button.dataset.fairyPostDrag === "1") return;
    button.dataset.fairyPostDrag = "1";
    button.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      state.floatingDrag = {
        startX: event.clientX,
        startY: event.clientY,
        originX: state.floatingOffset.x,
        originY: state.floatingOffset.y,
        moved: false,
        pointerId: event.pointerId
      };
      try {
        button.setPointerCapture(event.pointerId);
      } catch {
      }
    });
    button.addEventListener("pointermove", (event) => {
      const drag = state.floatingDrag;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      if (!drag.moved) {
        drag.moved = true;
        closePanel();
        closeFilePanel();
        closeVoicePanel();
        closeRedPacketPanel();
        closeScratchCardPanel();
        closeCacheModal();
        closeEmojiPanel();
        closeBubbleUi();
      }
      event.preventDefault();
      event.stopPropagation();
      const base = state.floatingBase;
      if (!base) return;
      const minX = 4 - (base.left - 38);
      const maxX = window.innerWidth - 4 - (base.left + 452);
      const minY = 4 - base.top;
      const maxY = window.innerHeight - 4 - (base.top + 34);
      state.floatingOffset.x = Math.max(minX, Math.min(maxX, drag.originX + dx));
      state.floatingOffset.y = Math.max(minY, Math.min(maxY, drag.originY + dy));
      positionFloatingLaunchers();
    });
    const finishDrag = (event) => {
      const drag = state.floatingDrag;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (drag.moved) {
        state.suppressFloatingClick = true;
        setTimeout(() => {
          state.suppressFloatingClick = false;
        }, 300);
      }
      state.floatingDrag = null;
      try {
        button.releasePointerCapture(event.pointerId);
      } catch {
      }
    };
    button.addEventListener("pointerup", finishDrag);
    button.addEventListener("pointercancel", finishDrag);
    button.addEventListener("click", (event) => {
      if (!state.suppressFloatingClick) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      state.suppressFloatingClick = false;
    }, true);
  }
  function switchUiMode(mode) {
    const target = mode === "floating" ? "floating" : "embedded";
    if (state.uiMode === target) return;
    closePanel();
    closeFilePanel();
    closeVoicePanel();
    closeRedPacketPanel();
    closeScratchCardPanel();
    closeCacheModal();
    closeMenus();
    closeGiftUi();
    closeEmojiPanel();
    closeBubbleUi();
    closeShareMenu();
    removeLauncher();
    state.uiMode = target;
    state.floatingDrag = null;
    state.suppressFloatingClick = false;
    if (target === "floating") state.buttonsCollapsed = false;
    state.lastTick = 0;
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
<button type="button" data-v2-panel="emoji" title="\u8868\u60C5\u5305" aria-label="\u8868\u60C5\u5305">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<circle cx="8.7" cy="10.2" r="1.1" fill="currentColor"/>
		<circle cx="15.3" cy="10.2" r="1.1" fill="currentColor"/>
		<path d="M8 14.2c1.2 1.5 2.5 2.2 4 2.2s2.8-.7 4-2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
	</svg>
</button>
<button type="button" data-v2-panel="bubble" title="FairyPost\u6C14\u6CE1" aria-label="FairyPost\u6C14\u6CE1">
	${bubbleIcon()}
</button>
<button type="button" data-v2-panel="doodle" title="FairyPost \u6D82\u9E26\u677F" aria-label="FairyPost \u6D82\u9E26\u677F">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.1 0 2-.9 2-2 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h1.6a5.4 5.4 0 0 0 5.4-5.4C22 5.5 17.5 2.8 12 2.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
		<circle cx="7.4" cy="10.2" r="1.4" fill="#ff5d5d" stroke="none"/>
		<circle cx="10.2" cy="6.8" r="1.4" fill="#ffd166" stroke="none"/>
		<circle cx="14.4" cy="7.2" r="1.4" fill="#4cd964" stroke="none"/>
		<circle cx="17.2" cy="10.8" r="1.4" fill="#5b9dff" stroke="none"/>
	</svg>
</button>
<button type="button" data-v2-panel="file" title="FairyPost \u6587\u4EF6\u4F20\u8F93" aria-label="FairyPost \u6587\u4EF6\u4F20\u8F93">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M3.2 6.4h6.2l1.7 2h9.7v9.2a1.8 1.8 0 0 1-1.8 1.8H3.2a1.8 1.8 0 0 1-1.8-1.8V8.2a1.8 1.8 0 0 1 1.8-1.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
		<path d="M1.8 9.4h18.2" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.75"/>
		<path d="M13.5 12.1v4.2M11.4 14.2h4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
	</svg>
</button>
<button type="button" data-v2-panel="voice" title="FairyPost \u8BED\u97F3" aria-label="FairyPost \u8BED\u97F3">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<rect x="9" y="3" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v3M8.5 20h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
		<path d="M12 5.5v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	</svg>
</button>
<button type="button" data-v2-panel="redpacket" title="FairyPost \u7EA2\u5305" aria-label="FairyPost \u7EA2\u5305">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<path d="m4.5 6.2 7.5 5.8 7.5-5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
		<path d="M8 13.2h8M9.5 16h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
	</svg>
</button>
<button type="button" data-v2-panel="scratchcard" title="FairyPost\u522E\u522E\u5361" aria-label="FairyPost\u522E\u522E\u5361">
	${scratchCardIcon()}
</button>
<button type="button" data-v2-gift="send" title="\u8D60\u9001\u793C\u7269" aria-label="\u8D60\u9001\u793C\u7269">
	${giftIcon("send")}
</button>
<button type="button" data-v2-gift="received" title="\u63A5\u6536\u793C\u7269" aria-label="\u63A5\u6536\u793C\u7269">
	${giftIcon("received")}
	<span class="fairy-post-gift-badge" id="fairy-post-received-gift-badge" hidden>0</span>
</button>
<button type="button" data-v2-share title="\u5206\u4EABFairyPost" aria-label="\u5206\u4EABFairyPost" aria-haspopup="menu" aria-expanded="false">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.8-2.8a4.2 4.2 0 0 0-5.9-5.9l-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
		<path d="M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.8 2.8a4.2 4.2 0 0 0 5.9 5.9l1.5-1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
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
      const giftButton = target?.closest("[data-v2-gift]");
      if (giftButton) {
        event.preventDefault();
        event.stopPropagation();
        closePanel();
        closeFilePanel();
        closeVoicePanel();
        closeRedPacketPanel();
        closeScratchCardPanel();
        closeCacheModal();
        closeGiftPicker(false);
        closeGiftConfirm();
        if (giftButton.dataset.v2Gift === "received") toggleReceivedGiftPanel();
        else toggleGiftPanel();
        updateV2ToolbarState();
        return;
      }
      const shareButton = target?.closest("[data-v2-share]");
      if (shareButton) {
        event.preventDefault();
        event.stopPropagation();
        toggleShareMenu(shareButton);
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
      closeGiftUi();
      const panel = button.dataset.v2Panel;
      if (panel !== "cache" && state.cacheModal && !state.cacheModal.hidden) {
        closeCacheModal();
      }
      if (panel === "doodle") {
        if (state.panel && !state.panel.hidden) closePanel();
        else openPanel();
      } else if (panel === "emoji") {
        toggleEmojiPanel();
      } else if (panel === "bubble") {
        toggleBubblePanel();
      } else if (panel === "file") {
        toggleFilePanel();
      } else if (panel === "voice") {
        toggleVoicePanel();
      } else if (panel === "redpacket") {
        toggleRedPacketPanel();
      } else if (panel === "scratchcard") {
        toggleScratchCardPanel();
      } else if (panel === "cache") {
        closePanel();
        closeFilePanel();
        closeVoicePanel();
        closeRedPacketPanel();
        closeScratchCardPanel();
        if (state.cacheModal && !state.cacheModal.hidden) closeCacheModal();
        else openCacheModal();
      }
      updateV2ToolbarState();
    });
    state.v2Buttons.clear();
    for (const button of toolbar.querySelectorAll("[data-v2-panel]")) {
      state.v2Buttons.set(button.dataset.v2Panel, button);
    }
    return toolbar;
  }
  function updateV2ToolbarState() {
    if (!state.v2Toolbar) return;
    const states = {
      doodle: Boolean(state.panel && !state.panel.hidden),
      emoji: Boolean(state.emojiPanel && !state.emojiPanel.hidden),
      bubble: isBubblePanelOpen(),
      file: Boolean(state.filePanel && !state.filePanel.hidden),
      voice: Boolean(state.voicePanel && !state.voicePanel.hidden),
      redpacket: Boolean(state.redPacketPanel && !state.redPacketPanel.hidden),
      scratchcard: Boolean(state.scratchCardPanel && !state.scratchCardPanel.hidden),
      cache: Boolean(state.cacheModal && !state.cacheModal.hidden)
    };
    for (const [name, button] of state.v2Buttons) {
      const active = Boolean(states[name]);
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    }
    for (const button of state.v2Toolbar.querySelectorAll("[data-v2-gift]")) {
      const active = button.dataset.v2Gift === "received" ? Boolean(state.receivedGiftPanel && !state.receivedGiftPanel.hidden) : Boolean(state.giftPanel && !state.giftPanel.hidden);
      button.classList.toggle("is-active", active);
    }
  }
  function hideV2Ui() {
    if (state.v2Toolbar) state.v2Toolbar.hidden = true;
    closePanel();
    closeFilePanel();
    closeVoicePanel();
    closeRedPacketPanel();
    closeScratchCardPanel();
    closeCacheModal();
    closeGiftUi();
    closeEmojiPanel();
    closeBubbleUi();
  }
  function ensureV2Toolbar() {
    if (!state.active) return;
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
    let toolbar = state.v2Toolbar || document.getElementById(V2_TOOLBAR_ID);
    let changed = false;
    if (!toolbar) {
      toolbar = createV2Toolbar();
      state.v2Toolbar = toolbar;
      changed = true;
    } else if (state.v2Toolbar !== toolbar) {
      state.v2Toolbar = toolbar;
      if (!state.v2Buttons.size) {
        for (const button of toolbar.querySelectorAll("[data-v2-panel]")) {
          state.v2Buttons.set(button.dataset.v2Panel, button);
        }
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
    updateGiftBadge();
    positionGiftPanels();
    positionEmojiPanel();
    positionBubblePanelUi();
  }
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
  async function fetchEmojiNamesFromGitHub() {
    const data = await fetchJsonWithTimeout(
      `https://api.github.com/repos/${EMOJI_REPO}/contents/${EMOJI_DIRECTORY}?ref=${EMOJI_BRANCH}`
    );
    if (!Array.isArray(data)) throw new Error("GitHub \u8FD4\u56DE\u683C\u5F0F\u4E0D\u6B63\u786E");
    return data.filter((entry) => entry?.type === "file" && EMOJI_IMAGE_RE.test(entry.name || "")).map((entry) => entry.name);
  }
  async function fetchEmojiNamesFromJsDelivr() {
    const data = await fetchJsonWithTimeout(
      `https://data.jsdelivr.com/v1/package/gh/${EMOJI_REPO}@${EMOJI_BRANCH}/flat`
    );
    const prefix = `/${EMOJI_DIRECTORY}/`;
    if (!Array.isArray(data?.files)) throw new Error("jsDelivr \u8FD4\u56DE\u683C\u5F0F\u4E0D\u6B63\u786E");
    return data.files.map((entry) => entry?.name).filter((name) => typeof name === "string" && name.startsWith(prefix) && !name.slice(prefix.length).includes("/") && EMOJI_IMAGE_RE.test(name)).map((name) => name.slice(prefix.length));
  }
  async function loadEmojiItems() {
    if (state.emojiLoaded) return state.emojiItems;
    if (state.emojiLoadPromise) return state.emojiLoadPromise;
    state.emojiLoading = true;
    setEmojiStatus("\u52A0\u8F7D\u4E2D...");
    state.emojiLoadPromise = (async () => {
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
      state.emojiRevision = revision;
      state.emojiItems = names.map((name) => emojiEntry(name, revision));
      state.emojiLoaded = true;
      return state.emojiItems;
    })().finally(() => {
      state.emojiLoading = false;
      state.emojiLoadPromise = null;
      if (state.emojiPanel && !state.emojiPanel.hidden) renderEmojiGrid();
    });
    return state.emojiLoadPromise;
  }
  function setEmojiStatus(text) {
    if (!state.emojiPanel) return;
    const status = state.emojiPanel.querySelector(`#${EMOJI_STATUS_ID}`);
    if (!status) return;
    status.textContent = text || "";
    status.hidden = !text;
  }
  function setEmojiLocalStatus(text) {
    if (!state.emojiPanel) return;
    const status = state.emojiPanel.querySelector(`#${EMOJI_LOCAL_STATUS_ID}`);
    if (!status) return;
    status.textContent = text || "";
    status.hidden = !text;
  }
  function setEmojiTooLargeStatus() {
    if (state.emojiPanel && !state.emojiPanel.hidden) {
      setEmojiLocalStatus(EMOJI_TOO_LARGE_NOTICE);
    }
  }
  function renderEmojiGrid() {
    const panel = state.emojiPanel;
    if (!panel) return;
    const grid = panel.querySelector(`#${EMOJI_GRID_ID}`);
    if (!grid) return;
    if (state.emojiLoading) {
      grid.replaceChildren();
      setEmojiStatus("\u52A0\u8F7D\u4E2D...");
      return;
    }
    if (!state.emojiItems.length) {
      grid.replaceChildren();
      setEmojiStatus("\u6682\u65E0\u8868\u60C5\u5305");
      return;
    }
    setEmojiStatus("");
    grid.replaceChildren();
    state.emojiItems.forEach((entry, index) => {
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
    if (state.emojiPanel) return state.emojiPanel;
    injectStyle();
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
    state.emojiPanel = panel;
    return panel;
  }
  function getEmojiAnchor() {
    if (state.uiMode === "embedded") {
      return document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-panel="emoji"]`);
    }
    return state.emojiLauncher;
  }
  function positionEmojiPanel() {
    const panel = state.emojiPanel;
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
    closePanel();
    closeFilePanel();
    closeVoicePanel();
    closeRedPacketPanel();
    closeScratchCardPanel();
    closeGiftUi();
    closeBubbleUi();
    const panel = ensureEmojiPanel();
    panel.hidden = false;
    setEmojiLocalStatus("");
    if (!state.emojiLoaded) void loadEmojiItems();
    renderEmojiGrid();
    positionEmojiPanel();
    requestAnimationFrame(() => {
      if (!panel.hidden) {
        positionEmojiPanel();
      }
    });
    updateV2ToolbarState();
  }
  function closeEmojiPanel() {
    if (state.emojiPanel) state.emojiPanel.hidden = true;
    state.emojiLauncher?.setAttribute("aria-expanded", "false");
    updateV2ToolbarState();
  }
  function toggleEmojiPanel() {
    if (state.emojiPanel && !state.emojiPanel.hidden) closeEmojiPanel();
    else openEmojiPanel();
  }
  function cleanupEmojiPanel() {
    closeEmojiPanel();
    state.emojiPanel?.remove();
    state.emojiPanel = null;
    state.emojiItems = [];
    state.emojiRevision = "";
    state.emojiLoaded = false;
    state.emojiLoading = false;
    state.emojiLoadPromise = null;
    state.emojiSending = false;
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
    if (state.sending || state.emojiSending) return;
    const entry = state.emojiItems[index];
    if (!entry) return;
    if (!window.ChatRoomData || typeof ServerSend !== "function") {
      localToast("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
      return;
    }
    state.sending = true;
    state.emojiSending = true;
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
        if (state.emojiPanel && !state.emojiPanel.hidden) setEmojiStatus("");
      }, 1200);
    } catch (error) {
      console.error("[FairyPost] emoji send failed", error);
      localToast("\u8868\u60C5\u5305\u53D1\u9001\u5931\u8D25");
      setEmojiStatus("\u53D1\u9001\u5931\u8D25");
    } finally {
      loaded?.cleanup?.();
      state.sending = false;
      state.emojiSending = false;
      updateFilePanelState();
    }
  }
  async function sendLocalEmojiFile(file) {
    if (!file) return;
    setEmojiLocalStatus("");
    if (state.sending || state.emojiSending) return;
    if (!window.ChatRoomData || typeof ServerSend !== "function") {
      localToast("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
      return;
    }
    const mime = resolveEmojiMime(file, file.name);
    if (!mime) {
      setEmojiLocalStatus("\u4E0D\u652F\u6301\u7684\u56FE\u7247\u683C\u5F0F");
      return;
    }
    state.sending = true;
    state.emojiSending = true;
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
      localToast("\u8868\u60C5\u5305\u53D1\u9001\u5931\u8D25");
      setEmojiStatus("\u53D1\u9001\u5931\u8D25");
    } finally {
      loaded?.cleanup?.();
      state.sending = false;
      state.emojiSending = false;
      updateFilePanelState();
    }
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
      toggleEmojiPanel();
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
      toggleShareMenu(button);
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
      togglePanel();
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
      toggleFilePanel();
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
      toggleVoicePanel();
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
      toggleRedPacketPanel();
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
      toggleScratchCardPanel();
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
      openCacheModal();
    });
    return button;
  }
  function togglePanel() {
    if (state.panel && !state.panel.hidden) {
      closePanel();
    } else {
      openPanel();
    }
  }
  function openPanel() {
    closeFilePanel();
    closeVoicePanel();
    closeRedPacketPanel();
    closeScratchCardPanel();
    closeGiftUi();
    closeEmojiPanel();
    closeBubbleUi();
    if (!state.panel) createPanel();
    if (!state.panel) return;
    closeMenus();
    clearStatus();
    state.panel.hidden = false;
    state.panel.style.visibility = "hidden";
    state.launcher?.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => {
      positionPanel();
      updateSizeMeter();
      state.panel.style.visibility = "";
    });
  }
  function closePanel() {
    if (!state.panel) return;
    state.resizing = null;
    state.panel.classList.remove("fairy-post-resizing");
    if (state.textPlacement) cancelTextPlacement();
    if (state.placement) cancelImagePlacement();
    if (state.imageLoading) {
      state.imageLoadId += 1;
      state.imageLoading = false;
      if (state.canvas) state.canvas.style.pointerEvents = "";
    }
    closeMenus();
    if (state.snapshot && state.ctx) {
      state.ctx.putImageData(state.snapshot, 0, 0);
      setDirty(state.dirtyAtStart);
    }
    state.drawing = false;
    state.snapshot = null;
    state.panel.hidden = true;
    state.launcher?.setAttribute("aria-expanded", "false");
  }
  function positionPanel() {
    const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("doodle") : state.launcher;
    if (!state.panel || state.panel.hidden || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = state.panel.offsetWidth || 600;
    const height = state.panel.offsetHeight || 412;
    let left = rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let bottom = window.innerHeight - rect.top + 8;
    const maxBottom = window.innerHeight - height - 8;
    if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
    bottom = Math.max(8, bottom);
    state.panel.dataset.placement = "above";
    state.panel.style.left = `${Math.round(left)}px`;
    state.panel.style.top = "auto";
    state.panel.style.bottom = `${Math.round(bottom)}px`;
  }
  function createFilePanel() {
    if (state.filePanel) return;
    injectStyle();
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
    state.filePanel = panel;
    state.fileInput = panel.querySelector(`#${FILE_INPUT_ID}`);
    state.fileInput?.addEventListener("change", () => {
      const file = state.fileInput?.files?.[0];
      if (state.fileInput) state.fileInput.value = "";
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
    if (!state.filePanel) return;
    const name = state.filePanel.querySelector(`#${FILE_NAME_ID}`);
    const meta = state.filePanel.querySelector(`#${FILE_META_ID}`);
    const send = state.filePanel.querySelector(`#${FILE_SEND_ID}`);
    const clear = state.filePanel.querySelector(`#${FILE_CLEAR_ID}`);
    const select = state.filePanel.querySelector(`#${FILE_SELECT_ID}`);
    const sizeMeter = state.filePanel.querySelector(`#${FILE_SIZE_METER_ID}`);
    const sizeFill = state.filePanel.querySelector(`#${FILE_SIZE_FILL_ID}`);
    const sizeText = state.filePanel.querySelector(`#${FILE_SIZE_TEXT_ID}`);
    const selection = state.fileSelection;
    const busy = state.sending || state.fileLoading;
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
      sizeText.textContent = `${formatKb2(fileSize)}/${formatKb2(MAX_FILE_BYTES)}`;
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
    if (!state.filePanel) return;
    const status = state.filePanel.querySelector(`#${FILE_STATUS_ID}`);
    if (!status) return;
    status.textContent = String(text || "");
    status.hidden = !text;
    if (state.filePanel && !state.filePanel.hidden) positionFilePanel();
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
    state.fileSelection = {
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
    state.fileSelection = null;
    if (state.fileInput) state.fileInput.value = "";
    setFileStatus("");
    updateFilePanelState();
  }
  function openFilePicker() {
    if (state.sending || state.fileLoading || !state.fileInput) return;
    state.fileInput.value = "";
    state.fileInput.click();
  }
  function positionFilePanel() {
    const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("file") : state.fileLauncher;
    if (!state.filePanel || state.filePanel.hidden || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = state.filePanel.offsetWidth || 460;
    const height = state.filePanel.offsetHeight || 180;
    let left = rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let bottom = window.innerHeight - rect.top + 8;
    const maxBottom = window.innerHeight - height - 8;
    if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
    bottom = Math.max(8, bottom);
    state.filePanel.style.left = `${Math.round(left)}px`;
    state.filePanel.style.top = "auto";
    state.filePanel.style.bottom = `${Math.round(bottom)}px`;
  }
  function openFilePanel() {
    closePanel();
    closeVoicePanel();
    closeRedPacketPanel();
    closeScratchCardPanel();
    closeGiftUi();
    closeEmojiPanel();
    closeBubbleUi();
    if (!state.filePanel) createFilePanel();
    if (!state.filePanel) return;
    closeMenus();
    state.filePanel.hidden = false;
    state.filePanel.style.visibility = "hidden";
    state.fileLauncher?.setAttribute("aria-expanded", "true");
    updateFilePanelState();
    requestAnimationFrame(() => {
      if (!state.filePanel || state.filePanel.hidden) return;
      positionFilePanel();
      state.filePanel.style.visibility = "";
    });
  }
  function closeFilePanel() {
    if (!state.filePanel) return;
    state.filePanel.hidden = true;
    state.filePanel.style.visibility = "";
    state.fileLauncher?.setAttribute("aria-expanded", "false");
  }
  function toggleFilePanel() {
    if (state.filePanel && !state.filePanel.hidden) {
      closeFilePanel();
    } else {
      openFilePanel();
    }
  }
  function createVoicePanel() {
    if (state.voicePanel) return;
    injectStyle();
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
    state.voicePanel = panel;
    panel.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const button = target?.closest("[data-voice-action]");
      if (!button) return;
      const action = button.dataset.voiceAction;
      if (action === "close") {
        closeVoicePanel();
      } else if (action === "record") {
        if (state.voiceRecording) stopVoiceRecording(false);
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
    if (!state.voicePanel) return;
    const status = state.voicePanel.querySelector(`#${VOICE_STATUS_ID}`);
    if (!status) return;
    status.textContent = String(text || "");
    status.hidden = !text;
    if (state.voicePanel && !state.voicePanel.hidden) positionVoicePanel();
  }
  function updateVoicePanelState() {
    if (!state.voicePanel) return;
    const time = state.voicePanel.querySelector(`#${VOICE_TIME_ID}`);
    const audio = state.voicePanel.querySelector(`#${VOICE_AUDIO_ID}`);
    const record = state.voicePanel.querySelector(`#${VOICE_RECORD_ID}`);
    const clear = state.voicePanel.querySelector(`#${VOICE_CLEAR_ID}`);
    const send = state.voicePanel.querySelector(`#${VOICE_SEND_ID}`);
    const recording = state.voiceRecording;
    const clip = state.voiceClip;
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
      record.disabled = state.sending;
    }
    if (clear) clear.disabled = state.sending || !recording && !clip;
    if (send) send.disabled = state.sending || Boolean(recording) || !clip;
  }
  function positionVoicePanel() {
    const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("voice") : state.voiceLauncher;
    if (!state.voicePanel || state.voicePanel.hidden || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = state.voicePanel.offsetWidth || 420;
    const height = state.voicePanel.offsetHeight || 190;
    let left = rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let bottom = window.innerHeight - rect.top + 8;
    const maxBottom = window.innerHeight - height - 8;
    if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
    bottom = Math.max(8, bottom);
    state.voicePanel.style.left = `${Math.round(left)}px`;
    state.voicePanel.style.top = "auto";
    state.voicePanel.style.bottom = `${Math.round(bottom)}px`;
  }
  function openVoicePanel() {
    closePanel();
    closeFilePanel();
    closeRedPacketPanel();
    closeScratchCardPanel();
    closeGiftUi();
    closeEmojiPanel();
    closeBubbleUi();
    if (!state.voicePanel) createVoicePanel();
    if (!state.voicePanel) return;
    closeMenus();
    state.voicePanel.hidden = false;
    state.voicePanel.style.visibility = "hidden";
    state.voiceLauncher?.setAttribute("aria-expanded", "true");
    updateVoicePanelState();
    requestAnimationFrame(() => {
      if (!state.voicePanel || state.voicePanel.hidden) return;
      positionVoicePanel();
      state.voicePanel.style.visibility = "";
    });
  }
  function closeVoicePanel() {
    if (!state.voicePanel) return;
    if (state.voiceRecording) stopVoiceRecording(false);
    state.voicePanel.hidden = true;
    state.voicePanel.style.visibility = "";
    state.voiceLauncher?.setAttribute("aria-expanded", "false");
  }
  function toggleVoicePanel() {
    if (state.voicePanel && !state.voicePanel.hidden) {
      closeVoicePanel();
    } else {
      openVoicePanel();
    }
  }
  function clearVoiceClip() {
    if (state.voiceRecording) stopVoiceRecording(true);
    if (state.voiceClip?.url) URL.revokeObjectURL(state.voiceClip.url);
    state.voiceClip = null;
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
    if (state.voiceRecording || state.sending) return;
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
    state.voiceRecording = recording;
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
      state.voiceRecording = null;
      setVoiceStatus("\u65E0\u6CD5\u542F\u52A8\u5F55\u97F3");
      updateVoicePanelState();
      return;
    }
    state.voiceTimer = setInterval(() => updateVoicePanelState(), 100);
    setVoiceStatus("");
    updateVoicePanelState();
  }
  function stopVoiceRecording(cancel) {
    const recording = state.voiceRecording;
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
    if (!recording || state.voiceRecording !== recording) return;
    state.voiceRecording = null;
    if (state.voiceTimer) {
      clearInterval(state.voiceTimer);
      state.voiceTimer = null;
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
    if (state.voiceClip?.url) URL.revokeObjectURL(state.voiceClip.url);
    state.voiceClip = {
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
    const clip = state.voiceClip;
    if (!clip || state.voiceRecording || state.sending) return;
    if (!window.ChatRoomData || typeof ServerSend !== "function") {
      setVoiceStatus("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
      return;
    }
    if (clip.size > MAX_VOICE_BYTES) {
      setVoiceStatus("\u8BED\u97F3\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
      return;
    }
    state.sending = true;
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
      state.sending = false;
      updateVoicePanelState();
      updateFilePanelState();
    }
  }
  function cleanupVoicePanel() {
    if (state.voiceTimer) {
      clearInterval(state.voiceTimer);
      state.voiceTimer = null;
    }
    const recording = state.voiceRecording;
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
      state.voiceRecording = null;
    }
    if (state.voiceClip?.url) URL.revokeObjectURL(state.voiceClip.url);
    state.voiceClip = null;
    state.voicePanel?.remove();
    state.voicePanel = null;
  }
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
  function createRedPacketPanel() {
    if (state.redPacketPanel) return;
    injectStyle();
    const panel = document.createElement("div");
    panel.id = RED_PACKET_PANEL_ID;
    panel.hidden = true;
    panel.innerHTML = `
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
    document.body.appendChild(panel);
    state.redPacketPanel = panel;
    panel.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const button = target?.closest("[data-redpacket-action]");
      if (!button) return;
      const action = button.dataset.redpacketAction;
      if (action === "close") closeRedPacketPanel();
      else if (action === "send") void sendRedPacket();
    });
    panel.addEventListener("input", () => updateRedPacketPanel());
    updateRedPacketPanel();
  }
  function setRedPacketStatus(text) {
    if (!state.redPacketPanel) return;
    const status = state.redPacketPanel.querySelector(`#${RED_PACKET_STATUS_ID}`);
    if (!status) return;
    status.textContent = String(text || "");
    status.hidden = !text;
    if (!state.redPacketPanel.hidden) positionRedPacketPanel();
  }
  function redPacketFormValue() {
    const panel = state.redPacketPanel;
    if (!panel) return { total: 0, count: 0, valid: false };
    const total = Math.floor(Number(panel.querySelector(`#${RED_PACKET_TOTAL_ID}`)?.value));
    const count = Math.floor(Number(panel.querySelector(`#${RED_PACKET_COUNT_ID}`)?.value));
    const money = currentMoney();
    const valid = Number.isFinite(total) && Number.isFinite(count) && total >= count && total > 0 && count >= 1 && count <= MAX_RED_PACKET_COUNT && total <= money;
    return { total, count, valid };
  }
  function updateRedPacketPanel() {
    if (!state.redPacketPanel) return;
    const panel = state.redPacketPanel;
    const available = panel.querySelector(".fairy-post-redpacket-available");
    const send = panel.querySelector(`#${RED_PACKET_SEND_ID}`);
    if (available) available.textContent = `\u53EF\u7528\u91D1\u989D\uFF1A$${currentMoney()}`;
    if (send) send.disabled = state.sending || !redPacketFormValue().valid;
  }
  function positionRedPacketPanel() {
    const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("redpacket") : state.redPacketLauncher;
    if (!state.redPacketPanel || state.redPacketPanel.hidden || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = state.redPacketPanel.offsetWidth || 360;
    const height = state.redPacketPanel.offsetHeight || 190;
    let left = rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let bottom = window.innerHeight - rect.top + 8;
    const maxBottom = window.innerHeight - height - 8;
    if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
    bottom = Math.max(8, bottom);
    state.redPacketPanel.style.left = `${Math.round(left)}px`;
    state.redPacketPanel.style.top = "auto";
    state.redPacketPanel.style.bottom = `${Math.round(bottom)}px`;
  }
  function openRedPacketPanel() {
    closePanel();
    closeFilePanel();
    closeVoicePanel();
    closeScratchCardPanel();
    closeGiftUi();
    closeEmojiPanel();
    closeBubbleUi();
    if (!state.redPacketPanel) createRedPacketPanel();
    if (!state.redPacketPanel) return;
    closeMenus();
    setRedPacketStatus("");
    updateRedPacketPanel();
    state.redPacketPanel.hidden = false;
    state.redPacketPanel.style.visibility = "hidden";
    state.redPacketLauncher?.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => {
      if (!state.redPacketPanel || state.redPacketPanel.hidden) return;
      positionRedPacketPanel();
      state.redPacketPanel.style.visibility = "";
    });
  }
  function closeRedPacketPanel() {
    if (!state.redPacketPanel) return;
    state.redPacketPanel.hidden = true;
    state.redPacketPanel.style.visibility = "";
    state.redPacketLauncher?.setAttribute("aria-expanded", "false");
  }
  function toggleRedPacketPanel() {
    if (state.redPacketPanel && !state.redPacketPanel.hidden) {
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
    if (state.sending) return;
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
    state.sending = true;
    updateRedPacketPanel();
    setRedPacketStatus("\u6B63\u5728\u53D1\u653E...");
    let deducted = false;
    try {
      changeMoney(-total);
      deducted = true;
      state.outgoingRedPackets.set(id, record);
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
      state.incomingRedPackets.set(id, ownPacket);
      createRedPacketCard(ownPacket);
      if (state.redPacketPanel) {
        const totalInput = state.redPacketPanel.querySelector(`#${RED_PACKET_TOTAL_ID}`);
        const countInput = state.redPacketPanel.querySelector(`#${RED_PACKET_COUNT_ID}`);
        if (totalInput) totalInput.value = "";
        if (countInput) countInput.value = "1";
      }
      closeRedPacketPanel();
    } catch (error) {
      console.error("[FairyPost] red packet send failed", error);
      if (deducted) changeMoney(total);
      state.outgoingRedPackets.delete(id);
      setRedPacketStatus("\u7EA2\u5305\u53D1\u653E\u5931\u8D25");
    } finally {
      state.sending = false;
      updateRedPacketPanel();
      updateFilePanelState();
    }
  }
  function cleanupRedPacketPanel() {
    state.redPacketPanel?.remove();
    state.redPacketPanel = null;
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
    card.style.padding = "4px 0";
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
    try {
      appendChatCard(card);
    } catch (error) {
      console.warn("[FairyPost] append red packet card failed", error);
      document.getElementById("TextAreaChatLog")?.appendChild(card);
    }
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
      const outgoing = state.outgoingRedPackets.get(entry.id);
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
    if (state.incomingRedPackets.has(entry.ID)) return;
    const packet = {
      id: entry.ID,
      total,
      count,
      sender,
      senderMemberNumber: member,
      senderName: getNickname(sender),
      settled: /* @__PURE__ */ new Map()
    };
    state.incomingRedPackets.set(packet.id, packet);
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
    const packet = state.outgoingRedPackets.get(entry.ID);
    if (!packet) return;
    const share = assignRedPacketShare(packet, member);
    if (!share) {
      sendRedPacketReject(member, entry.ID, "finished");
      return;
    }
    sendRedPacketResult(member, entry.ID, share.index, packet.count, share.amount);
    setTimeout(() => {
      if (state.outgoingRedPackets.get(entry.ID) === packet) {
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
    const packet = state.incomingRedPackets.get(entry.ID);
    if (!packet || packet.senderMemberNumber !== member) return;
    const index = Number(entry.I);
    const count = Number(entry.N);
    const amount = Number(entry.A);
    if (!Number.isInteger(index) || !Number.isInteger(count) || !Number.isInteger(amount)) return;
    if (index < 1 || index > count || count !== packet.count || amount < 1) return;
    settleRedPacketClaim(packet, index, count, amount);
  }
  function handleRedPacketReject(data, sender) {
    if (!sender) return;
    const member = Number(sender.MemberNumber) || 0;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_REJECT_CONTENT) : null;
    if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
    if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;
    const packet = state.incomingRedPackets.get(entry.ID);
    if (!packet || packet.senderMemberNumber !== member || packet.claimed || packet.rejected) return;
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
    for (const entry of state.incomingRedPackets.values()) {
      clearRedPacketTimer(entry);
    }
    state.incomingRedPackets.clear();
    state.outgoingRedPackets.clear();
  }
  function createScratchCardRow() {
    const panel = state.scratchCardPanel;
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
    if (state.scratchCardPanel) return;
    injectStyle();
    const panel = document.createElement("div");
    panel.id = SCRATCH_CARD_PANEL_ID;
    panel.hidden = true;
    panel.innerHTML = `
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
    document.body.appendChild(panel);
    state.scratchCardPanel = panel;
    panel.addEventListener("click", (event) => {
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
    panel.addEventListener("input", () => updateScratchCardPanel());
    panel.addEventListener("change", () => updateScratchCardPanel());
    createScratchCardRow();
    updateScratchCardPanel();
  }
  function setScratchCardStatus(text) {
    if (!state.scratchCardPanel) return;
    const status = state.scratchCardPanel.querySelector(`#${SCRATCH_CARD_STATUS_ID}`);
    if (!status) return;
    status.textContent = String(text || "");
    status.hidden = !text;
    if (!state.scratchCardPanel.hidden) positionScratchCardPanel();
  }
  function scratchCardFormValue() {
    const panel = state.scratchCardPanel;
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
    if (!state.scratchCardPanel) return;
    const panel = state.scratchCardPanel;
    const rows = panel.querySelectorAll(".fairy-post-scratchcard-row");
    const add = panel.querySelector(".fairy-post-scratchcard-add");
    const send = panel.querySelector(`#${SCRATCH_CARD_SEND_ID}`);
    if (add) add.disabled = rows.length >= MAX_SCRATCH_CARD_ROWS;
    if (send) send.disabled = state.sending || !scratchCardFormValue().valid;
  }
  function positionScratchCardPanel() {
    const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("scratchcard") : state.scratchCardLauncher;
    if (!state.scratchCardPanel || state.scratchCardPanel.hidden || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = state.scratchCardPanel.offsetWidth || 460;
    const height = state.scratchCardPanel.offsetHeight || 300;
    let left = rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let bottom = window.innerHeight - rect.top + 8;
    const maxBottom = window.innerHeight - height - 8;
    if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
    bottom = Math.max(8, bottom);
    state.scratchCardPanel.style.left = `${Math.round(left)}px`;
    state.scratchCardPanel.style.top = "auto";
    state.scratchCardPanel.style.bottom = `${Math.round(bottom)}px`;
  }
  function openScratchCardPanel() {
    closePanel();
    closeFilePanel();
    closeVoicePanel();
    closeRedPacketPanel();
    closeGiftUi();
    closeEmojiPanel();
    closeBubbleUi();
    if (!state.scratchCardPanel) createScratchCardPanel();
    if (!state.scratchCardPanel) return;
    if (!state.scratchCardPanel.querySelector(".fairy-post-scratchcard-row")) {
      createScratchCardRow();
    }
    closeMenus();
    setScratchCardStatus("");
    updateScratchCardPanel();
    state.scratchCardPanel.hidden = false;
    state.scratchCardPanel.style.visibility = "hidden";
    state.scratchCardLauncher?.setAttribute("aria-expanded", "true");
    state.v2Buttons.get("scratchcard")?.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => {
      if (!state.scratchCardPanel || state.scratchCardPanel.hidden) return;
      positionScratchCardPanel();
      state.scratchCardPanel.style.visibility = "";
    });
  }
  function closeScratchCardPanel() {
    if (!state.scratchCardPanel) return;
    state.scratchCardPanel.hidden = true;
    state.scratchCardPanel.style.visibility = "";
    state.scratchCardLauncher?.setAttribute("aria-expanded", "false");
    state.v2Buttons.get("scratchcard")?.setAttribute("aria-expanded", "false");
  }
  function toggleScratchCardPanel() {
    if (state.scratchCardPanel && !state.scratchCardPanel.hidden) {
      closeScratchCardPanel();
    } else {
      openScratchCardPanel();
    }
  }
  function resetScratchCardForm() {
    const panel = state.scratchCardPanel;
    if (!panel) return;
    const rows = panel.querySelector(`#${SCRATCH_CARD_ROWS_ID}`);
    if (rows) rows.replaceChildren();
    const mode = panel.querySelector(`#${SCRATCH_CARD_MODE_ID}`);
    if (mode) mode.value = "blind";
    createScratchCardRow();
    updateScratchCardPanel();
  }
  async function sendScratchCard() {
    if (state.sending) return;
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
    state.sending = true;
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
      state.outgoingScratchCards.set(id, record);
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
      state.incomingScratchCards.set(id, ownPacket);
      createScratchCardCard(ownPacket);
      resetScratchCardForm();
      closeScratchCardPanel();
    } catch (error) {
      console.error("[FairyPost] scratch card send failed", error);
      state.outgoingScratchCards.delete(id);
      setScratchCardStatus("\u522E\u522E\u5361\u53D1\u9001\u5931\u8D25");
    } finally {
      state.sending = false;
      updateScratchCardPanel();
      updateFilePanelState();
      if (state.redPacketPanel && !state.redPacketPanel.hidden) updateRedPacketPanel();
    }
  }
  function cleanupScratchCardPanel() {
    state.scratchCardPanel?.remove();
    state.scratchCardPanel = null;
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
      const outgoing = state.outgoingScratchCards.get(packet.id);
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
    if (state.incomingScratchCards.has(entry.ID)) return;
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
    state.incomingScratchCards.set(packet.id, packet);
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
    const packet = state.outgoingScratchCards.get(entry.ID);
    if (!packet) return;
    const result = assignScratchCardDraw(packet, member);
    if (!result) {
      sendScratchCardReject(member, entry.ID, "finished");
      return;
    }
    sendScratchCardResult(member, entry.ID, result);
    setTimeout(() => {
      if (state.outgoingScratchCards.get(entry.ID) === packet) {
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
    const packet = state.incomingScratchCards.get(entry.ID);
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
    const packet = state.incomingScratchCards.get(entry.ID);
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
    for (const entry of state.incomingScratchCards.values()) {
      clearScratchCardTimer(entry);
    }
    state.incomingScratchCards.clear();
    state.outgoingScratchCards.clear();
  }
  function createCacheModal() {
    if (state.cacheModal) return;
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
    state.cacheModal = modal;
  }
  function openCacheModal() {
    createCacheModal();
    if (!state.cacheModal) return;
    closeMenus();
    state.cacheModal.hidden = false;
    state.cacheLauncher?.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => {
      const cancel = state.cacheModal?.querySelector('[data-cache-action="cancel"]');
      cancel?.focus();
    });
  }
  function closeOtherPanelsForGift2() {
    closePanel();
    closeFilePanel();
    closeVoicePanel();
    closeRedPacketPanel();
    closeScratchCardPanel();
    closeEmojiPanel();
    closeBubbleUi();
  }
  function closeOtherPanelsForBubble2() {
    closePanel();
    closeFilePanel();
    closeVoicePanel();
    closeRedPacketPanel();
    closeScratchCardPanel();
    closeGiftUi();
    closeEmojiPanel();
  }
  function closeCacheModal() {
    if (!state.cacheModal) return;
    state.cacheModal.hidden = true;
    state.cacheLauncher?.setAttribute("aria-expanded", "false");
  }
  function confirmClearCache() {
    closeCacheModal();
    clearOldMedia(2 * 60 * 1e3);
    purgeOldGifts();
    cleanupBubbleImageCache();
  }
  function createPanel() {
    if (state.panel) return;
    injectStyle();
    const panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.hidden = true;
    panel.innerHTML = `
<div id="${BOARD_ID}">
	<canvas id="${CANVAS_ID}" width="${state.boardW}" height="${state.boardH}"></canvas>
	<canvas id="${STAGE_ID}" width="${state.boardW}" height="${state.boardH}" hidden></canvas>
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
	<button type="button" data-menu="color" aria-expanded="false" title="\u989C\u8272"><span class="fairy-post-swatch"></span>\u989C\u8272</button>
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
		${BRUSH_SIZES.map((size) => `<button type="button" data-size="${size}"><span class="fairy-post-size-line" style="height:${size}px"></span>${size}px</button>`).join("")}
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
    state.panel = panel;
    const canvas = panel.querySelector(`#${CANVAS_ID}`);
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      console.error("[FairyPost] cannot create canvas context");
      panel.remove();
      state.panel = null;
      return;
    }
    const stage = panel.querySelector(`#${STAGE_ID}`);
    const stageCtx = stage?.getContext("2d");
    if (!stage || !stageCtx) {
      console.error("[FairyPost] cannot create stage canvas context");
      panel.remove();
      state.panel = null;
      return;
    }
    state.canvas = canvas;
    state.ctx = ctx;
    state.stage = stage;
    state.stageCtx = stageCtx;
    state.sendBtn = panel.querySelector(`#${SEND_ID}`);
    state.undoBtn = panel.querySelector(`#${UNDO_ID}`);
    state.imageInput = panel.querySelector(`#${IMAGE_INPUT_ID}`);
    updateUndoButton();
    const board = panel.querySelector(`#${BOARD_ID}`);
    if (board) {
      board.style.width = `${state.boardW}px`;
      board.style.aspectRatio = `${state.boardW} / ${state.boardH}`;
    }
    const resizeHandle = panel.querySelector(`#${RESIZE_HANDLE_ID}`);
    if (resizeHandle) {
      resizeHandle.addEventListener("pointerdown", beginResize);
      resizeHandle.addEventListener("pointermove", onResizeMove);
      resizeHandle.addEventListener("pointerup", endResize);
      resizeHandle.addEventListener("pointercancel", endResize);
    }
    updateResizeHandleTitle();
    if (state.imageInput) {
      state.imageInput.addEventListener("change", () => {
        const file = state.imageInput?.files?.[0];
        if (state.imageInput) state.imageInput.value = "";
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
      if (state.imageLoading) return;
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
          if (BRUSH_SIZES.includes(size)) state.size = size;
          updateSizeButton();
        } else if (option.dataset.textSize != null) {
          const size = Number(option.dataset.textSize);
          if (TEXT_SIZES.includes(size)) state.textSize = size;
          updateSizeButton();
        } else if (option.dataset.color != null) {
          const color = option.dataset.color;
          if (BRUSH_COLORS.some((item) => item.value === color)) state.color = color;
          updateColorButton();
        } else if (option.dataset.tool != null) {
          const tool = option.dataset.tool;
          if (TOOL_DEFS.some((item) => item.id === tool)) state.tool = tool;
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
          resetCanvas();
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
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    stage.addEventListener("pointerdown", onStagePointerDown);
    stage.addEventListener("pointermove", onStagePointerMove);
    stage.addEventListener("pointerup", onStagePointerUp);
    stage.addEventListener("pointercancel", onStagePointerUp);
    stage.addEventListener("contextmenu", (event) => event.preventDefault());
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
    if (w === state.boardW && h === state.boardH) return false;
    state.boardW = w;
    state.boardH = h;
    state.snapshot = null;
    const canvas = state.canvas;
    const ctx = state.ctx;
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
      ctx.strokeStyle = state.color;
      ctx.fillStyle = state.color;
      ctx.lineWidth = state.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
    if (state.stage) {
      state.stage.width = w;
      state.stage.height = h;
      state.stageCtx?.clearRect(0, 0, w, h);
    }
    const board = state.panel?.querySelector(`#${BOARD_ID}`);
    if (board) {
      board.style.width = `${w}px`;
      board.style.aspectRatio = `${w} / ${h}`;
    }
    updateResizeHandleTitle();
    positionPanel();
    return true;
  }
  function updateResizeHandleTitle() {
    const handle = state.panel?.querySelector(`#${RESIZE_HANDLE_ID}`);
    if (handle) {
      handle.title = `\u62D6\u62FD\u8C03\u6574\u753B\u5E03\u5927\u5C0F\uFF08\u5F53\u524D ${state.boardW}\xD7${state.boardH}\uFF0C\u6700\u5927 600\xD7360\uFF09`;
    }
  }
  function beginResize(event) {
    if (state.imageLoading || state.placement || state.textPlacement || state.sending || state.drawing) return;
    if (!state.canvas || !state.panel) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    clearStatus();
    closeMenus();
    pushHistory();
    const board = state.panel.querySelector(`#${BOARD_ID}`);
    const rect = board?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const backing = document.createElement("canvas");
    backing.width = state.boardW;
    backing.height = state.boardH;
    const backingCtx = backing.getContext("2d");
    if (!backingCtx) return;
    backingCtx.drawImage(state.canvas, 0, 0);
    state.resizing = {
      startX: event.clientX,
      startY: event.clientY,
      startW: state.boardW,
      startH: state.boardH,
      scaleX: state.boardW / rect.width,
      scaleY: state.boardH / rect.height,
      backing,
      changed: false
    };
    state.panel.classList.add("fairy-post-resizing");
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
    }
  }
  function onResizeMove(event) {
    const resizing = state.resizing;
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
    const resizing = state.resizing;
    if (!resizing) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
    }
    state.resizing = null;
    state.panel?.classList.remove("fairy-post-resizing");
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
      overlay: state.panel?.querySelector(`#${TEXT_OVERLAY_ID}`) ?? null,
      content: state.panel?.querySelector(`#${TEXT_CONTENT_ID}`) ?? null,
      drag: state.panel?.querySelector(`#${TEXT_DRAG_ID}`) ?? null,
      rotate: state.panel?.querySelector(`#${TEXT_ROTATE_ID}`) ?? null
    };
  }
  function getTextScale() {
    const board = state.panel?.querySelector(`#${BOARD_ID}`);
    const rect = board?.getBoundingClientRect();
    return rect && rect.width ? rect.width / state.boardW : 1;
  }
  function startTextPlacement(point) {
    if (state.textPlacement || state.placement || state.imageLoading || state.sending || state.resizing) return;
    const { overlay, content, drag, rotate } = getTextOverlayParts();
    if (!overlay || !content || !drag || !rotate) return;
    closeMenus();
    clearStatus();
    const fontSize = TEXT_SIZES.includes(state.textSize) ? state.textSize : DEFAULT_TEXT_SIZE;
    state.textPlacement = {
      stage: 1,
      x: point.x,
      y: point.y,
      boxW: 64,
      boxH: Math.round(fontSize * 1.25) + TEXT_PAD * 2,
      fontSize,
      color: state.color,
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
    measureTextPlacement(state.textPlacement);
    updateTextOverlayGeometry(state.textPlacement);
    showTextUI();
    requestAnimationFrame(() => {
      if (!state.textPlacement) return;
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
      state.boardW,
      Math.max(64, Math.ceil(maxWidth) + TEXT_PAD * 2)
    );
    const boxH = Math.min(
      state.boardH,
      Math.max(lineHeight + TEXT_PAD * 2, lines.length * lineHeight + TEXT_PAD * 2)
    );
    placement.lines = lines;
    placement.lineHeight = lineHeight;
    placement.boxW = boxW;
    placement.boxH = boxH;
    placement.x = clamp(placement.x, 0, Math.max(0, state.boardW - boxW));
    placement.y = clamp(placement.y, 0, Math.max(0, state.boardH - boxH));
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
    if (!state.textPlacement || state.textPlacement.stage !== 1) return;
    clearStatus();
    measureTextPlacement(state.textPlacement);
  }
  function onTextPaste(event) {
    if (!state.textPlacement || state.textPlacement.stage !== 1) return;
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
    measureTextPlacement(state.textPlacement);
  }
  function beginTextDrag(event) {
    const placement = state.textPlacement;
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
    const placement = state.textPlacement;
    const drag = placement?.drag;
    if (!placement || !drag) return;
    event.preventDefault();
    event.stopPropagation();
    const scale = drag.scale || 1;
    const x = drag.startX + (event.clientX - drag.startClientX) / scale;
    const y = drag.startY + (event.clientY - drag.startClientY) / scale;
    placement.x = clamp(x, 0, Math.max(0, state.boardW - placement.boxW));
    placement.y = clamp(y, 0, Math.max(0, state.boardH - placement.boxH));
    updateTextOverlayGeometry(placement);
  }
  function endTextDrag(event) {
    const placement = state.textPlacement;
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
    const placement = state.textPlacement;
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
    const placement = state.textPlacement;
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
    const placement = state.textPlacement;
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
    const placement = state.textPlacement;
    if (!placement || placement.stage !== 1) return;
    measureTextPlacement(placement);
    if (!placement.lines.join("").trim()) {
      localToast("\u8BF7\u8F93\u5165\u6587\u5B57");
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
    const placement = state.textPlacement;
    if (!placement) return;
    const output = document.createElement("canvas");
    output.width = state.boardW;
    output.height = state.boardH;
    const outputCtx = output.getContext("2d");
    if (!outputCtx) {
      localToast("\u6587\u5B57\u5904\u7406\u5931\u8D25");
      return;
    }
    outputCtx.drawImage(state.canvas, 0, 0);
    try {
      drawTextPlacement(outputCtx, placement);
    } catch (error) {
      console.warn("[FairyPost] text render failed", error);
      localToast("\u6587\u5B57\u5904\u7406\u5931\u8D25");
      return;
    }
    pushHistory();
    state.ctx.clearRect(0, 0, state.boardW, state.boardH);
    state.ctx.drawImage(output, 0, 0);
    finishTextPlacement();
    setDirty(true);
    scheduleSizeMeterUpdate();
  }
  function cancelTextPlacement() {
    if (!state.textPlacement) return;
    const { overlay, content } = getTextOverlayParts();
    if (overlay) overlay.hidden = true;
    if (content) {
      content.textContent = "";
      content.contentEditable = "true";
    }
    state.textPlacement = null;
    hideTextUI();
    clearStatus();
    positionPanel();
  }
  function finishTextPlacement() {
    if (!state.textPlacement) return;
    const { overlay, content } = getTextOverlayParts();
    if (overlay) overlay.hidden = true;
    if (content) {
      content.textContent = "";
      content.contentEditable = "true";
    }
    state.textPlacement = null;
    hideTextUI();
    clearStatus();
    positionPanel();
  }
  function showTextUI() {
    const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
    state.panel?.classList.add("fairy-post-placing");
    if (bar) bar.hidden = false;
    if (state.canvas) state.canvas.style.pointerEvents = "none";
    if (state.stage) state.stage.hidden = true;
    updateTextBar();
    positionPanel();
  }
  function hideTextUI() {
    const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
    state.panel?.classList.remove("fairy-post-placing");
    if (bar) bar.hidden = true;
    if (state.canvas) state.canvas.style.pointerEvents = "";
    positionPanel();
  }
  function updateTextBar() {
    const placement = state.textPlacement;
    const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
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
    return state.panel?.querySelector(`.fairy-post-menu[data-menu-panel="${name}"]`) ?? null;
  }
  function getMenuButton(name) {
    return state.panel?.querySelector(`button[data-menu="${name}"]`) ?? null;
  }
  function closeMenus() {
    state.activeMenu = null;
    if (!state.panel) return;
    state.panel.querySelectorAll(".fairy-post-menu").forEach((menu) => {
      menu.hidden = true;
    });
    state.panel.querySelectorAll("button[data-menu]").forEach((button) => {
      button.setAttribute("aria-expanded", "false");
    });
  }
  function openMenu(name) {
    if (!state.panel || state.panel.hidden) return;
    const button = getMenuButton(name);
    const menu = getMenu(name);
    if (!button || !menu) return;
    const wasOpen = !menu.hidden;
    closeMenus();
    if (wasOpen) return;
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    state.activeMenu = name;
    updateMenuSelections();
    const toolbar = state.panel.querySelector(`#${TOOLBAR_ID}`);
    if (toolbar) {
      menu.style.right = "auto";
      const maxLeft = Math.max(6, toolbar.clientWidth - menu.offsetWidth - 6);
      menu.style.left = `${Math.max(6, Math.min(button.offsetLeft, maxLeft))}px`;
    }
  }
  function toggleMenu(name) {
    const menu = getMenu(name);
    if (!menu) return;
    if (!menu.hidden) {
      closeMenus();
    } else {
      openMenu(name);
    }
  }
  function updateToolButton() {
    const button = getMenuButton("tool");
    if (button) {
      const tool = TOOL_DEFS.find((item) => item.id === state.tool);
      button.textContent = tool?.name ?? "\u753B\u7B14";
    }
    if (state.canvas) {
      if (state.tool === "text") {
        state.canvas.style.cursor = "text";
      } else if (state.tool === "bucket") {
        state.canvas.style.cursor = "cell";
      } else {
        state.canvas.style.cursor = "crosshair";
      }
    }
  }
  function updateSizeButton() {
    const button = getMenuButton("size");
    const menu = getMenu("size");
    const isText = state.tool === "text";
    const isBucket = state.tool === "bucket";
    if (button) {
      button.hidden = isBucket;
      button.textContent = isText ? `${state.textSize}px` : `${state.size}px`;
      button.title = isText ? "\u6587\u5B57\u5927\u5C0F" : "\u7EBF\u6761\u7C97\u7EC6";
    }
    if (menu) {
      menu.innerHTML = isText ? TEXT_SIZES.map((size) => `<button type="button" data-text-size="${size}">${size}px</button>`).join("") : BRUSH_SIZES.map((size) => `<button type="button" data-size="${size}"><span class="fairy-post-size-line" style="height:${size}px"></span>${size}px</button>`).join("");
      menu.hidden = true;
    }
  }
  function updateColorButton() {
    const button = getMenuButton("color");
    const swatch = button?.querySelector(".fairy-post-swatch");
    if (swatch) swatch.style.background = state.color;
    if (button) {
      const color = BRUSH_COLORS.find((item) => item.value === state.color);
      button.title = color ? `\u989C\u8272\uFF1A${color.name}` : "\u989C\u8272";
    }
  }
  function updateMenuSelections() {
    if (!state.panel) return;
    state.panel.querySelectorAll("[data-size]").forEach((button) => {
      button.classList.toggle("is-active", Number(button.dataset.size) === state.size);
    });
    state.panel.querySelectorAll("[data-text-size]").forEach((button) => {
      button.classList.toggle("is-active", Number(button.dataset.textSize) === state.textSize);
    });
    state.panel.querySelectorAll("[data-color]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.color === state.color);
    });
    state.panel.querySelectorAll("[data-tool]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.tool === state.tool);
    });
  }
  function formatKb2(chars) {
    return `${(chars / 1024).toFixed(1)}KB`;
  }
  function updateSizeMeter() {
    if (!state.panel || state.panel.hidden || !state.canvas) return;
    const meter = state.panel.querySelector(`#${SIZE_METER_ID}`);
    const fill = state.panel.querySelector(`#${SIZE_FILL_ID}`);
    const text = state.panel.querySelector(`#${SIZE_TEXT_ID}`);
    if (!meter || !fill || !text) return;
    let base64Length = 0;
    try {
      const dataUrl = state.canvas.toDataURL("image/png");
      const comma = dataUrl.indexOf(",");
      base64Length = comma >= 0 ? dataUrl.length - comma - 1 : 0;
    } catch (error) {
      console.warn("[FairyPost] size meter encode failed", error);
      fill.style.width = "100%";
      fill.style.background = "#e53935";
      text.textContent = `--/${formatKb2(MAX_B64_CHARS)}`;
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
    text.textContent = `${formatKb2(base64Length)}/${formatKb2(MAX_B64_CHARS)}`;
    meter.setAttribute("aria-valuenow", String(base64Length));
    meter.setAttribute("aria-valuetext", text.textContent);
  }
  function scheduleSizeMeterUpdate() {
    if (state.sizeMeterTimer) clearTimeout(state.sizeMeterTimer);
    state.sizeMeterTimer = setTimeout(() => {
      state.sizeMeterTimer = null;
      updateSizeMeter();
    }, 80);
  }
  function showStatus(text) {
    const status = state.panel?.querySelector(`#${STATUS_ID}`);
    const span = status?.querySelector("span");
    if (!status || !span) return false;
    span.textContent = String(text);
    status.hidden = false;
    positionPanel();
    return true;
  }
  function clearStatus() {
    if (!state.panel) return;
    const status = state.panel.querySelector(`#${STATUS_ID}`);
    const span = status?.querySelector("span");
    if (!status || status.hidden) return;
    status.hidden = true;
    if (span) span.textContent = "";
    positionPanel();
  }
  async function exportDoodleBoard() {
    if (!state.canvas) {
      localToast("\u5BFC\u51FA\u5931\u8D25");
      return;
    }
    try {
      const result = await saveCanvasImage(state.canvas, {
        suggestedName: "FairyPost-doodle"
      });
      if (!result?.cancelled) localToast("\u5DF2\u5BFC\u51FA\u5F53\u524D\u753B\u677F");
    } catch (error) {
      console.warn("[FairyPost] doodle export failed", error);
      localToast("\u5BFC\u51FA\u5931\u8D25");
    }
  }
  function openImagePicker() {
    if (state.placement || state.textPlacement || state.imageLoading || state.sending || !state.imageInput) return;
    closeMenus();
    clearStatus();
    state.imageInput.value = "";
    state.imageInput.click();
  }
  async function importClipboardImage() {
    if (state.placement || state.textPlacement || state.imageLoading || state.sending) return;
    if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
      localToast("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u8BFB\u53D6\u526A\u8D34\u677F\u56FE\u7247");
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
      localToast("\u526A\u8D34\u677F\u4E2D\u6CA1\u6709\u56FE\u7247");
    } catch (error) {
      console.warn("[FairyPost] clipboard read failed", error);
      if (error?.name === "NotAllowedError") {
        localToast("\u65E0\u6CD5\u8BFB\u53D6\u526A\u8D34\u677F\uFF0C\u8BF7\u5141\u8BB8\u6743\u9650");
      } else {
        localToast("\u526A\u8D34\u677F\u8BFB\u53D6\u5931\u8D25");
      }
    }
  }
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
  async function importImageFromUrl() {
    if (state.placement || state.textPlacement || state.imageLoading || state.sending) return;
    const input = state.panel?.querySelector(`#${IMAGE_URL_ID}`);
    const raw = String(input?.value || "").trim();
    if (!raw) {
      localToast("\u8BF7\u586B\u5199\u56FE\u7247\u94FE\u63A5");
      input?.focus();
      return;
    }
    let url;
    try {
      url = new URL(raw);
    } catch {
      localToast("\u56FE\u7247\u94FE\u63A5\u683C\u5F0F\u4E0D\u6B63\u786E");
      input?.focus();
      return;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      localToast("\u53EA\u652F\u6301 HTTP/HTTPS \u56FE\u7247\u94FE\u63A5");
      input?.focus();
      return;
    }
    closeMenus();
    clearStatus();
    state.imageLoading = true;
    if (state.canvas) state.canvas.style.pointerEvents = "none";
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
        localToast("\u56FE\u7247\u6587\u4EF6\u592A\u5927");
        return;
      }
      const blob = await response.blob();
      if (!blob.size) {
        localToast("\u56FE\u7247\u5185\u5BB9\u4E3A\u7A7A");
        return;
      }
      if (blob.size > MAX_IMAGE_FILE_BYTES) {
        localToast("\u56FE\u7247\u6587\u4EF6\u592A\u5927");
        return;
      }
      const declaredType = String(blob.type || "").toLowerCase();
      const mime = declaredType.startsWith("image/") ? declaredType : guessImageMime(url.pathname);
      if (mime === "image/svg+xml" || url.pathname.toLowerCase().endsWith(".svg")) {
        localToast("\u6682\u4E0D\u652F\u6301 SVG \u56FE\u7247");
        return;
      }
      if (!mime.startsWith("image/")) {
        localToast("\u94FE\u63A5\u4E0D\u662F\u56FE\u7247");
        return;
      }
      let name = "external-image";
      try {
        name = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || name) || name;
      } catch {
      }
      state.imageLoading = false;
      if (state.canvas) state.canvas.style.pointerEvents = "";
      await startImagePlacement(new File([blob], name, { type: mime }));
    } catch (error) {
      console.warn("[FairyPost] external image failed", error);
      localToast("\u5916\u90E8\u56FE\u7247\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u786E\u8BA4\u94FE\u63A5\u53EF\u8DE8\u57DF\u8BBF\u95EE");
    } finally {
      state.imageLoading = false;
      if (state.canvas) state.canvas.style.pointerEvents = "";
    }
  }
  function fitContainRect(width, height, maxWidth, maxHeight) {
    const scale = Math.min(maxWidth / width, maxHeight / height);
    const w = width * scale;
    const h = height * scale;
    return {
      x: (state.boardW - w) / 2,
      y: (state.boardH - h) / 2,
      w,
      h,
      scale
    };
  }
  async function startImagePlacement(file) {
    if (!file || !state.panel || state.panel.hidden || state.textPlacement) return;
    if (state.placement) cancelImagePlacement();
    clearStatus();
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      localToast("\u56FE\u7247\u6587\u4EF6\u592A\u5927");
      return;
    }
    const name = String(file.name || "").toLowerCase();
    if (String(file.type || "").toLowerCase().startsWith("image/svg") || name.endsWith(".svg")) {
      localToast("\u6682\u4E0D\u652F\u6301 SVG \u56FE\u7247");
      return;
    }
    const loadId = ++state.imageLoadId;
    state.imageLoading = true;
    state.canvas.style.pointerEvents = "none";
    closeMenus();
    let source = null;
    let cleanup2 = null;
    try {
      const decoded = await decodeImageSource(file);
      source = decoded.source;
      cleanup2 = decoded.cleanup;
    } catch (error) {
      state.imageLoading = false;
      state.canvas.style.pointerEvents = "";
      cleanup2?.();
      console.warn("[FairyPost] image decode failed", error);
      localToast("\u56FE\u7247\u89E3\u7801\u5931\u8D25");
      return;
    }
    if (!source || loadId !== state.imageLoadId || !state.panel || state.panel.hidden) {
      state.imageLoading = false;
      state.canvas.style.pointerEvents = "";
      cleanup2?.();
      return;
    }
    const sourceWidth = Number(source.width || source.naturalWidth || 0);
    const sourceHeight = Number(source.height || source.naturalHeight || 0);
    if (!sourceWidth || !sourceHeight) {
      state.imageLoading = false;
      state.canvas.style.pointerEvents = "";
      cleanup2?.();
      localToast("\u56FE\u7247\u5C3A\u5BF8\u65E0\u6548");
      return;
    }
    if (sourceWidth * sourceHeight > MAX_IMAGE_PIXELS) {
      state.imageLoading = false;
      state.canvas.style.pointerEvents = "";
      cleanup2?.();
      localToast("\u56FE\u7247\u50CF\u7D20\u5C3A\u5BF8\u592A\u5927");
      return;
    }
    const imageRect = fitContainRect(
      sourceWidth,
      sourceHeight,
      state.boardW - STAGE_PAD * 2,
      state.boardH - STAGE_PAD * 2
    );
    state.imageLoading = false;
    state.placement = {
      source,
      cleanup: cleanup2,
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
    const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
    state.panel?.classList.add("fairy-post-placing");
    if (bar) bar.hidden = false;
    if (state.stage) state.stage.hidden = false;
    if (state.canvas) state.canvas.style.pointerEvents = "none";
    positionPanel();
  }
  function hidePlacementUI() {
    const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
    state.panel?.classList.remove("fairy-post-placing");
    if (bar) bar.hidden = true;
    if (state.stage) {
      state.stage.hidden = true;
      state.stageCtx?.clearRect(0, 0, state.boardW, state.boardH);
    }
    if (state.canvas) state.canvas.style.pointerEvents = "";
    positionPanel();
  }
  function updatePlacementBar() {
    const placement = state.placement;
    const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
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
    if (state.textPlacement) {
      if (action === "cancel") {
        cancelTextPlacement();
      } else if (action === "confirm") {
        confirmTextStage1();
      }
      return;
    }
    if (!state.placement) return;
    if (action === "cancel") {
      cancelImagePlacement();
    } else if (action === "back") {
      backToCrop();
    } else if (action === "confirm") {
      if (state.placement.stage === 1) {
        confirmCrop();
      } else if (Date.now() - state.placement.stageChangedAt > 350) {
        commitImagePlacement();
      }
    }
  }
  function cancelImagePlacement() {
    if (!state.placement) return;
    disposePlacementSource(state.placement);
    state.placement = null;
    hidePlacementUI();
    clearStatus();
    setDirty(state.dirty);
  }
  function finishImagePlacement() {
    if (!state.placement) return;
    disposePlacementSource(state.placement);
    state.placement = null;
    hidePlacementUI();
    clearStatus();
    setDirty(true);
    scheduleSizeMeterUpdate();
  }
  function confirmCrop() {
    const placement = state.placement;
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
      localToast("\u88C1\u526A\u5931\u8D25");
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
    const placement = state.placement;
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
    const placement = state.placement;
    if (!placement || !placement.croppedCanvas) return;
    const maxScale = Math.min(
      state.boardW / placement.croppedW,
      state.boardH / placement.croppedH
    );
    placement.maxScale = Math.max(0.01, maxScale);
    placement.minScale = Math.max(0.01, placement.maxScale * 0.2);
    placement.scale = Math.min(1, placement.maxScale);
    placement.x = (state.boardW - placement.croppedW * placement.scale) / 2;
    placement.y = (state.boardH - placement.croppedH * placement.scale) / 2;
    placement.drag = null;
  }
  function getPlacementRect() {
    const placement = state.placement;
    if (!placement) return { x: 0, y: 0, w: 0, h: 0 };
    return {
      x: placement.x,
      y: placement.y,
      w: placement.croppedW * placement.scale,
      h: placement.croppedH * placement.scale
    };
  }
  function renderStage() {
    const placement = state.placement;
    const stage = state.stage;
    const ctx = state.stageCtx;
    if (!placement || !stage || !ctx) return;
    ctx.clearRect(0, 0, state.boardW, state.boardH);
    ctx.drawImage(state.canvas, 0, 0, state.boardW, state.boardH);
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
      ctx.fillRect(0, 0, state.boardW, crop.y);
      ctx.fillRect(0, crop.y + crop.h, state.boardW, state.boardH - crop.y - crop.h);
      ctx.fillRect(0, crop.y, crop.x, crop.h);
      ctx.fillRect(crop.x + crop.w, crop.y, state.boardW - crop.x - crop.w, crop.h);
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
    const stage = state.stage;
    if (!stage) return { x: 0, y: 0 };
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: clamp((event.clientX - rect.left) * state.boardW / rect.width, 0, state.boardW),
      y: clamp((event.clientY - rect.top) * state.boardH / rect.height, 0, state.boardH)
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
    const placement = state.placement;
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
      state.stage.setPointerCapture(event.pointerId);
    } catch {
    }
  }
  function onStagePointerMove(event) {
    const placement = state.placement;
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
      const maxX = Math.max(0, state.boardW - rect.w);
      const maxY = Math.max(0, state.boardH - rect.h);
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
        placement.x = clamp(x, 0, Math.max(0, state.boardW - w));
        placement.y = clamp(y, 0, Math.max(0, state.boardH - h));
      }
    }
    renderStage();
  }
  function onStagePointerUp(event) {
    const placement = state.placement;
    if (!placement || !placement.drag) return;
    placement.drag = null;
    try {
      state.stage.releasePointerCapture(event.pointerId);
    } catch {
    }
  }
  function commitImagePlacement() {
    const placement = state.placement;
    if (!placement || placement.stage !== 2 || !placement.croppedCanvas) return;
    const rect = getPlacementRect();
    const output = document.createElement("canvas");
    output.width = state.boardW;
    output.height = state.boardH;
    const outputCtx = output.getContext("2d");
    if (!outputCtx) {
      localToast("\u56FE\u7247\u5904\u7406\u5931\u8D25");
      return;
    }
    outputCtx.drawImage(state.canvas, 0, 0, state.boardW, state.boardH);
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
      localToast("\u56FE\u7247\u7F16\u7801\u5931\u8D25");
      return;
    }
    const base64 = dataUrl.split(",")[1] || "";
    if (!base64) {
      localToast("\u56FE\u7247\u7F16\u7801\u5931\u8D25");
      return;
    }
    if (base64.length > MAX_B64_CHARS) {
      localToast("\u56FE\u7247\u592A\u5927\uFF0C\u8BF7\u7F29\u5C0F\u6216\u91CD\u65B0\u88C1\u526A");
      return;
    }
    pushHistory();
    state.ctx.clearRect(0, 0, state.boardW, state.boardH);
    state.ctx.drawImage(output, 0, 0);
    finishImagePlacement();
  }
  function resetCanvas() {
    if (state.textPlacement) cancelTextPlacement();
    const ctx = state.ctx;
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, state.boardW, state.boardH);
    ctx.strokeStyle = state.color;
    ctx.fillStyle = state.color;
    ctx.lineWidth = state.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    clearStatus();
    state.history.length = 0;
    updateUndoButton();
    setDirty(false);
    scheduleSizeMeterUpdate();
  }
  function updateUndoButton() {
    if (!state.undoBtn) return;
    const count = state.history.length;
    state.undoBtn.textContent = `\u64A4\u9500 ${count}/${state.historyLimit}`;
    state.undoBtn.disabled = count === 0;
  }
  function pushHistory() {
    if (!state.ctx || state.imageLoading) return;
    try {
      const imageData = state.ctx.getImageData(0, 0, state.boardW, state.boardH);
      state.history.push({
        width: state.boardW,
        height: state.boardH,
        imageData,
        dirty: state.dirty
      });
      if (state.history.length > state.historyLimit) {
        state.history.splice(0, state.history.length - state.historyLimit);
      }
      updateUndoButton();
    } catch (error) {
      console.warn("[FairyPost] history snapshot failed", error);
    }
  }
  function undoCanvas() {
    if (!state.ctx || state.textPlacement || state.placement || state.imageLoading) return;
    const snapshot = state.history.pop();
    if (!snapshot) {
      updateUndoButton();
      return;
    }
    if (snapshot.width !== state.boardW || snapshot.height !== state.boardH) {
      applyBoardSize(snapshot.width, snapshot.height);
    }
    try {
      state.ctx.putImageData(snapshot.imageData, 0, 0);
    } catch (error) {
      console.warn("[FairyPost] undo failed", error);
    }
    setDirty(snapshot.dirty);
    clearStatus();
    scheduleSizeMeterUpdate();
    updateUndoButton();
  }
  function setDirty(value) {
    state.dirty = Boolean(value);
    if (state.sendBtn) {
      state.sendBtn.disabled = !state.dirty || state.sending;
      state.sendBtn.style.opacity = state.sendBtn.disabled ? "0.55" : "1";
    }
  }
  function getPoint(event) {
    const canvas = state.canvas;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: clamp((event.clientX - rect.left) * state.boardW / rect.width, 0, state.boardW),
      y: clamp((event.clientY - rect.top) * state.boardH / rect.height, 0, state.boardH)
    };
  }
  function drawBrushDot(point) {
    const ctx = state.ctx;
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(point.x, point.y, state.size / 2, 0, Math.PI * 2);
    ctx.fillStyle = state.color;
    ctx.fill();
  }
  function drawBrushSegment(point) {
    const ctx = state.ctx;
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(state.lastX, state.lastY);
    ctx.lineTo(point.x, point.y);
    ctx.strokeStyle = state.color;
    ctx.lineWidth = state.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    state.lastX = point.x;
    state.lastY = point.y;
  }
  function drawShape(start, end) {
    const ctx = state.ctx;
    if (!ctx) return;
    const left = Math.min(start.x, end.x);
    const top = Math.min(start.y, end.y);
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    ctx.save();
    ctx.strokeStyle = state.color;
    ctx.fillStyle = state.color;
    ctx.lineWidth = state.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (state.tool === "line") {
      if (width > 0.01 || height > 0.01) {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    } else if (state.tool === "rect") {
      if (width > 0.01 || height > 0.01) {
        ctx.strokeRect(left, top, width, height);
      }
    } else if (state.tool === "ellipse") {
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
    if (!state.ctx || state.imageLoading || state.placement || state.textPlacement || state.resizing) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    clearStatus();
    event.preventDefault();
    event.stopPropagation();
    const point = getPoint(event);
    if (state.tool === "text") {
      startTextPlacement(point);
      return;
    }
    if (state.tool === "bucket") {
      pushHistory();
      if (floodFill(point.x, point.y, state.color)) {
        setDirty(true);
        scheduleSizeMeterUpdate();
      }
      return;
    }
    state.drawing = true;
    state.startX = point.x;
    state.startY = point.y;
    state.lastX = point.x;
    state.lastY = point.y;
    state.dirtyAtStart = state.dirty;
    pushHistory();
    try {
      state.canvas.setPointerCapture(event.pointerId);
    } catch {
    }
    if (state.tool === "brush") {
      drawBrushDot(point);
      setDirty(true);
    } else {
      try {
        state.snapshot = state.ctx.getImageData(0, 0, state.boardW, state.boardH);
      } catch {
        state.snapshot = null;
        state.drawing = false;
      }
    }
  }
  function onPointerMove(event) {
    if (!state.drawing || !state.ctx) return;
    event.preventDefault();
    event.stopPropagation();
    const events = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : null;
    const points = events && events.length ? events : [event];
    if (state.tool === "brush") {
      for (const item of points) {
        drawBrushSegment(getPoint(item));
      }
      setDirty(true);
      return;
    }
    if (!state.snapshot) return;
    const point = getPoint(points[points.length - 1]);
    state.ctx.putImageData(state.snapshot, 0, 0);
    drawShape({ x: state.startX, y: state.startY }, point);
    if (Math.abs(point.x - state.startX) > 0.5 || Math.abs(point.y - state.startY) > 0.5) {
      setDirty(true);
    }
  }
  function onPointerUp(event) {
    if (!state.drawing) return;
    const cancelled = event.type === "pointercancel";
    if (state.tool !== "brush") {
      if (state.ctx && state.snapshot) {
        state.ctx.putImageData(state.snapshot, 0, 0);
        if (!cancelled) {
          const point = getPoint(event);
          drawShape({ x: state.startX, y: state.startY }, point);
          const moved = Math.abs(point.x - state.startX) > 0.5 || Math.abs(point.y - state.startY) > 0.5;
          setDirty(moved ? true : state.dirtyAtStart);
        } else {
          setDirty(state.dirtyAtStart);
        }
      }
      state.snapshot = null;
    }
    state.drawing = false;
    try {
      state.canvas.releasePointerCapture(event.pointerId);
    } catch {
    }
    scheduleSizeMeterUpdate();
  }
  function hexToRgb(hex) {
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
    const ctx = state.ctx;
    if (!ctx) return false;
    const x0 = Math.floor(startX);
    const y0 = Math.floor(startY);
    if (x0 < 0 || x0 >= state.boardW || y0 < 0 || y0 >= state.boardH) return false;
    let imageData;
    try {
      imageData = ctx.getImageData(0, 0, state.boardW, state.boardH);
    } catch {
      return false;
    }
    const data = imageData.data;
    const fill = hexToRgb(hex);
    const startIndex = (y0 * state.boardW + x0) * 4;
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
    const total = state.boardW * state.boardH;
    const visited = new Uint8Array(total);
    const stack = [y0 * state.boardW + x0];
    const matches = (pixelIndex) => {
      const index = pixelIndex * 4;
      return Math.abs(data[index] - target[0]) <= tolerance && Math.abs(data[index + 1] - target[1]) <= tolerance && Math.abs(data[index + 2] - target[2]) <= tolerance && Math.abs(data[index + 3] - target[3]) <= tolerance;
    };
    while (stack.length) {
      const pixelIndex = stack.pop();
      if (visited[pixelIndex]) continue;
      const y = Math.floor(pixelIndex / state.boardW);
      let left = pixelIndex - y * state.boardW;
      let right = left;
      while (left > 0 && !visited[y * state.boardW + left - 1] && matches(y * state.boardW + left - 1)) {
        left -= 1;
      }
      while (right < state.boardW - 1 && !visited[y * state.boardW + right + 1] && matches(y * state.boardW + right + 1)) {
        right += 1;
      }
      for (let x = left; x <= right; x++) {
        const index = y * state.boardW + x;
        visited[index] = 1;
        const offset = index * 4;
        data[offset] = fill.r;
        data[offset + 1] = fill.g;
        data[offset + 2] = fill.b;
        data[offset + 3] = 255;
      }
      for (let x = left; x <= right; x++) {
        if (y > 0) {
          const above = (y - 1) * state.boardW + x;
          if (!visited[above] && matches(above)) stack.push(above);
        }
        if (y < state.boardH - 1) {
          const below = (y + 1) * state.boardW + x;
          if (!visited[below] && matches(below)) stack.push(below);
        }
      }
    }
    ctx.putImageData(imageData, 0, 0);
    return true;
  }
  function rememberOutgoing(record) {
    if (state.outgoingTransfers.size >= 8) {
      const oldestKey = state.outgoingTransfers.keys().next().value;
      if (oldestKey != null) state.outgoingTransfers.delete(oldestKey);
    }
    state.outgoingTransfers.set(record.id, record);
    setTimeout(() => {
      if (state.outgoingTransfers.get(record.id) === record) {
        state.outgoingTransfers.delete(record.id);
      }
    }, TRANSFER_RETENTION_MS);
  }
  function trimDoodleForSend() {
    const source = state.canvas;
    if (!source || !state.ctx) return source;
    let imageData;
    try {
      imageData = state.ctx.getImageData(0, 0, state.boardW, state.boardH);
    } catch {
      return source;
    }
    const data = imageData.data;
    let minX = state.boardW;
    let minY = state.boardH;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < state.boardH; y++) {
      for (let x = 0; x < state.boardW; x++) {
        const index = (y * state.boardW + x) * 4;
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
    if (!state.dirty || state.sending || state.textPlacement || state.placement) return;
    if (!window.ChatRoomData || typeof ServerSend !== "function") {
      localToast("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
      return;
    }
    const output = trimDoodleForSend();
    const dataUrl = output?.toDataURL("image/png");
    const prefix = "data:image/png;base64,";
    const base64 = typeof dataUrl === "string" ? dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl.split(",")[1] || "" : "";
    if (!base64) {
      localToast("\u6D82\u9E26\u7F16\u7801\u5931\u8D25");
      return;
    }
    if (base64.length > MAX_B64_CHARS) {
      localToast("\u6D82\u9E26\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
      return;
    }
    const chunks = splitBase64(base64);
    if (chunks.length > MAX_CHUNKS) {
      localToast("\u6D82\u9E26\u592A\u5927\uFF0C\u65E0\u6CD5\u53D1\u9001");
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
    state.sending = true;
    setDirty(true);
    try {
      const nickname = getNickname(Player);
      await sendChunkedTransfer(record, `${nickname}\u53D1\u9001\u4E86\u4E00\u5F20\u6D82\u9E26`);
      clearStatus();
      closePanel();
    } catch (error) {
      console.error("[FairyPost] send failed", error);
      localToast("\u6D82\u9E26\u53D1\u9001\u5931\u8D25");
    } finally {
      state.sending = false;
      setDirty(state.dirty);
      updateFilePanelState();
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
      localToast("\u8BE5\u6D82\u9E26\u5DF2\u88AB\u6E05\u9664");
      return;
    }
    if (state.sending) return;
    if (state.panel) closePanel();
    openPanel();
    if (!state.panel || !state.canvas || !state.ctx) return;
    applyBoardSize(MAX_BOARD_W, MAX_BOARD_H);
    resetCanvas();
    const loadId = ++state.imageLoadId;
    state.imageLoading = true;
    state.canvas.style.pointerEvents = "none";
    try {
      let image = sourceImage;
      if (!image.complete || !image.naturalWidth) {
        image = await loadDoodleImage(source);
      }
      if (!image) {
        localToast("\u65E0\u6CD5\u8BFB\u53D6\u8BE5\u6D82\u9E26");
        return;
      }
      if (loadId !== state.imageLoadId || !state.panel || state.panel.hidden) return;
      const width = Number(image.naturalWidth || image.width || 0);
      const height = Number(image.naturalHeight || image.height || 0);
      if (!width || !height) {
        localToast("\u6D82\u9E26\u5185\u5BB9\u65E0\u6548");
        return;
      }
      const scale = Math.min(1, MAX_BOARD_W / width, MAX_BOARD_H / height);
      const drawWidth = width * scale;
      const drawHeight = height * scale;
      const x = (MAX_BOARD_W - drawWidth) / 2;
      const y = (MAX_BOARD_H - drawHeight) / 2;
      state.ctx.setTransform(1, 0, 0, 1, 0, 0);
      state.ctx.globalAlpha = 1;
      state.ctx.globalCompositeOperation = "source-over";
      state.ctx.drawImage(image, x, y, drawWidth, drawHeight);
      clearStatus();
      setDirty(true);
      scheduleSizeMeterUpdate();
    } catch (error) {
      console.warn("[FairyPost] continue drawing failed", error);
      localToast("\u65E0\u6CD5\u8BFB\u53D6\u8BE5\u6D82\u9E26");
    } finally {
      if (loadId === state.imageLoadId) {
        state.imageLoading = false;
        if (state.canvas) state.canvas.style.pointerEvents = "";
      }
    }
  }
  async function sendFile() {
    const selection = state.fileSelection;
    if (!selection || state.sending || state.fileLoading) return;
    if (!window.ChatRoomData || typeof ServerSend !== "function") {
      setFileStatus("\u5F53\u524D\u4E0D\u5728\u804A\u5929\u5BA4");
      return;
    }
    if (!selection.file || selection.size > MAX_FILE_BYTES || selection.size <= 0) {
      setFileStatus("\u6587\u4EF6\u5927\u5C0F\u5FC5\u987B\u5728 1 \u5B57\u8282\u5230 1MB \u4E4B\u95F4");
      return;
    }
    state.sending = true;
    state.fileLoading = true;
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
      state.fileLoading = false;
      state.sending = false;
      closeFilePanel();
      clearFileSelection();
    } catch (error) {
      console.error("[FairyPost] file send failed", error);
      setFileStatus("\u6587\u4EF6\u53D1\u9001\u5931\u8D25");
    } finally {
      state.sending = false;
      state.fileLoading = false;
      updateFilePanelState();
    }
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
    if (state.completedTransfers.has(key)) return;
    let transfer = state.incomingTransfers.get(key);
    if (!transfer) {
      if (state.incomingTransfers.size >= MAX_INCOMING_TRANSFERS) return;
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
      state.incomingTransfers.set(key, transfer);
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
    state.incomingTransfers.delete(transfer.key);
    state.completedTransfers.add(transfer.key);
    setTimeout(() => {
      state.completedTransfers.delete(transfer.key);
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
    if (state.incomingTransfers.get(transfer.key) === transfer) {
      state.incomingTransfers.delete(transfer.key);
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
    const outgoing = state.outgoingTransfers.get(entry.ID);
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
    let members = state.messageLikes.get(messageId);
    if (!members) {
      members = /* @__PURE__ */ new Map();
      state.messageLikes.set(messageId, members);
    }
    return members;
  }
  function messageQuestionMembers(messageId) {
    let members = state.messageQuestions.get(messageId);
    if (!members) {
      members = /* @__PURE__ */ new Map();
      state.messageQuestions.set(messageId, members);
    }
    return members;
  }
  function isMessageStruck(messageId, messageElement = null) {
    return state.struckMessages.has(messageId) || Boolean(messageElement?.classList?.contains("fairy-post-message-struck")) || Boolean(findMessageStrikeBox(messageElement, messageId));
  }
  function isMessageLikedBySelf(messageId) {
    const self = Number(window.Player?.MemberNumber) || 0;
    return Boolean(self && state.messageLikes.get(messageId)?.has(self));
  }
  function isMessageQuestionedBySelf(messageId) {
    const self = Number(window.Player?.MemberNumber) || 0;
    return Boolean(self && state.messageQuestions.get(messageId)?.has(self));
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
    const members = state.messageLikes.get(messageId);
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
    const members = state.messageQuestions.get(messageId);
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
  }
  function renderMessageQuestions(messageId, messageElement) {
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
    state.struckMessages.add(messageId);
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
    if (!window.ContextualMenu || state.contextualMenuApi) return;
    try {
      const menuApi = window.ContextualMenu.registerPlugin("fairy-post", "FairyPost");
      if (!menuApi) return;
      menuApi.registerItems("chatMessage", buildChatMessageContextMenuItems);
      state.contextualMenuApi = menuApi;
    } catch (error) {
      console.warn("[FairyPost] contextual menu registration failed", error);
    }
  }
  function cleanupMessageActions() {
    state.messageLikes.clear();
    state.messageQuestions.clear();
    state.struckMessages.clear();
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
  function onHiddenMessage(data, sender) {
    if (!state.active) return false;
    if (!data || data.Type !== "Hidden") return false;
    observePluginPeer(data, sender);
    if (shouldIgnorePluginPacket(data)) return true;
    if (data.Content === PRESENCE_CONTENT) {
      handlePresence(data, sender);
      return true;
    }
    if (data.Content === RED_PACKET_CONTENT) {
      handleRedPacketEnvelope(data, sender);
      return true;
    }
    if (data.Content === RED_PACKET_CLAIM_CONTENT) {
      handleRedPacketClaim(data, sender);
      return true;
    }
    if (data.Content === RED_PACKET_RESULT_CONTENT) {
      handleRedPacketResult(data, sender);
      return true;
    }
    if (data.Content === RED_PACKET_REJECT_CONTENT) {
      handleRedPacketReject(data, sender);
      return true;
    }
    if (data.Content === SCRATCH_CARD_CONTENT) {
      handleScratchCardEnvelope(data, sender);
      return true;
    }
    if (data.Content === SCRATCH_CARD_REQUEST_CONTENT) {
      handleScratchCardRequest(data, sender);
      return true;
    }
    if (data.Content === SCRATCH_CARD_RESULT_CONTENT) {
      handleScratchCardResult(data, sender);
      return true;
    }
    if (data.Content === SCRATCH_CARD_REJECT_CONTENT) {
      handleScratchCardReject(data, sender);
      return true;
    }
    if (data.Content === MESSAGE_LIKE_CONTENT) {
      handleMessageLikePacket(data, sender);
      return true;
    }
    if (data.Content === MESSAGE_UNLIKE_CONTENT) {
      handleMessageUnlikePacket(data, sender);
      return true;
    }
    if (data.Content === MESSAGE_QUESTION_CONTENT) {
      handleMessageQuestionPacket(data, sender);
      return true;
    }
    if (data.Content === MESSAGE_UNQUESTION_CONTENT) {
      handleMessageUnquestionPacket(data, sender);
      return true;
    }
    if (data.Content === MESSAGE_STRIKE_CONTENT) {
      handleMessageStrikePacket(data, sender);
      return true;
    }
    if (data.Content === GIFT_CONTENT) {
      handleGiftPacket(data, sender);
      return true;
    }
    if (data.Content === GIFT_ACK_CONTENT) {
      handleGiftAckPacket(data, sender);
      return true;
    }
    if (data.Content === BUBBLE_CONTENT) {
      handleBubblePacket(data, sender);
      return true;
    }
    if (data.Content === BUBBLE_SETTINGS_CONTENT) {
      handleBubbleSettingsPacket(data, sender);
      return true;
    }
    if (data.Content === REQUEST_CONTENT) {
      if (sender && window.ChatRoomData) {
        void handleChunkRequest(data, sender).catch((error) => {
          console.warn("[FairyPost] chunk request failed", error);
        });
      }
      return true;
    }
    if (data.Content !== CONTENT) return false;
    if (!sender || !window.ChatRoomData) return true;
    const entry = Array.isArray(data.Dictionary) ? data.Dictionary.find((item) => item && item.Tag === CONTENT) : null;
    const info = parseIncomingChunk(entry);
    if (info) {
      handleIncomingChunk(info, sender);
    } else if (isLegacySingleEntry(entry)) {
      handleLegacySingle(entry, sender);
    }
    return true;
  }
  function onDocumentPointerDown(event) {
    if (state.cacheModal && !state.cacheModal.hidden) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (state.shareMenu && !state.shareMenu.hidden) {
      const insideShareMenu = Boolean(
        state.shareMenu.contains(target) || state.shareLauncher?.contains(target) || target instanceof Element && target.closest("[data-v2-share]")
      );
      if (!insideShareMenu) closeShareMenu();
    }
    const drawingOpen = Boolean(state.panel && !state.panel.hidden);
    const fileOpen = Boolean(state.filePanel && !state.filePanel.hidden);
    const voiceOpen = Boolean(state.voicePanel && !state.voicePanel.hidden);
    const redPacketOpen = Boolean(state.redPacketPanel && !state.redPacketPanel.hidden);
    const scratchCardOpen = Boolean(state.scratchCardPanel && !state.scratchCardPanel.hidden);
    const emojiOpen = Boolean(state.emojiPanel && !state.emojiPanel.hidden);
    const bubbleOpen = isBubblePanelOpen();
    const giftOpen = Boolean(
      state.giftPanel && !state.giftPanel.hidden || state.receivedGiftPanel && !state.receivedGiftPanel.hidden || state.giftPicker && !state.giftPicker.hidden || state.giftConfirm && !state.giftConfirm.hidden
    );
    if (!drawingOpen && !fileOpen && !voiceOpen && !redPacketOpen && !scratchCardOpen && !giftOpen && !emojiOpen && !bubbleOpen) return;
    if (state.activeMenu) {
      const menu = getMenu(state.activeMenu);
      const button = getMenuButton(state.activeMenu);
      const insideMenu = Boolean(menu?.contains(target) || button?.contains(target));
      if (!insideMenu) closeMenus();
    }
    const insideDrawing = Boolean(
      state.panel?.contains(target) || state.launcher?.contains(target)
    );
    const insideFile = Boolean(
      state.filePanel?.contains(target) || state.fileLauncher?.contains(target) || state.cacheLauncher?.contains(target)
    );
    const insideVoice = Boolean(
      state.voicePanel?.contains(target) || state.voiceLauncher?.contains(target)
    );
    const insideRedPacket = Boolean(
      state.redPacketPanel?.contains(target) || state.redPacketLauncher?.contains(target)
    );
    const insideScratchCard = Boolean(
      state.scratchCardPanel?.contains(target) || state.scratchCardLauncher?.contains(target)
    );
    const insideV2Toolbar = Boolean(state.v2Toolbar?.contains(target));
    const insideGift = Boolean(
      isGiftUiTarget(target) || state.giftLauncher?.contains(target) || state.receivedGiftLauncher?.contains(target)
    );
    const insideEmoji = Boolean(
      state.emojiPanel?.contains(target) || state.emojiLauncher?.contains(target)
    );
    const insideShare = Boolean(
      state.shareLauncher?.contains(target) || state.shareMenu?.contains(target) || target instanceof Element && target.closest("[data-v2-share]")
    );
    const insideBubble = isBubbleUiTarget(target);
    if (insideDrawing || insideFile || insideVoice || insideRedPacket || insideScratchCard || insideV2Toolbar || insideGift || insideEmoji || insideShare || insideBubble) return;
    if (drawingOpen) closePanel();
    if (fileOpen) closeFilePanel();
    if (voiceOpen) closeVoicePanel();
    if (redPacketOpen) closeRedPacketPanel();
    if (scratchCardOpen) closeScratchCardPanel();
    if (giftOpen) closeGiftUi();
    if (emojiOpen) closeEmojiPanel();
    if (bubbleOpen) closeBubbleUi();
  }
  function onDocumentKeyDown(event) {
    if (event.key !== "Escape") return;
    if (state.shareMenu && !state.shareMenu.hidden) {
      closeShareMenu();
      return;
    }
    if (state.giftConfirm && !state.giftConfirm.hidden) {
      closeGiftConfirm();
      return;
    }
    if (state.giftPicker && !state.giftPicker.hidden) {
      closeGiftPicker();
      return;
    }
    if (state.giftPanel && !state.giftPanel.hidden) {
      closeGiftPanel();
      return;
    }
    if (state.receivedGiftPanel && !state.receivedGiftPanel.hidden) {
      closeReceivedGiftPanel();
      return;
    }
    if (state.emojiPanel && !state.emojiPanel.hidden) {
      closeEmojiPanel();
      return;
    }
    if (isBubblePanelOpen()) {
      closeBubbleUi();
      return;
    }
    if (state.cacheModal && !state.cacheModal.hidden) {
      closeCacheModal();
      return;
    }
    if (state.voicePanel && !state.voicePanel.hidden) {
      closeVoicePanel();
      return;
    }
    if (state.redPacketPanel && !state.redPacketPanel.hidden) {
      closeRedPacketPanel();
      return;
    }
    if (state.scratchCardPanel && !state.scratchCardPanel.hidden) {
      closeScratchCardPanel();
      return;
    }
    if (state.filePanel && !state.filePanel.hidden) {
      closeFilePanel();
      return;
    }
    if (!state.panel || state.panel.hidden) return;
    if (state.textPlacement) {
      cancelTextPlacement();
      return;
    }
    if (state.placement) {
      cancelImagePlacement();
      return;
    }
    if (state.activeMenu) {
      closeMenus();
      return;
    }
    closePanel();
  }
  function onWindowResize() {
    closeMenus();
    closeShareMenu();
    ensureLauncher();
    if (state.panel && !state.panel.hidden) positionPanel();
    if (state.filePanel && !state.filePanel.hidden) positionFilePanel();
    if (state.voicePanel && !state.voicePanel.hidden) positionVoicePanel();
    if (state.redPacketPanel && !state.redPacketPanel.hidden) positionRedPacketPanel();
    if (state.scratchCardPanel && !state.scratchCardPanel.hidden) positionScratchCardPanel();
    positionEmojiPanel();
    positionBubblePanelUi();
    if (state.textPlacement) updateTextOverlayGeometry(state.textPlacement);
  }
  function uiTick() {
    if (!state.active) return;
    const now = Date.now();
    if (now - state.lastTick < 200) return;
    state.lastTick = now;
    const wrapper = document.getElementById("chat-room-wrapper");
    const chatDiv = document.getElementById("chat-room-div");
    if (!wrapper || wrapper.hasAttribute("hidden") || !chatDiv || chatDiv.hasAttribute("hidden")) {
      if (state.uiMode === "floating") return;
      closePanel();
      closeFilePanel();
      closeVoicePanel();
      closeRedPacketPanel();
      closeScratchCardPanel();
      closeCacheModal();
      closeGiftUi();
      closeEmojiPanel();
      closeBubbleUi();
      if (state.v2Toolbar) state.v2Toolbar.hidden = true;
      for (const button of [state.toggleLauncher, state.emojiLauncher, state.bubbleLauncher, state.launcher, state.fileLauncher, state.voiceLauncher, state.redPacketLauncher, state.scratchCardLauncher, state.cacheLauncher, state.giftLauncher, state.receivedGiftLauncher, state.shareLauncher, state.uiSwitchLauncher]) {
        if (button) {
          button.style.display = "none";
          button.style.visibility = "hidden";
        }
      }
      return;
    }
    ensureLauncher();
    if (state.panel && !state.panel.hidden) positionPanel();
    if (state.filePanel && !state.filePanel.hidden) positionFilePanel();
    if (state.voicePanel && !state.voicePanel.hidden) positionVoicePanel();
    if (state.redPacketPanel && !state.redPacketPanel.hidden) {
      positionRedPacketPanel();
      updateRedPacketPanel();
    }
    if (state.scratchCardPanel && !state.scratchCardPanel.hidden) {
      positionScratchCardPanel();
      updateScratchCardPanel();
    }
    updateV2ToolbarState();
    updateGiftBadge();
    positionGiftPanels();
    positionEmojiPanel();
    positionBubblePanelUi();
  }
  function clearTransferState() {
    for (const transfer of state.incomingTransfers.values()) {
      clearTimeout(transfer.timeout);
      clearTimeout(transfer.cleanupTimer);
      transfer.failureCard?.remove();
    }
    state.incomingTransfers.clear();
    state.outgoingTransfers.clear();
    state.completedTransfers.clear();
  }
  function cleanup() {
    state.active = false;
    if (state.sizeMeterTimer) {
      clearTimeout(state.sizeMeterTimer);
      state.sizeMeterTimer = null;
    }
    clearTransferState();
    try {
      state.mod?.unload?.();
    } catch (error) {
      console.warn("[FairyPost] mod unload failed", error);
    }
    state.mod = null;
    cleanupPeerPresence();
    state.contextualMenuApi?.unload();
    state.contextualMenuApi = null;
    cleanupMessageActions();
    closePanel();
    closeFilePanel();
    cleanupVoicePanel();
    cleanupRedPacketPanel();
    cleanupRedPackets();
    cleanupScratchCardPanel();
    cleanupScratchCards();
    closeCacheModal();
    cleanupGiftUi();
    cleanupEmojiPanel();
    cleanupBubbleUi();
    clearTimeout(shareToastTimer);
    shareToastTimer = null;
    document.getElementById("fairy-post-share-toast")?.remove();
    state.shareMenu?.remove();
    state.shareMenu = null;
    state.mediaCards.clear();
    state.cacheModal?.remove();
    state.cacheModal = null;
    state.panel?.remove();
    state.panel = null;
    state.filePanel?.remove();
    state.filePanel = null;
    state.fileInput = null;
    state.fileSelection = null;
    state.fileLoading = false;
    state.canvas = null;
    state.ctx = null;
    state.stage = null;
    state.stageCtx = null;
    state.imageInput = null;
    state.sendBtn = null;
    state.undoBtn = null;
    state.history.length = 0;
    state.resizing = null;
    removeLauncher();
    state.style?.remove();
    state.style = null;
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
      Promise.resolve(result).then(() => ensureLauncher()).catch(() => {
      });
      return result;
    });
    hook("ChatRoomRun", 10, (args, next) => {
      const result = next(args);
      uiTick();
      return result;
    });
    hook("ChatRoomUnload", 10, (args, next) => {
      if (state.uiMode === "embedded") {
        closePanel();
        closeFilePanel();
        closeVoicePanel();
        cleanupVoicePanel();
        closeRedPacketPanel();
        cleanupRedPacketPanel();
        closeScratchCardPanel();
        cleanupScratchCardPanel();
        closeCacheModal();
        closeGiftUi();
        closeEmojiPanel();
        closeBubbleUi();
        removeLauncher();
      }
      clearTransferState();
      return next(args);
    });
    hook("ChatRoomLeave", 5, (args, next) => {
      closePanel();
      closeFilePanel();
      closeVoicePanel();
      cleanupVoicePanel();
      closeRedPacketPanel();
      cleanupRedPacketPanel();
      cleanupRedPackets();
      closeScratchCardPanel();
      cleanupScratchCardPanel();
      cleanupScratchCards();
      cleanupMessageActions();
      closeCacheModal();
      cleanupGiftUi({ preserveReceived: true });
      cleanupEmojiPanel();
      cleanupBubbleUi();
      closeShareMenu();
      removeLauncher();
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
    injectStyle();
    installHooks(api);
    setGiftPanelCloseOthers(closeOtherPanelsForGift2);
    setBubblePanelCloseOthers(closeOtherPanelsForBubble2);
    try {
      registerMessageHandler();
    } catch (error) {
      console.error("[FairyPost] message handler registration failed", error);
    }
    installMessageContextMenu();
    state.docPointerHandler = onDocumentPointerDown;
    state.keyHandler = onDocumentKeyDown;
    state.focusHandler = onDocumentFocusIn;
    state.resizeHandler = onWindowResize;
    document.addEventListener("pointerdown", state.docPointerHandler, true);
    document.addEventListener("keydown", state.keyHandler, true);
    document.addEventListener("focusin", state.focusHandler, true);
    window.addEventListener("resize", state.resizeHandler);
    window.addEventListener("beforeunload", cleanup, { once: true });
    setTimeout(ensureLauncher, 0);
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
    open: openPanel,
    close: closePanel,
    clear: resetCanvas,
    send: sendDoodle,
    destroy: cleanup,
    state: () => ({
      version: MOD_VERSION,
      inRoom: Boolean(window.ChatRoomData),
      open: Boolean(state.panel && !state.panel.hidden),
      boardW: state.boardW,
      boardH: state.boardH,
      dirty: state.dirty,
      sending: state.sending,
      imageLoading: state.imageLoading,
      textSize: state.textSize,
      texting: Boolean(state.textPlacement),
      textStage: state.textPlacement?.stage ?? null,
      placementStage: state.placement?.stage ?? null,
      fileOpen: Boolean(state.filePanel && !state.filePanel.hidden),
      fileSelected: Boolean(state.fileSelection),
      fileSize: state.fileSelection?.size ?? 0,
      mediaCards: state.mediaCards.size,
      cacheOpen: Boolean(state.cacheModal && !state.cacheModal.hidden),
      peers: state.presence.size,
      peerIcons: state.iconRects.length,
      incomingTransfers: state.incomingTransfers.size,
      outgoingTransfers: state.outgoingTransfers.size,
      registered: Boolean(state.mod)
    })
  };
  function startApp() {
    void boot();
  }

  // src/main.js
  startApp();
})();
