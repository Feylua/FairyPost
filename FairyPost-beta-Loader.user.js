// ==UserScript==
// @name         FairyPost-beta (Loader)
// @namespace    fairy-post-loader
// @version      1.6.10
// @description  动态加载 GitHub 上最新的 FairyPost beta版构建
// @author       Feylua
// @match        https://*.bondageprojects.elementfx.com/R*/*
// @match        https://*.bondage-europe.com/R*/*
// @match        https://*.bondageeurope.com/R*/*
// @match        https://*.bondageprojects.com/R*/*
// @match        https://*.bondage-asia.com/club/R*
// @match        http://localhost:*/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
	"use strict";

	const REPO = "Feylua/FairyPost";
	const BRANCH = "beta";
	const PLUGIN_PATH = "dist/FairyPost.user.js";

	const CDNS = [
		(path) => `https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/${path}`,
		(path) => `https://fastly.jsdelivr.net/gh/${REPO}@${BRANCH}/${path}`,
		(path) => `https://cdn.statically.io/gh/${REPO}/${BRANCH}/${path}`,
		(path) => `https://raw.githack.com/${REPO}/${BRANCH}/${path}`,
		(path) => `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${path}`,
	];

	const FLAG = "__FAIRY_POST_LOADER_STARTED__";
	if (window[FLAG]) return;
	window[FLAG] = true;

	const urls = CDNS.map((makeUrl) => makeUrl(PLUGIN_PATH));
	let index = 0;

	function loadNext() {
		if (index >= urls.length) {
			console.warn(
				"[FairyPost Loader] 所有下载地址均失败。请确认仓库公开、分支为 " +
				BRANCH + "，并且存在 " + PLUGIN_PATH + "。",
			);
			return;
		}

		const url = urls[index++];
		const separator = url.includes("?") ? "&" : "?";
		const cacheBusted = url + separator + "_=" + Date.now();
		const script = document.createElement("script");
		script.async = true;
		script.dataset.fairyPostLoader = "1";
		script.src = cacheBusted;

		script.onload = () => {
			console.info("[FairyPost Loader] loaded:", url);
			script.remove();
		};
		script.onerror = () => {
			console.warn("[FairyPost Loader] failed, trying next:", url);
			script.remove();
			loadNext();
		};

		const parent = document.head || document.documentElement;
		if (!parent) {
			setTimeout(() => {
				index--;
				loadNext();
			}, 10);
			return;
		}
		parent.appendChild(script);
	}

	loadNext();
})();
