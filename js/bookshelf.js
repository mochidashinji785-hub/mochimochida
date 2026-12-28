function setupBookSlider() {
  document.querySelectorAll(".slider").forEach((slider) => {
    const track = slider.querySelector("#slideTrack");
    const slides = track ? track.querySelectorAll(".slide") : [];
    const prevButton = slider.querySelector("#prev");
    const nextButton = slider.querySelector("#next");
    const pageNumber = slider.querySelector("#pageNumber");

    if (!track || slides.length === 0 || !prevButton || !nextButton || !pageNumber) return;

    let currentIndex = 0;
    let isAnimating = false;

    const updateButtons = () => {
      prevButton.disabled = currentIndex === 0;
      nextButton.disabled = currentIndex === slides.length - 1;
      pageNumber.textContent = `${currentIndex + 1} / ${slides.length}`;
    };

    const moveSlide = (direction) => {
      if (isAnimating) return;

      const nextIndex = currentIndex + direction;
      if (nextIndex < 0 || nextIndex >= slides.length) return;

      isAnimating = true;
      currentIndex = nextIndex;

      const slideWidth = slides[0].getBoundingClientRect().width;
      track.style.transform = `translateX(-${slideWidth * currentIndex}px)`;
      updateButtons();
    };

    track.addEventListener("transitionend", () => {
      isAnimating = false;
    });
    prevButton.addEventListener("click", () => moveSlide(-1));
    nextButton.addEventListener("click", () => moveSlide(1));
    window.addEventListener("resize", () => {
      const slideWidth = slides[0].getBoundingClientRect().width;
      track.style.transform = `translateX(-${slideWidth * currentIndex}px)`;
    });

    updateButtons();
  });
}

function setupBookUnlock() {
  document.querySelectorAll("[data-book-unlock]").forEach((unlock) => {
    const form = unlock.querySelector("[data-unlock-form]");
    const answerInput = unlock.querySelector("[data-unlock-answer]");
    const hint = unlock.querySelector("[data-unlock-hint]");
    const result = document.querySelector(unlock.dataset.resultTarget);

    if (!form || !answerInput || !result) return;

    let acceptedAnswers = [];
    if (unlock.dataset.answers) {
      try {
        acceptedAnswers = JSON.parse(unlock.dataset.answers);
      } catch (error) {
        console.error("data-answers のJSONが正しくありません。", error);
      }
    } else if (unlock.dataset.answer) {
      acceptedAnswers = [unlock.dataset.answer];
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const answer = answerInput.value.trim();
      if (!acceptedAnswers.includes(answer)) {
        if (hint) {
          hint.textContent = unlock.dataset.hint || "";
          hint.classList.add("show");
        }
        return;
      }

      unlock.classList.add("hide");
      const successDelay = Number.parseInt(unlock.dataset.successDelay || "400", 10);

      window.setTimeout(() => {
        unlock.hidden = true;
        result.hidden = false;
        requestAnimationFrame(() => result.classList.add("show"));
      }, successDelay);
    });
  });
}

function setupBookTextModal() {
  document.querySelectorAll("[data-text-modal]").forEach((modal) => {
    const title = modal.querySelector("[data-modal-title]");
    const content = modal.querySelector("[data-modal-content]");
    const closeButton = modal.querySelector("[data-modal-close]");
    let pageScrollY = 0;
    let textRequestId = 0;
    let activeButton = null;
    const mobileMedia = window.matchMedia("(max-width: 600px)");

    if (!content) return;

    const updateTankaBreaks = () => {
      const breakElements = content.querySelectorAll(".tanka-break");
      if (breakElements.length === 0) return;

      const measure = document.createElement("span");
      const contentStyle = window.getComputedStyle(content);
      measure.style.position = "fixed";
      measure.style.visibility = "hidden";
      measure.style.whiteSpace = "nowrap";
      measure.style.font = contentStyle.font;
      measure.textContent = content.textContent;
      document.body.appendChild(measure);

      const fits = measure.getBoundingClientRect().width <= content.clientWidth;
      measure.remove();

      breakElements.forEach((breakElement) => {
        breakElement.style.display = fits ? "inline" : "none";
      });
    };

    window.addEventListener("resize", updateTankaBreaks);

    const getResponsiveTextPath = (button) => {
      const mobilePath = button.dataset.modalTextMobile;
      const desktopPath = button.dataset.modalTextPc;
      if (mobileMedia.matches && mobilePath) return mobilePath;
      if (!mobileMedia.matches && desktopPath) return desktopPath;
      return button.dataset.modalText;
    };

    const loadText = async (button, textPath) => {
      const requestId = ++textRequestId;

      try {
        const response = await fetch(textPath);
        if (!response.ok) {
          throw new Error(`${textPath} を読み込めませんでした: ${response.status}`);
        }

        const text = await response.text();
        if (requestId !== textRequestId || !modal.open) return;
        content.textContent = text;
      } catch (error) {
        if (requestId !== textRequestId || !modal.open) return;
        console.error(error);
        content.textContent = "本文を読み込めませんでした。";
      }
    };

    mobileMedia.addEventListener("change", () => {
      if (!modal.open || !activeButton) return;
      const textPath = getResponsiveTextPath(activeButton);
      if (textPath) loadText(activeButton, textPath);
    });

    document.querySelectorAll("[data-modal-text], [data-modal-text-mobile], [data-modal-text-pc], [data-modal-inline]").forEach((button) => {
      button.addEventListener("click", async () => {
        activeButton = button;
        const textPath = getResponsiveTextPath(button);
        const inlineContentId = button.dataset.modalInline;
        const inlineTemplate = inlineContentId
          ? document.getElementById(inlineContentId)
          : null;

        if (inlineContentId && !(inlineTemplate instanceof HTMLTemplateElement)) {
          console.error(`短歌本文のテンプレートが見つかりません: ${inlineContentId}`);
          return;
        }

        if (!inlineContentId && !textPath) {
          console.error("モーダルのテキストファイルが指定されていません。");
          return;
        }

        const titleText = button.dataset.modalTitle
          || button.querySelector("img")?.alt
          || "";
        const strikethrough = button.dataset.strikethrough;
        const strikethroughIndex = strikethrough ? titleText.indexOf(strikethrough) : -1;

        if (title) {
          if (strikethroughIndex === -1) {
            title.textContent = titleText;
          } else {
            const deletedText = document.createElement("del");
            deletedText.textContent = strikethrough;
            title.replaceChildren(
              document.createTextNode(titleText.slice(0, strikethroughIndex)),
              deletedText,
              document.createTextNode(titleText.slice(strikethroughIndex + strikethrough.length))
            );
          }
        }

        const requestId = ++textRequestId;
        content.textContent = "読み込み中…";
        pageScrollY = window.scrollY;
        document.body.style.top = `-${pageScrollY}px`;
        document.body.classList.add("modal-open");
        modal.showModal();

        if (inlineTemplate instanceof HTMLTemplateElement) {
          content.replaceChildren(inlineTemplate.content.cloneNode(true));
          requestAnimationFrame(updateTankaBreaks);
          return;
        }

        try {
          const response = await fetch(textPath);
          if (!response.ok) {
            throw new Error(`${textPath} を読み込めませんでした: ${response.status}`);
          }

          const text = await response.text();
          if (requestId !== textRequestId || !modal.open) return;
          content.textContent = text;
        } catch (error) {
          if (requestId !== textRequestId || !modal.open) return;
          console.error(error);
          content.textContent = "本文を読み込めませんでした。";
        }
      });
    });

    closeButton?.addEventListener("click", () => {
      textRequestId += 1;
      modal.close();
    });

    modal.addEventListener("cancel", (event) => {
      event.preventDefault();
    });

    modal.addEventListener("close", () => {
      document.body.classList.remove("modal-open");
      document.body.style.top = "";
      window.scrollTo(0, pageScrollY);
    });
  });
}

setupBookSlider();
setupBookUnlock();
setupBookTextModal();
