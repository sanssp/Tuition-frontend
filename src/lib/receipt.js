function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function openFeeReceipt({
  tuitionName = "Tuition Classes",
  tuitionPhone = "",
  upiId = "",
  studentName = "Student",
  batchName = "",
  month = "",
  amount = 0,
  paymentMode = "CASH",
  receiptNo = "",
  date = new Date(),
  note = "",
}) {
  const safeReceiptNo =
    receiptNo ||
    `RCP-${new Date(date).getFullYear()}${String(
      new Date(date).getMonth() + 1,
    ).padStart(2, "0")}-${String(Math.floor(1000 + Math.random() * 9000))}`;

  const formattedDate = new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const formattedAmount = `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

  const formattedMonth = month
    ? (() => {
        const d = new Date(`${month}-01T00:00:00`);
        return Number.isNaN(d.getTime())
          ? month
          : d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      })()
    : "Current Month";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Fee Receipt - ${escapeHtml(studentName)} (${escapeHtml(safeReceiptNo)})</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f2f4f9;
      color: #0f172a;
      padding: 24px 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }
    .actions {
      width: 100%;
      max-width: 560px;
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    }
    .btn {
      border: none;
      border-radius: 12px;
      padding: 10px 18px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-primary {
      background: linear-gradient(135deg, #dc2626, #e11d48);
      color: #fff;
      box-shadow: 0 8px 20px -8px rgba(220, 38, 38, 0.55);
    }
    .btn-secondary {
      background: #e2e8f0;
      color: #1e293b;
    }
    .receipt {
      width: 100%;
      max-width: 560px;
      background: #fff;
      border-radius: 24px;
      overflow: hidden;
      border: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: 0 20px 50px -24px rgba(15, 23, 42, 0.25);
    }
    .accent-bar {
      height: 8px;
      background: linear-gradient(90deg, #dc2626, #f43f5e, #fb7185);
    }
    .body { padding: 28px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 20px;
      border-bottom: 1px dashed #cbd5e1;
    }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; color: #0f172a; }
    .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
    .paid-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #ecfdf5;
      color: #059669;
      border: 1px solid #a7f3d0;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .meta {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      padding: 20px 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .label {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
    }
    .value { font-size: 14px; font-weight: 700; color: #0f172a; margin-top: 4px; }
    .amount-box {
      margin: 20px 0;
      background: linear-gradient(135deg, #f8fafc, #f1f5f9);
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 18px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .amount {
      font-size: 28px;
      font-weight: 900;
      color: #059669;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
    }
    .mode-badge {
      background: #fff;
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      padding: 5px 12px;
      font-size: 11px;
      font-weight: 800;
      color: #334155;
      text-transform: uppercase;
    }
    .note {
      font-size: 12px;
      color: #475569;
      background: #f8fafc;
      border-radius: 12px;
      padding: 10px 14px;
      margin-bottom: 16px;
    }
    .footer {
      padding-top: 16px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #64748b;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .actions { display: none !important; }
      .receipt { box-shadow: none; border: none; max-width: 100%; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="actions">
    <button class="btn btn-secondary" onclick="window.close()">Close</button>
    <button class="btn btn-primary" onclick="window.print()">Download / Print PDF</button>
  </div>
  <div class="receipt">
    <div class="accent-bar"></div>
    <div class="body">
      <div class="header">
        <div>
          <div class="brand">${escapeHtml(tuitionName)}</div>
          <div class="sub">Official Fee Payment Receipt${tuitionPhone ? ` • ${escapeHtml(tuitionPhone)}` : ""}</div>
        </div>
        <span class="paid-pill">✓ PAID</span>
      </div>

      <div class="meta">
        <div>
          <div class="label">Receipt No.</div>
          <div class="value">${escapeHtml(safeReceiptNo)}</div>
        </div>
        <div>
          <div class="label">Payment Date</div>
          <div class="value">${escapeHtml(formattedDate)}</div>
        </div>
        <div>
          <div class="label">Student Name</div>
          <div class="value">${escapeHtml(studentName)}</div>
        </div>
        <div>
          <div class="label">Batch</div>
          <div class="value">${escapeHtml(batchName || "General")}</div>
        </div>
        <div>
          <div class="label">Fee Month</div>
          <div class="value">${escapeHtml(formattedMonth)}</div>
        </div>
        ${upiId ? `<div><div class="label">UPI ID</div><div class="value">${escapeHtml(upiId)}</div></div>` : ""}
      </div>

      <div class="amount-box">
        <div>
          <div class="label">Amount Received</div>
          <div class="amount">${escapeHtml(formattedAmount)}</div>
        </div>
        <span class="mode-badge">${escapeHtml(String(paymentMode || "CASH").toUpperCase())}</span>
      </div>

      ${note ? `<div class="note"><strong>Note:</strong> ${escapeHtml(note)}</div>` : ""}

      <div class="footer">
        <span>Thank you for your timely payment!</span>
        <span>Authorized Receipt</span>
      </div>
    </div>
  </div>
</body>
</html>`;

  const receiptWin = window.open("", "_blank", "width=640,height=780");
  if (!receiptWin) return false;
  receiptWin.document.open();
  receiptWin.document.write(html);
  receiptWin.document.close();
  return true;
}
