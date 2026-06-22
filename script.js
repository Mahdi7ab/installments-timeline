window.addEventListener("DOMContentLoaded", () => {
  const toEnDigit = (s) =>
    String(s).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));

  const formatter = new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "numeric",
  });
  const parts = formatter.formatToParts(new Date());

  let currentJYear = 1400;
  let currentJMonth = 1;

  parts.forEach((part) => {
    if (part.type === "year") currentJYear = parseInt(toEnDigit(part.value));
    if (part.type === "month") currentJMonth = parseInt(toEnDigit(part.value));
  });

  document.getElementById("endYear").value = currentJYear;
  document.getElementById("endMonth").value = currentJMonth;

  const monthNames = [
    "",
    "فروردین",
    "اردیبهشت",
    "خرداد",
    "تیر",
    "مرداد",
    "شهریور",
    "مهر",
    "آبان",
    "آذر",
    "دی",
    "بهمن",
    "اسفند",
  ];

  let loans = [];
  let editingLoanId = null;

  const savedData = localStorage.getItem("myInstallments");
  if (savedData) {
    try {
      loans = JSON.parse(savedData);
    } catch (e) {
      console.error("خطا در خواندن اطلاعات ذخیره شده");
    }
  }

  const form = document.getElementById("loanForm");
  const submitBtn = document.getElementById("submitBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const formTitle = document.getElementById("formTitle");

  // --- منطق تب‌ها (جدید) ---
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabContents = document.querySelectorAll(".tab-content");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      // برداشتن کلاس اکتیو از همه دکمه‌ها و محتواها
      tabBtns.forEach((b) => b.classList.remove("active"));
      tabContents.forEach((c) => c.classList.remove("active"));

      // اضافه کردن کلاس اکتیو به دکمه کلیک شده و محتوای هدف
      btn.classList.add("active");
      const targetId = btn.getAttribute("data-target");
      document.getElementById(targetId).classList.add("active");
    });
  });
  // -------------------------

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const name = document.getElementById("loanName").value;
    const amount = Number(document.getElementById("loanAmount").value);
    const endMonth = Number(document.getElementById("endMonth").value);
    const endYear = Number(document.getElementById("endYear").value);

    if (editingLoanId !== null) {
      const index = loans.findIndex((l) => l.id === editingLoanId);
      if (index !== -1) {
        loans[index] = { id: editingLoanId, name, amount, endMonth, endYear };
      }
      resetFormState();
    } else {
      const newId = Date.now();
      loans.push({ id: newId, name, amount, endMonth, endYear });
      form.reset();
      document.getElementById("endYear").value = currentJYear;
      document.getElementById("endMonth").value = currentJMonth;
    }

    updateUI();
  });

  cancelEditBtn.addEventListener("click", () => {
    resetFormState();
    form.reset();
    document.getElementById("endYear").value = currentJYear;
    document.getElementById("endMonth").value = currentJMonth;
  });

  function resetFormState() {
    editingLoanId = null;
    formTitle.textContent = "ثبت قسط جدید";
    submitBtn.textContent = "ثبت قسط";
    cancelEditBtn.classList.add("hidden");
  }

  document.getElementById("loanList").addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-delete")) {
      if (confirm("آیا از حذف این قسط مطمئن هستید؟")) {
        const id = Number(e.target.dataset.id);
        loans = loans.filter((l) => l.id !== id);
        updateUI();
      }
    }

    if (e.target.classList.contains("btn-edit")) {
      const id = Number(e.target.dataset.id);
      const loan = loans.find((l) => l.id === id);

      if (loan) {
        document.getElementById("loanName").value = loan.name;
        document.getElementById("loanAmount").value = loan.amount;
        document.getElementById("endMonth").value = loan.endMonth;
        document.getElementById("endYear").value = loan.endYear;

        editingLoanId = id;
        formTitle.textContent = "ویرایش قسط";
        submitBtn.textContent = "ذخیره تغییرات";
        cancelEditBtn.classList.remove("hidden");

        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  });

  document.getElementById("exportBtn").addEventListener("click", () => {
    if (loans.length === 0) {
      alert("هیچ قسطی برای خروجی گرفتن وجود ندارد!");
      return;
    }
    const dataStr = JSON.stringify(loans, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `installments_backup_${currentJYear}_${currentJMonth}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  const importFileInput = document.getElementById("importFile");
  document.getElementById("importBtn").addEventListener("click", () => {
    importFileInput.click();
  });

  importFileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
      try {
        const importedData = JSON.parse(event.target.result);
        if (Array.isArray(importedData)) {
          loans = importedData;
          updateUI();
          alert("اطلاعات با موفقیت بارگذاری شد.");
        } else {
          alert("فرمت فایل پشتیبانی نمی‌شود.");
        }
      } catch (err) {
        alert("خطا در خواندن فایل! لطفاً مطمئن شوید فایل JSON معتبر است.");
      }
      importFileInput.value = "";
    };
    reader.readAsText(file);
  });

  function updateUI() {
    localStorage.setItem("myInstallments", JSON.stringify(loans));
    renderList();
    renderTimeline();
  }

  function renderList() {
    const listContainer = document.getElementById("loanList");
    listContainer.innerHTML = "";

    if (loans.length === 0) {
      listContainer.innerHTML =
        '<div class="empty-state">هنوز قسطی ثبت نشده است.</div>';
      return;
    }

    loans.forEach((loan) => {
      const row = document.createElement("div");
      row.className = "loan-item-row";

      row.innerHTML = `
                <div class="loan-item-info">
                    <strong>${loan.name}</strong> - مبلغ: ${loan.amount.toLocaleString()} تومان | تا پایان: ${monthNames[loan.endMonth]} ${loan.endYear}
                </div>
                <div class="action-btns">
                    <button class="btn-sm btn-edit" data-id="${loan.id}">ویرایش</button>
                    <button class="btn-sm btn-delete" data-id="${loan.id}">حذف</button>
                </div>
            `;
      listContainer.appendChild(row);
    });
  }

  function renderTimeline() {
    const grid = document.getElementById("timelineGrid");
    grid.innerHTML = "";

    if (loans.length === 0) {
      grid.innerHTML = '<div class="empty-state">هنوز قسطی ثبت نشده است.</div>';
      return;
    }

    let maxAbsoluteMonth = 0;
    loans.forEach((loan) => {
      const absMonth = loan.endYear * 12 + loan.endMonth;
      if (absMonth > maxAbsoluteMonth) {
        maxAbsoluteMonth = absMonth;
      }
    });

    const currentAbsoluteMonth = currentJYear * 12 + currentJMonth;

    if (maxAbsoluteMonth < currentAbsoluteMonth) {
      grid.innerHTML =
        '<div class="empty-state">تاریخ پایان تمام اقساط گذشته است!</div>';
      return;
    }

    const totalMonths = maxAbsoluteMonth - currentAbsoluteMonth + 1;
    grid.style.gridTemplateRows = `repeat(${totalMonths}, 60px)`;

    for (let m = currentAbsoluteMonth, i = 1; m <= maxAbsoluteMonth; m++, i++) {
      let year = Math.floor((m - 1) / 12);
      let month = ((m - 1) % 12) + 1;

      let monthlyTotalAmount = 0;

      loans.forEach((loan) => {
        const loanEndAbs = loan.endYear * 12 + loan.endMonth;
        if (m <= loanEndAbs) {
          monthlyTotalAmount += loan.amount;
        }
      });

      const labelDiv = document.createElement("div");
      labelDiv.className = "timeline-axis-label";
      labelDiv.style.gridRow = i;

      labelDiv.innerHTML = `
                <div class="label-content">
                    <div class="date-label"><span class="month-name">${monthNames[month]}</span> ${year}</div>
                    <div class="total-amount">مجموع: ${monthlyTotalAmount.toLocaleString()}</div>
                </div>
            `;
      grid.appendChild(labelDiv);
    }

    loans.forEach((loan, loanIndex) => {
      const loanEndAbs = loan.endYear * 12 + loan.endMonth;
      const rowEndIndex = loanEndAbs - currentAbsoluteMonth + 2;

      const blockDiv = document.createElement("div");
      blockDiv.className = "loan-block";
      blockDiv.style.gridRow = `1 / ${rowEndIndex}`;
      blockDiv.style.gridColumn = loanIndex + 2;

      blockDiv.title = `${loan.name} | مبلغ: ${loan.amount.toLocaleString()} تومان`;

      const contentDiv = document.createElement("div");
      contentDiv.className = "loan-block-content";
      contentDiv.innerHTML = `
                <span class="loan-block-name">${loan.name}</span>
                <span class="loan-block-amount">(${loan.amount.toLocaleString()})</span>
            `;

      blockDiv.appendChild(contentDiv);
      grid.appendChild(blockDiv);
    });
  }

  updateUI();
});
