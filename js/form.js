// ==========================================
// Googleフォーム設定
// ==========================================

const GOOGLE_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSeQwtvvKKrb6QE4ddpdHp8Dpj72ZIRLdkaGC3mX2Xme6YlsfA/formResponse";

// Googleフォームのentry IDを設定
const ENTRY_IDS = {
  category: "entry.2072786532",
  book: "entry.434118937",
  bookMessage: "entry.1101111103",
  pages: "entry.744147934",
  bugMessage: "entry.1286975814",
  otherDetail: "entry.1985843035"
};

// ==========================================
// 選択肢設定
// ==========================================

// 質問2：作品の選択肢
const books = [
  "詩",
  "短歌",
  "小説",
  "イラスト",
];

// 質問4：該当ページ
const pages = [
  "トップ",
  "管理人",
  "作品庫",
  "連絡先"
];

// ==========================================
// DOM取得
// ==========================================

const form = document.getElementById("contactForm");

const bookSection = document.getElementById("bookSection");
const bugSection = document.getElementById("bugSection");
const otherSection = document.getElementById("otherDetail");

const otherText = document.getElementById("otherText");
const bookMessage = document.getElementById("bookMessage");
const bugMessage = document.getElementById("bugMessage");
const otherDetail = document.getElementById("otherDetailMessage");

const pageOptions = document.getElementById("pageOptions");

const status = document.getElementById("status");
const submitButton = document.getElementById("submitButton");
const bookSelect = document.getElementById("bookSelect");
let isSubmitting = false;
let submissionComplete = false;

// ==========================================
// 選択肢を自動生成
// ==========================================

// プルダウン生成
books.forEach((book, index) => {
  const option = document.createElement("option");
  option.value = book;
  option.textContent = book;
  bookSelect.appendChild(option);
});

// チェックボックス生成
pages.forEach((page, index) => {
  const label = document.createElement("label");
  const input = document.createElement("input");

  input.type = "checkbox";
  input.name = "pages";
  input.value = page;

  label.append(input, document.createTextNode(page));
  pageOptions.appendChild(label);
});

// ==========================================
// 質問1：分岐処理
// ==========================================

form.querySelectorAll('input[name="category"]')
  .forEach(input => {
    input.addEventListener("change", () => {
      const value = input.value;
      if (submissionComplete) return;
      isSubmitting = false;
      status.textContent = "";
      status.classList.remove("error");
      // すべて非表示
      bookSection.hidden = true;
      bugSection.hidden = true;
      otherSection.hidden = true;

      // 必須設定をリセット
      submitButton.hidden = true;
      submitButton.disabled = true;
      bookMessage.required = false;
      bugMessage.required = false;
      otherDetail.required = false;
      otherText.required = false;
      otherText.disabled = true;
      otherDetail.disabled = true;
      bookSelect.required = false;

      // 作品についての感想・誤字報告
      if (value === "感想・誤字脱字") {
        bookSection.hidden = false;
        bookSelect.required = true;
        bookMessage.required = true;
        submitButton.hidden = false;
      }

      // サイトの不具合
      else if (value === "バグ報告") {
        bugSection.hidden = false;
        bugMessage.required = true;
        submitButton.hidden = false;
      }

      // その他
      else if (value === "その他") {
        otherSection.hidden = false;
        otherText.disabled = false;
        otherDetail.disabled = false;
        otherText.required = true;
        otherDetail.required = true;
        submitButton.hidden = false;
      }

      updateSubmitButton();
    });
  }
);

// ==========================================
// 送信ボタンの表示・活性制御
// ==========================================

function updateSubmitButton() {
  if (submissionComplete) {
    submitButton.hidden = true;
    submitButton.disabled = true;
    submitButton.setAttribute("aria-hidden", "true");
    return;
  }

  const category =
    form.querySelector('input[name="category"]:checked');

  if (!category) {
    submitButton.hidden = true;
    submitButton.disabled = true;
    return;
  }

  let isComplete = false;

  if (category.value === "感想・誤字脱字") {
    isComplete =
      bookSelect.value !== "" &&
      bookMessage.value.trim() !== "";
  } else if (category.value === "バグ報告") {
    const selectedPages =
      pageOptions.querySelectorAll('input[name="pages"]:checked');
    isComplete =
      selectedPages.length > 0 &&
      bugMessage.value.trim() !== "";
  } else if (category.value === "その他") {
    isComplete =
      otherText.value.trim() !== "" &&
      otherDetail.value.trim() !== "";
  }

  submitButton.hidden = false;
  submitButton.disabled = !isComplete;
  submitButton.removeAttribute("aria-hidden");
}

bookSelect.addEventListener("change", updateSubmitButton);
bookMessage.addEventListener("input", () => {
  status.textContent = "";
  status.classList.remove("error");
  updateSubmitButton();
});
bugMessage.addEventListener("input", () => {
  status.textContent = "";
  status.classList.remove("error");
  updateSubmitButton();
});
otherText.addEventListener("input", () => {
  status.textContent = "";
  status.classList.remove("error");
  updateSubmitButton();
});
otherDetail.addEventListener("input", () => {
  status.textContent = "";
  status.classList.remove("error");
  updateSubmitButton();
});
pageOptions.addEventListener("change", () => {
  status.textContent = "";
  status.classList.remove("error");
  updateSubmitButton();
});

// ==========================================
// Googleフォーム送信
// ==========================================

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (isSubmitting) return;

  if (
    GOOGLE_FORM_URL.includes("FORM_ID") ||
    Object.values(ENTRY_IDS).some(id => id.includes("111111111") ||
      id.includes("222222222") ||
      id.includes("333333333") ||
      id.includes("444444444") ||
      id.includes("555555555") ||
      id.includes("666666666"))
  ) {
    status.textContent =
      "GoogleフォームのURLとentry IDが未設定です。form.jsの設定を入力してください。";
    status.classList.add("error");
    return;
  }

  status.classList.remove("error");
  isSubmitting = true;
  submitButton.hidden = true;
  submitButton.disabled = true;

  const selectedCategory =
    form.querySelector('input[name="category"]:checked').value;

  const formData = new URLSearchParams();

  // 質問1
  formData.append(
    ENTRY_IDS.category,
    selectedCategory === "その他" ? "__other_option__" : selectedCategory
  );

  // 質問2・3
  if (selectedCategory === "感想・誤字脱字") {
    formData.append(ENTRY_IDS.book, bookSelect.value);
    formData.append(ENTRY_IDS.bookMessage, bookMessage.value);
  }

  // 質問4・5
  else if (selectedCategory === "バグ報告") {
    const selectedPages =
      form.querySelectorAll('input[name="pages"]:checked');

    selectedPages.forEach(page => {
      formData.append(ENTRY_IDS.pages, page.value);
    });

    formData.append(ENTRY_IDS.bugMessage, bugMessage.value);
  }

  // 質問6：その他
  else if (selectedCategory === "その他") {
    formData.append(
      ENTRY_IDS.category + ".other_option_response",
      otherText.value
    );
    formData.append(ENTRY_IDS.otherDetail, otherDetail.value);
  }

  status.textContent = "送信しています...";

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);

  try {
    await fetch(GOOGLE_FORM_URL, {
      method: "POST",
      mode: "no-cors",
      body: formData,
      signal: controller.signal
    });
    window.clearTimeout(timeoutId);

    submissionComplete = true;
    isSubmitting = false;
    status.textContent =
      "ありがとうございます！";
    submitButton.hidden = true;
    submitButton.disabled = true;
    submitButton.setAttribute("aria-hidden", "true");
  } catch (error) {
    window.clearTimeout(timeoutId);
    isSubmitting = false;
    status.textContent = "送信に失敗しました。もう一度お試しください。";
    status.classList.add("error");
    submitButton.hidden = false;
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-hidden");
  }

});
