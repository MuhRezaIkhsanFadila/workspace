const codeInput = document.getElementById("codeInput");
const analyzeBtn = document.getElementById("analyzeBtn");
const resultBox = document.getElementById("result");
const copyBtn = document.getElementById("copyBtn");
const sampleButtons = document.querySelectorAll(".sample-chip");

const SAMPLES = {
  python: `import math

class KalkulatorLingkaran:
    def __init__(self, radius):
        self.radius = radius

    def luas(self):
        if self.radius <= 0:
            raise ValueError("radius tidak boleh nol")
        return math.pi * self.radius ** 2

    def keliling(self):
        return 2 * math.pi * self.radius

if __name__ == "__main__":
    kalk = KalkulatorLingkaran(5)
    print(kalk.luas())`,
  html: `<!DOCTYPE html>
<html>
  <head>
    <title>Contoh Form</title>
  </head>
  <body>
    <form id="contact">
      <label>Nama</label>
      <input type="text" name="name" />
      <button type="submit">Kirim</button>
    </form>

    <script>
      const form = document.getElementById('contact');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        alert('Form terkirim!');
      });
    </script>
  </body>
</html>`,
};

const REGEX = {
  imports: /(import\s+[^\n]+|from\s+[^\n]+\s+import\s+[^\n]+)/g,
  functions: /(def|function)\s+([a-zA-Z0-9_]+)/g,
  classes: /class\s+([A-Za-z0-9_]+)/g,
  conditionals: /(if|elif|else if|else|switch)\b/g,
  loops: /(for|while)\b/g,
  returns: /return\s+([^\n]+)/g,
};

function analyzeCode(code) {
  const clean = code.replace(/\t/g, "    ");
  const lines = clean.split(/\n+/);

  const imports = [...clean.matchAll(REGEX.imports)].map((m) => m[0].trim());
  const functions = [...clean.matchAll(REGEX.functions)].map((m) => m[2] || m[0]);
  const classes = [...clean.matchAll(REGEX.classes)].map((m) => m[1]);
  const conditionals = clean.match(REGEX.conditionals) || [];
  const loops = clean.match(REGEX.loops) || [];
  const returns = [...clean.matchAll(REGEX.returns)].map((m) => m[1].trim());

  const summary = [];
  if (functions.length) summary.push(`Ada ${functions.length} fungsi: ${functions.join(", ")}.`);
  if (classes.length) summary.push(`Ditemukan kelas: ${classes.join(", ")}.`);
  if (conditionals.length) summary.push(`Percabangan (if/else) muncul ${conditionals.length} kali.`);
  if (loops.length) summary.push(`Loop (for/while) terdeteksi ${loops.length} kali.`);
  if (returns.length) {
    const preview = returns.slice(0, 4).map((ret) => `"${ret}"`).join(", ");
    summary.push(`Nilai return: ${preview}${returns.length > 4 ? " dan lainnya" : ""}.`);
  }
  if (!summary.length) summary.push("Tidak ada pola logika khusus yang terdeteksi.");

  const ioHints = [];
  if (code.includes("input(")) ioHints.push("Mengambil data via input().");
  if (/print\s*\(/.test(code)) ioHints.push("Output ke konsol dengan print().");
  if (/fetch|axios|requests|response/.test(code.toLowerCase())) ioHints.push("Kemungkinan ada request HTTP.");
  if (/<form|<input|document\.getElementById/.test(code.toLowerCase()))
    ioHints.push("Ada interaksi DOM/HTML (form, klik, dsb).");
  if (!ioHints.length) ioHints.push("Tidak ada tanda interaksi input/output eksplisit.");

  return {
    imports,
    functions,
    classes,
    summary,
    ioHints,
    lines: lines.length,
  };
}

function renderResult(payload) {
  const list = (items) => items.map((item) => `<li>${item}</li>`).join("");
  resultBox.innerHTML = `
  <div class="space-y-6">
    <div>
      <h2 class="text-2xl font-semibold mb-2">Ringkasan Utama</h2>
      <p class="text-slate-300">Total baris kode: <span class="badge">${payload.lines}</span></p>
      <ul class="mt-3 text-slate-200">${list(payload.summary)}</ul>
    </div>

    <div class="grid md:grid-cols-2 gap-6">
      <div>
        <h3 class="text-xl font-semibold mb-2">Import / Dependencies</h3>
        <ul class="text-slate-300">${list(payload.imports.length ? payload.imports : ["Tidak ada import eksplisit."])}</ul>
      </div>
      <div>
        <h3 class="text-xl font-semibold mb-2">Fungsi & Kelas</h3>
        <p class="text-slate-300"><strong>Fungsi:</strong> ${payload.functions.join(", ") || "tidak ditemukan"}</p>
        <p class="text-slate-300"><strong>Kelas:</strong> ${payload.classes.join(", ") || "tidak ditemukan"}</p>
      </div>
    </div>

    <div>
      <h3 class="text-xl font-semibold mb-2">Petunjuk Input/Output</h3>
      <ul class="text-slate-300">${list(payload.ioHints)}</ul>
    </div>
  </div>`;
}

analyzeBtn.addEventListener("click", () => {
  const code = codeInput.value.trim();
  if (!code) {
    resultBox.innerHTML = '<p class="text-red-400">Masukkan kode terlebih dahulu.</p>';
    return;
  }
  const data = analyzeCode(code);
  renderResult(data);
  resultBox.dataset.summary = data.summary.join(" \n") + "\n" + data.ioHints.join(" \n");
});

copyBtn.addEventListener("click", () => {
  const summary = resultBox.dataset.summary;
  if (!summary) {
    navigator.clipboard.writeText("Belum ada hasil analisis.");
  } else {
    navigator.clipboard.writeText(summary);
  }
  copyBtn.textContent = "Disalin";
  setTimeout(() => (copyBtn.textContent = "Salin Ringkasan"), 1200);
});

sampleButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.sample;
    if (key === "clear") {
      codeInput.value = "";
      return;
    }
    codeInput.value = SAMPLES[key] || "";
  });
});
