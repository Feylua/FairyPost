export const MOD_NAME = "FairyPost";
export const MOD_FULL_NAME = "Fairy Post";
export const MOD_VERSION = "1.6.10";
export const USE_V2_UI = true;
export const V2_TOOLBAR_ID = "fairy-post-v2-toolbar";

export const PROTO = 1;
export const CONTENT = "FairyPost";
export const REQUEST_CONTENT = "FairyPostRequest";
export const RED_PACKET_CONTENT = "FairyPostRedPacket";
export const RED_PACKET_CLAIM_CONTENT = "FairyPostRedPacketClaim";
export const RED_PACKET_RESULT_CONTENT = "FairyPostRedPacketResult";
export const RED_PACKET_REJECT_CONTENT = "FairyPostRedPacketReject";
export const SCRATCH_CARD_CONTENT = "FairyPostScratchCard";
export const SCRATCH_CARD_REQUEST_CONTENT = "FairyPostScratchCardRequest";
export const SCRATCH_CARD_RESULT_CONTENT = "FairyPostScratchCardResult";
export const SCRATCH_CARD_REJECT_CONTENT = "FairyPostScratchCardReject";
export const MESSAGE_LIKE_CONTENT = "FairyPostMessageLike";
export const MESSAGE_UNLIKE_CONTENT = "FairyPostMessageUnlike";
export const MESSAGE_QUESTION_CONTENT = "FairyPostMessageQuestion";
export const MESSAGE_UNQUESTION_CONTENT = "FairyPostMessageUnquestion";
export const MESSAGE_STRIKE_CONTENT = "FairyPostMessageStrike";
export const GIFT_CONTENT = "FairyPostGift";
export const GIFT_ACK_CONTENT = "FairyPostGiftAck";
export const GIFT_BEEP_TYPE = "FairyPostGiftBeep";
export const GIFT_ACK_BEEP_TYPE = "FairyPostGiftAckBeep";
export const GIFT_DELIVERY_TIMEOUT_MS = 10_000;
export const GIFT_BEEP_CHUNK_CHARS = 800;
export const GIFT_BEEP_MESSAGE_LIMIT = 1_000;
export const GIFT_BEEP_BURST = 20;
export const GIFT_BEEP_BURST_PAUSE_MS = 1_100;
export const GIFT_BEEP_QUERY_TIMEOUT_MS = 5_000;
export const GIFT_BEEP_RECEIVE_TIMEOUT_MS = 120_000;
export const MAX_GIFT_BEEP_CHUNKS = 2_000;
export const ACTION_PLACEHOLDER = "Beep";
export const MAX_RED_PACKET_COUNT = 20;
export const MAX_SCRATCH_CARD_ROWS = 8;
export const MAX_SCRATCH_CARD_TEXT_LENGTH = 20;
export const MAX_SCRATCH_CARD_COUNT = 99;
export const GIFT_RETENTION_MS = 2 * 60 * 1000;
export const MAX_GIFT_B64_CHARS = 900 * 1024;
export const MAX_RECEIVED_GIFTS = 50;

export const MAX_BOARD_W = 600;
export const MAX_BOARD_H = 360;
export const MIN_BOARD_W = 64;
export const MIN_BOARD_H = 64;
export const DEFAULT_BOARD_W = MAX_BOARD_W;
export const DEFAULT_BOARD_H = MAX_BOARD_H;
export const DEFAULT_BRUSH_WIDTH = 3;
export const DEFAULT_BRUSH_COLOR = "#000000";

export const BRUSH_SIZES = [1, 2, 3, 4, 5];
export const TEXT_SIZES = [8, 16, 24, 36, 48];
export const DEFAULT_TEXT_SIZE = 24;
export const TEXT_PAD = 6;
export const BRUSH_COLORS = [
	{ name: "黑", value: "#000000" },
	{ name: "白", value: "#ffffff" },
	{ name: "红", value: "#e53935" },
	{ name: "橙", value: "#fb8c00" },
	{ name: "黄", value: "#fdd835" },
	{ name: "绿", value: "#43a047" },
	{ name: "青", value: "#00acc1" },
	{ name: "蓝", value: "#1e88e5" },
	{ name: "紫", value: "#8e24aa" },
	{ name: "粉", value: "#ec407a" },
	{ name: "棕", value: "#795548" },
	{ name: "灰", value: "#757575" },
];
export const TOOL_DEFS = [
	{ id: "brush", name: "画笔" },
	{ id: "line", name: "直线" },
	{ id: "ellipse", name: "椭圆" },
	{ id: "rect", name: "矩形" },
	{ id: "bucket", name: "油漆桶" },
	{ id: "text", name: "文字" },
];

export const MAX_B64_CHARS = 960 * 1024;
export const MAX_PNG_BYTES = Math.floor(MAX_B64_CHARS * 3 / 4);
export const MAX_FILE_BYTES = 1024 * 1024;
export const MAX_FILE_B64_CHARS = Math.ceil(MAX_FILE_BYTES / 3) * 4;
export const MAX_VOICE_BYTES = 1024 * 1024;
export const MAX_VOICE_B64_CHARS = Math.ceil(MAX_VOICE_BYTES / 3) * 4;
export const SINGLE_B64_LIMIT = 150 * 1024;
export const CHUNK_B64_CHARS = 120 * 1024;
export const MAX_CHUNKS = Math.ceil(MAX_FILE_B64_CHARS / CHUNK_B64_CHARS);
export const MAX_DECLARED_CHUNKS = 50;
export const MAX_INCOMING_TRANSFERS = 16;
export const TRANSFER_TIMEOUT_MS = 10000;
export const TRANSFER_RETENTION_MS = 5 * 60 * 1000;
export const CHUNK_SEND_INTERVAL_MS = 120;
export const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

export const MAX_IMAGE_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 30_000_000;
export const EMOJI_IMAGE_MIMES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"];
export const EMOJI_MAX_BYTES = 120 * 1024;
export const EMOJI_MAX_B64_CHARS = Math.ceil(EMOJI_MAX_BYTES / 3) * 4;
export const EMOJI_TOO_LARGE_NOTICE = "图片过大，无法发送";
export const IMAGE_FILE_ACCEPT = EMOJI_IMAGE_MIMES.join(",");
export const STAGE_PAD = 8;
export const HANDLE_RADIUS = 16;
export const CROP_MIN_SIZE = 20;
export const MAX_CROP_DIMENSION = 4096;

export const TOGGLE_LAUNCHER_ID = "fairy-post-toggle-launcher";
export const LAUNCHER_ID = "fairy-post-launcher";
export const EMOJI_LAUNCHER_ID = "fairy-post-emoji-launcher";
export const BUBBLE_LAUNCHER_ID = "fairy-post-bubble-launcher";
export const FILE_LAUNCHER_ID = "fairy-post-file-launcher";
export const VOICE_LAUNCHER_ID = "fairy-post-voice-launcher";
export const RED_PACKET_LAUNCHER_ID = "fairy-post-redpacket-launcher";
export const SCRATCH_CARD_LAUNCHER_ID = "fairy-post-scratchcard-launcher";
export const UI_SWITCH_LAUNCHER_ID = "fairy-post-ui-switch-launcher";
export const GIFT_LAUNCHER_ID = "fairy-post-gift-launcher";
export const RECEIVED_GIFT_LAUNCHER_ID = "fairy-post-received-gift-launcher";
export const SHARE_LAUNCHER_ID = "fairy-post-share-launcher";
export const SHARE_MENU_ID = "fairy-post-share-menu";
export const SHARE_GITHUB_TEXT = "https://github.com/Feylua/FairyPost";
export const SHARE_TAMPERMONKEY_TEXT = "FairyPost安装链接(Tampermonkey): https://www.tampermonkey.net/script_installation.php#url=https://raw.githubusercontent.com/Feylua/FairyPost/main/FairyPost-Loader.user.js";
export const SHARE_USERSCRIPTS_TEXT = "https://raw.githubusercontent.com/Feylua/FairyPost/main/FairyPost-Loader.user.js";
export const CACHE_LAUNCHER_ID = "fairy-post-cache-launcher";
export const MORE_BUTTON_ID = "fairy-post-more-button";
export const MORE_MENU_ID = "fairy-post-more-menu";
export const MORE_LAUNCHER_ID = "fairy-post-more-launcher";
export const RED_PACKET_PANEL_ID = "fairy-post-redpacket-panel";
export const RED_PACKET_TOTAL_ID = "fairy-post-redpacket-total";
export const RED_PACKET_COUNT_ID = "fairy-post-redpacket-count";
export const RED_PACKET_SEND_ID = "fairy-post-redpacket-send";
export const RED_PACKET_STATUS_ID = "fairy-post-redpacket-status";
export const SCRATCH_CARD_PANEL_ID = "fairy-post-scratchcard-panel";
export const SCRATCH_CARD_ROWS_ID = "fairy-post-scratchcard-rows";
export const SCRATCH_CARD_MODE_ID = "fairy-post-scratchcard-mode";
export const SCRATCH_CARD_SEND_ID = "fairy-post-scratchcard-send";
export const SCRATCH_CARD_STATUS_ID = "fairy-post-scratchcard-status";
export const CACHE_MODAL_ID = "fairy-post-cache-modal";
export const EMOJI_PANEL_ID = "fairy-post-emoji-panel";
export const EMOJI_LOCAL_BUTTON_ID = "fairy-post-emoji-local";
export const EMOJI_LOCAL_INPUT_ID = "fairy-post-emoji-local-input";
export const EMOJI_LOCAL_STATUS_ID = "fairy-post-emoji-local-status";
export const BUBBLE_PANEL_ID = "fairy-post-bubble-panel";
export const BUBBLE_SIZE_LIMIT = 120 * 1024;
export const BUBBLE_CONTENT = "FairyPostBubble";
export const BUBBLE_SETTINGS_CONTENT = "FairyPostBubbleSettings";
export const EMOJI_GRID_ID = "fairy-post-emoji-grid";
export const EMOJI_STATUS_ID = "fairy-post-emoji-status";
export const GIFT_PANEL_ID = "fairy-post-gift-panel";
export const RECEIVED_GIFT_PANEL_ID = "fairy-post-received-gift-panel";
export const GIFT_PICKER_ID = "fairy-post-gift-picker";
export const GIFT_CONFIRM_ID = "fairy-post-gift-confirm";
export const GIFT_BADGE_ID = "fairy-post-received-gift-badge";
export const GIFT_BADGE_FLOATING_ID = "fairy-post-received-gift-badge-floating";
export const VOICE_PANEL_ID = "fairy-post-voice-panel";
export const VOICE_PREVIEW_ID = "fairy-post-voice-preview";
export const VOICE_AUDIO_ID = "fairy-post-voice-audio";
export const VOICE_TIME_ID = "fairy-post-voice-time";
export const VOICE_RECORD_ID = "fairy-post-voice-record";
export const VOICE_CLEAR_ID = "fairy-post-voice-clear";
export const VOICE_SEND_ID = "fairy-post-voice-send";
export const VOICE_STATUS_ID = "fairy-post-voice-status";
export const PANEL_ID = "fairy-post-panel";
export const FILE_PANEL_ID = "fairy-post-file-panel";
export const FILE_INPUT_ID = "fairy-post-file-input";
export const FILE_NAME_ID = "fairy-post-file-name";
export const FILE_META_ID = "fairy-post-file-meta";
export const FILE_STATUS_ID = "fairy-post-file-status";
export const FILE_SIZE_METER_ID = "fairy-post-file-size-meter";
export const FILE_SIZE_FILL_ID = "fairy-post-file-size-fill";
export const FILE_SIZE_TEXT_ID = "fairy-post-file-size-text";
export const FILE_SEND_ID = "fairy-post-file-send";
export const FILE_CLEAR_ID = "fairy-post-file-clear";
export const FILE_SELECT_ID = "fairy-post-file-select";
export const STYLE_ID = "fairy-post-style";
export const BOARD_ID = "fairy-post-board";
export const CANVAS_ID = "fairy-post-canvas";
export const STAGE_ID = "fairy-post-stage";
export const RESIZE_HANDLE_ID = "fairy-post-resize-handle";
export const TEXT_OVERLAY_ID = "fairy-post-text-overlay";
export const TEXT_CONTENT_ID = "fairy-post-text-content";
export const TEXT_DRAG_ID = "fairy-post-text-drag";
export const TEXT_ROTATE_ID = "fairy-post-text-rotate";
export const TOOLBAR_ID = "fairy-post-toolbar";
export const PLACEMENT_BAR_ID = "fairy-post-placement-bar";
export const IMAGE_INPUT_ID = "fairy-post-image-input";
export const IMAGE_URL_ID = "fairy-post-image-url";
export const IMAGE_URL_LOAD_ID = "fairy-post-image-url-load";
export const SIZE_METER_ID = "fairy-post-size-meter";
export const SIZE_TRACK_ID = "fairy-post-size-track";
export const SIZE_FILL_ID = "fairy-post-size-fill";
export const SIZE_TEXT_ID = "fairy-post-size-text";
export const STATUS_ID = "fairy-post-status";
export const UNDO_ID = "fairy-post-undo";
export const SEND_ID = "fairy-post-send";
