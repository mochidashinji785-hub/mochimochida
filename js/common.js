const siteBackgroundPalettes = [
    { background: "#ff42a4", pattern: "#ffd1e7", accent: "#c90072" },
    { background: "#ffd400", pattern: "#FFEDB3", accent: "#f0ec78" }
];
const siteBackground = document.getElementById("bg");

if (siteBackground && document.body.classList.contains("not-found-page")) {
    const tileSize = 160;
    const dotOffset = Math.random() < 0.5 ? 0 : tileSize / 2;
    const pickDotPosition = (size) => {
        const maxPosition = Math.max(0, size - 10 - dotOffset);
        const positionCount = Math.floor(maxPosition / tileSize) + 1;
        return dotOffset + Math.floor(Math.random() * positionCount) * tileSize;
    };

    const placeHeart = () => {
        siteBackground.style.setProperty("--heart-x", `${pickDotPosition(siteBackground.clientWidth)}px`);
        siteBackground.style.setProperty("--heart-y", `${pickDotPosition(siteBackground.clientHeight)}px`);
    };

    placeHeart();
    window.addEventListener("resize", placeHeart);
}

if (siteBackground && !document.body.classList.contains("not-found-page")) {
    const paletteStorageKey = "mochimochida-site-palette";
    const navigationEntry = performance.getEntriesByType("navigation")[0];
    const navigationType = navigationEntry ? navigationEntry.type : "navigate";
    let storedPaletteIndex = null;

    if (navigationType !== "reload") {
        const storedIndex = sessionStorage.getItem(paletteStorageKey);
        if (storedIndex !== null) {
            storedPaletteIndex = Number(storedIndex);
        }
    }

    let paletteIndex = Number.isInteger(storedPaletteIndex)
        && storedPaletteIndex >= 0
        && storedPaletteIndex < siteBackgroundPalettes.length
        ? storedPaletteIndex
        : Math.floor(Math.random() * siteBackgroundPalettes.length);

    sessionStorage.setItem(paletteStorageKey, String(paletteIndex));
    const palette = siteBackgroundPalettes[paletteIndex];
    const lineSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><path d="M0 0L160 160M0 160L160 0" fill="none" stroke="${palette.pattern}" stroke-width="1" stroke-dasharray="0.1 5.0426" stroke-linecap="round"/></svg>`;

    siteBackground.style.setProperty("--background-color", palette.background);
    siteBackground.style.setProperty("--pattern-color", palette.pattern);
    siteBackground.style.setProperty("--accent-color", palette.accent);
    document.documentElement.style.setProperty("--accent-color", palette.accent);
    siteBackground.style.setProperty(
        "--diagonal-pattern",
        `url("data:image/svg+xml,${encodeURIComponent(lineSvg)}")`
    );
}

function setupModalScrollbars() {
    const scrollAreas = document.querySelectorAll(".text-modal, .modal-text-content");
    const updateScrollbars = [];

    scrollAreas.forEach((scrollArea) => {
        const modal = scrollArea.closest(".text-modal") || scrollArea;
        const indicator = document.createElement("div");
        const thumb = document.createElement("div");
        let hideTimer;
        let dragState;

        indicator.className = "modal-scrollbar-indicator";
        indicator.setAttribute("aria-hidden", "true");
        thumb.className = "modal-scrollbar-thumb";
        indicator.appendChild(thumb);
        modal.appendChild(indicator);

        const updateScrollbar = () => {
            const bounds = scrollArea.getBoundingClientRect();
            const scrollRange = scrollArea.scrollHeight - scrollArea.clientHeight;
            const trackHeight = bounds.height - 8;

            if (scrollRange <= 0 || trackHeight <= 0 || bounds.width <= 0 || bounds.height <= 0) {
                indicator.classList.remove("is-visible");
                return null;
            }

            const thumbHeight = Math.min(
                trackHeight,
                Math.max(24, trackHeight * scrollArea.clientHeight / scrollArea.scrollHeight)
            );
            const thumbTravel = trackHeight - thumbHeight;
            const scrollProgress = Math.min(1, Math.max(0, scrollArea.scrollTop / scrollRange));

            indicator.style.top = `${bounds.top + 4}px`;
            indicator.style.left = `${bounds.right - 8}px`;
            indicator.style.height = `${trackHeight}px`;
            thumb.style.height = `${thumbHeight}px`;
            thumb.style.transform = `translateY(${thumbTravel * scrollProgress}px)`;

            return { bounds, scrollRange, thumbHeight, thumbTravel };
        };

        const showScrollbar = () => {
            if (!updateScrollbar()) return;

            indicator.classList.add("is-visible");
            window.clearTimeout(hideTimer);
            hideTimer = window.setTimeout(() => {
                indicator.classList.remove("is-visible");
            }, 1000);
        };

        scrollArea.addEventListener("scroll", showScrollbar, { passive: true });

        indicator.addEventListener("pointerdown", (event) => {
            if (event.target === thumb) return;

            const geometry = updateScrollbar();
            if (!geometry || geometry.thumbTravel <= 0) return;

            const position = event.clientY - geometry.bounds.top - 4;
            const progress = (position - geometry.thumbHeight / 2) / geometry.thumbTravel;
            scrollArea.scrollTop = Math.min(1, Math.max(0, progress)) * geometry.scrollRange;
            showScrollbar();
        });

        thumb.addEventListener("pointerdown", (event) => {
            const geometry = updateScrollbar();
            if (!geometry || geometry.thumbTravel <= 0) return;

            event.preventDefault();
            event.stopPropagation();
            dragState = {
                pointerId: event.pointerId,
                startY: event.clientY,
                startScrollTop: scrollArea.scrollTop,
                geometry
            };
            thumb.setPointerCapture(event.pointerId);
            showScrollbar();
        });

        thumb.addEventListener("pointermove", (event) => {
            if (!dragState || event.pointerId !== dragState.pointerId) return;

            const scrollDelta =
                (event.clientY - dragState.startY) *
                dragState.geometry.scrollRange /
                dragState.geometry.thumbTravel;
            scrollArea.scrollTop = dragState.startScrollTop + scrollDelta;
            showScrollbar();
        });

        const stopDragging = (event) => {
            if (dragState && event.pointerId === dragState.pointerId) {
                dragState = null;
            }
        };
        thumb.addEventListener("pointerup", stopDragging);
        thumb.addEventListener("pointercancel", stopDragging);

        modal.addEventListener("close", () => {
            indicator.classList.remove("is-visible");
            window.clearTimeout(hideTimer);
        });
        updateScrollbars.push(updateScrollbar);
    });

    window.addEventListener("resize", () => updateScrollbars.forEach((update) => update()));
}

const draggableImageMessages = {
    default: [
        "ごゆっくりどうぞ。",
        "そんな日もある。",
        "……ねんむい。",
        "おばけちゃんはどこにでもいます。"
    ]
};

function setupPageGifPlacement() {
    let image = document.querySelector("#page-gif");
    if (!image) {
        const commonScript = Array.from(document.scripts)
            .find((script) => script.src && new URL(script.src).pathname.endsWith("/common.js"));
        if (!commonScript) {
            console.error("共通スクリプトのURLを特定できないため、おばけちゃんを表示できません。");
            return;
        }

        image = document.createElement("img");
        image.id = "page-gif";
        image.src = new URL("../image/obake.GIF", commonScript.src).href;
        image.alt = "";
        image.setAttribute("aria-hidden", "true");
        document.documentElement.appendChild(image);
    }

    if (image.dataset.placementReady === "true") return;
    image.dataset.placementReady = "true";

    const placeImage = () => {
        const bounds = image.getBoundingClientRect();
        const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
        const maxLeft = Math.max(0, viewportWidth - bounds.width);
        const maxTop = Math.max(0, window.innerHeight - bounds.height);
        image.style.left = `${window.scrollX + Math.random() * maxLeft}px`;
        image.style.top = `${window.scrollY + Math.random() * maxTop}px`;
        image.style.visibility = "visible";
    };

    if (image.complete) {
        placeImage();
    } else {
        image.addEventListener("load", placeImage, { once: true });
        image.addEventListener("error", () => {
            image.style.visibility = "hidden";
        }, { once: true });
    }
}

function setupDraggableImages() {
    document.querySelectorAll("#page-gif").forEach((image) => {
        if (image.dataset.dragReady === "true") return;

        if (!image.complete) {
            image.addEventListener("load", setupDraggableImages, { once: true });
            image.addEventListener("error", () => {
                image.style.visibility = "hidden";
            }, { once: true });
            return;
        }

        if (image.naturalWidth === 0) {
            image.style.visibility = "hidden";
            return;
        }

        image.dataset.dragReady = "true";
        image.draggable = false;
        image.style.pointerEvents = "auto";
        image.style.cursor = "grab";
        image.style.touchAction = "none";
        image.style.userSelect = "none";
        image.style.webkitUserDrag = "none";

        let dragState;
        let bubbleTimer;
        const bubble = document.createElement("span");
        bubble.className = "gif-bubble";
        bubble.hidden = true;
        bubble.setAttribute("role", "status");
        bubble.setAttribute("aria-live", "polite");
        document.documentElement.appendChild(bubble);

        const showBubble = () => {
            const imageBounds = image.getBoundingClientRect();
            const messages = draggableImageMessages[image.dataset.bubbleGroup]
                || draggableImageMessages.default;
            bubble.textContent = messages[Math.floor(Math.random() * messages.length)];
            bubble.hidden = false;
            bubble.classList.remove("is-below");

            const bubbleBounds = bubble.getBoundingClientRect();
            const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
            const centerX = Math.min(
                viewportWidth - bubbleBounds.width / 2 - 8,
                Math.max(bubbleBounds.width / 2 + 8, imageBounds.left + imageBounds.width / 2)
            );
            const bubbleLeft = centerX - bubbleBounds.width / 2;
            const tailX = Math.min(
                bubbleBounds.width - 10,
                Math.max(10, imageBounds.left + imageBounds.width / 2 - bubbleLeft)
            );
            bubble.style.setProperty("--tail-x", `${tailX}px`);
            bubble.style.left = `${window.scrollX + centerX}px`;

            if (imageBounds.top < bubbleBounds.height + 16) {
                bubble.classList.add("is-below");
                bubble.style.top = `${window.scrollY + imageBounds.bottom + 21}px`;
            } else {
                bubble.style.top = `${window.scrollY + imageBounds.top - 20}px`;
            }

            window.clearTimeout(bubbleTimer);
            bubbleTimer = window.setTimeout(() => {
                bubble.hidden = true;
            }, 2500);
        };

        const hideBubble = () => {
            bubble.hidden = true;
            window.clearTimeout(bubbleTimer);
        };

        image.addEventListener("pointerdown", (event) => {
            if (event.button !== 0) return;

            event.preventDefault();
            const bounds = image.getBoundingClientRect();
            dragState = {
                pointerId: event.pointerId,
                startX: event.pageX,
                startY: event.pageY,
                left: bounds.left + window.scrollX,
                top: bounds.top + window.scrollY,
                moved: false,
                maxLeft: Math.max(0, document.documentElement.clientWidth - bounds.width),
                maxTop: Math.max(
                    window.innerHeight,
                    document.documentElement.scrollHeight,
                    document.body.scrollHeight
                ) - bounds.height
            };
            image.style.cursor = "grabbing";
            image.setPointerCapture(event.pointerId);
        });

        image.addEventListener("pointermove", (event) => {
            if (!dragState || event.pointerId !== dragState.pointerId) return;

            const deltaX = event.pageX - dragState.startX;
            const deltaY = event.pageY - dragState.startY;
            if (!dragState.moved && Math.hypot(deltaX, deltaY) < 4) return;

            dragState.moved = true;
            hideBubble();
            const left = dragState.left + deltaX;
            const top = dragState.top + deltaY;
            image.style.left = `${Math.min(dragState.maxLeft, Math.max(0, left))}px`;
            image.style.top = `${Math.min(dragState.maxTop, Math.max(0, top))}px`;
        });

        const stopDragging = (event, showBubbleOnClick) => {
            if (!dragState || event.pointerId !== dragState.pointerId) return;

            const wasClick = !dragState.moved;
            dragState = null;
            image.style.cursor = "grab";
            if (showBubbleOnClick && wasClick) showBubble();
        };
        image.addEventListener("pointerup", (event) => stopDragging(event, true));
        image.addEventListener("pointercancel", (event) => stopDragging(event, false));
        image.addEventListener("dragstart", (event) => event.preventDefault());
    });
}

async function init() {
    setupModalScrollbars();
    setupPageGifPlacement();
    setupDraggableImages();

    const siteTitle = document.querySelector("header h1");
    if (siteTitle && Math.random() < 0.0001) {
        siteTitle.textContent = "Our Observation Point";
    }

    const header = document.querySelector("header");
    if (header && !header.querySelector(".header-day")) {
        const dayText = document.createElement("p");
        dayText.className = "header-day";
        const fixedDayText = [
            "ハッピー日曜日！",
            "月曜日だぁ、働け",
            "火曜日、休日はまだ遠い",
            "有休取るなら水曜日派",
            "木曜日って微妙",
            "金曜日だっ",
            "明日もお休み土曜日ウェイ"
        ];
        dayText.textContent = fixedDayText[new Date().getDay()];
        header.prepend(dayText);

        if (siteTitle) {
            const titleRow = document.createElement("div");
            titleRow.className = "header-title-row";
            header.insertBefore(titleRow, dayText);
            titleRow.appendChild(siteTitle);
            titleRow.appendChild(dayText);
        }
    }

    document.addEventListener("click", function (e) {
        const menu = document.querySelector(".library-menu");

        if (menu && !menu.contains(e.target)) {
            menu.removeAttribute("open");
        }
    });
}

init();
