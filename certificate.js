const Certificate = (() => {
  const storeKey = "misi-ai-progress";
  const getProgress = () => JSON.parse(localStorage.getItem(storeKey) || "{}");
  const setProgress = data => localStorage.setItem(storeKey, JSON.stringify({ ...getProgress(), ...data }));

  function certificateData() {
    const progress = getProgress();
    return {
      score: progress.quizPercent || 0,
      name: progress.studentName || "Nama Murid",
      date: new Date().toLocaleDateString("ms-MY", { day: "2-digit", month: "long", year: "numeric" })
    };
  }

  function updateCertificate() {
    const { score, name, date } = certificateData();
    document.getElementById("certName").textContent = name;
    document.getElementById("certScore").textContent = `${score}%`;
    document.getElementById("certDate").textContent = date;
    document.getElementById("certificateGate").textContent = score >= 80 ? "Tahniah! Sijil anda telah dibuka." : "Sijil dibuka apabila markah kuiz mencapai 80% ke atas.";
    document.getElementById("certificateCanvas").classList.toggle("locked", score < 80);
    new QRCode(document.getElementById("qrcode"), { text: `MISI AI ACADEMY | Nama: ${name} | Markah: ${score}% | Tarikh: ${date}` });
  }

  function drawCertificateCanvas() {
    const { score, name, date } = certificateData();
    const canvas = document.createElement("canvas");
    canvas.width = 1400;
    canvas.height = 980;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#edf5ff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(55, 55, 1290, 870);
    ctx.strokeStyle = "#0D47A1";
    ctx.lineWidth = 24;
    ctx.strokeRect(70, 70, 1260, 840);
    ctx.strokeStyle = "#FFD600";
    ctx.lineWidth = 10;
    ctx.strokeRect(105, 105, 1190, 770);
    ctx.textAlign = "center";
    ctx.fillStyle = "#0D47A1";
    ctx.font = "800 42px Poppins, Arial";
    ctx.fillText("MISI AI ACADEMY", 700, 190);
    ctx.font = "800 86px Poppins, Arial";
    ctx.fillText("Sijil Pencapaian", 700, 305);
    ctx.fillStyle = "#10233f";
    ctx.font = "500 34px Poppins, Arial";
    ctx.fillText("Dengan ini disahkan bahawa", 700, 390);
    ctx.fillStyle = "#1565C0";
    ctx.font = "800 64px Poppins, Arial";
    ctx.fillText(name, 700, 485);
    ctx.fillStyle = "#10233f";
    ctx.font = "500 32px Poppins, Arial";
    ctx.fillText("telah melengkapkan Komik Pengaturcaraan RBT Tahun 5", 700, 560);
    ctx.fillText(`Markah: ${score}%`, 700, 625);
    ctx.fillText(date, 700, 685);
    const qrCanvas = document.querySelector("#qrcode canvas");
    if (qrCanvas) ctx.drawImage(qrCanvas, 620, 720, 160, 160);
    return canvas;
  }

  function downloadCanvas(format) {
    const canvas = drawCertificateCanvas();
    if (format === "pdf") {
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      const pdf = makeImagePdf(dataUrl, canvas.width, canvas.height);
      downloadBlob(new Blob([pdf], { type: "application/pdf" }), "sijil-misi-ai-academy.pdf");
      return;
    }
    canvas.toBlob(blob => downloadBlob(blob, "sijil-misi-ai-academy.png"), "image/png");
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function makeImagePdf(dataUrl, width, height) {
    const jpg = atob(dataUrl.split(",")[1]);
    const objects = [];
    const add = body => objects.push(body);
    add("<< /Type /Catalog /Pages 2 0 R >>");
    add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    add(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n${jpg}\nendstream`);
    add(`<< /Length 46 >>\nstream\nq ${width} 0 0 ${height} 0 0 cm /Im0 Do Q\nendstream`);
    let pdf = "%PDF-1.3\n";
    const offsets = [0];
    objects.forEach((body, i) => {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach(offset => pdf += `${String(offset).padStart(10, "0")} 00000 n \n`);
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Uint8Array([...pdf].map(ch => ch.charCodeAt(0)));
  }

  function initCertificate() {
    const nameInput = document.getElementById("studentName");
    nameInput.value = getProgress().studentName || "";
    document.getElementById("saveName").addEventListener("click", () => {
      setProgress({ studentName: nameInput.value.trim() || "Nama Murid" });
      updateCertificate();
    });
    document.getElementById("printCert").addEventListener("click", () => window.print());
    document.getElementById("downloadPng").addEventListener("click", () => downloadCanvas("png"));
    document.getElementById("downloadPdf").addEventListener("click", () => downloadCanvas("pdf"));
    updateCertificate();
  }

  return { initCertificate, updateCertificate };
})();
