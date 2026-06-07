const form = document.getElementById('makalahForm');
const formatRadios = document.querySelectorAll('input[name="format"]');
const toast = document.getElementById('toast');
const yearSpan = document.getElementById('year');
const convertForms = document.querySelectorAll('.convert-form');

let selectedFormat = 'docx';

const placeholders = {
  tema: 'Perkembangan teknologi informasi di lingkungan perguruan tinggi menghadirkan peluang besar untuk meningkatkan kualitas pembelajaran dan pelayanan akademik.',
  rumusanMasalah: 'Bagaimana strategi transformasi digital yang relevan bagi mahasiswa agar pengalaman belajar menjadi lebih adaptif dan inklusif?',
  tujuan: 'Mendeskripsikan urgensi transformasi digital, mengidentifikasi kebutuhan utama mahasiswa, dan menawarkan rekomendasi implementasi.',
  isiRingkas:
    'Kajian literatur dan observasi lapangan menunjukkan bahwa integrasi teknologi harus diikuti penguatan literasi digital, manajemen perubahan, dan dukungan infrastruktur.',
  penutup:
    'Transformasi digital efektif ketika seluruh sivitas terlibat aktif. Komitmen terhadap peningkatan kapasitas SDM menjadi syarat utama keberhasilan.',
  daftarPustaka:
    'Sugiyono. (2023). Metode Penelitian Kuantitatif, Kualitatif, dan R&D. Bandung: Alfabeta.\nKemendikbud. (2024). Kerangka Transformasi Digital Perguruan Tinggi. Jakarta: Kemendikbud.',
};

function fillPlaceholders() {
  Object.entries(placeholders).forEach(([key, value]) => {
    const field = form.elements[key];
    if (field && !field.value) {
      field.value = value;
    }
  });
  if (!form.elements.title.value) {
    form.elements.title.value = 'Makalah Transformasi Digital di UNISKA';
  }
  if (!form.elements.kataKunci.value) {
    form.elements.kataKunci.value = 'transformasi digital, mahasiswa, UNISKA';
  }
}

fillPlaceholders();

formatRadios.forEach((radio) => {
  radio.addEventListener('change', (e) => {
    selectedFormat = e.target.value;
  });
});

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses…';

    const payload = {
      format: selectedFormat,
      title: form.elements.title.value,
      tema: form.elements.tema.value,
      rumusanMasalah: form.elements.rumusanMasalah.value,
      tujuan: form.elements.tujuan.value,
      kataKunci: form.elements.kataKunci.value,
      isiRingkas: form.elements.isiRingkas.value,
      penutup: form.elements.penutup.value,
      daftarPustaka: form.elements.daftarPustaka.value,
    };

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Gagal membuat dokumen.');
      }

      const blob = await response.blob();
      const filename = selectedFormat === 'pdf' ? 'makalah.pdf' : 'makalah.docx';
      downloadBlob(blob, filename);
      showToast('Makalah berhasil dibuat.');
    } catch (error) {
      console.error(error);
      showToast('Terjadi kesalahan saat membuat makalah.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Generate & Unduh';
    }
  });
}

convertForms.forEach((convertForm) => {
  convertForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = convertForm.querySelector('button');
    const fileInput = convertForm.querySelector('input[type="file"]');
    if (!fileInput.files.length) {
      return showToast('Pilih file terlebih dahulu.');
    }

    button.disabled = true;
    button.textContent = 'Mengonversi…';

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);

    try {
      const endpoint = convertForm.dataset.endpoint;
      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Konversi gagal');
      }

      const blob = await response.blob();
      const filename = endpoint.includes('pdf-to-docx') ? 'hasil.docx' : 'hasil.pdf';
      downloadBlob(blob, filename);
      showToast('Konversi selesai.');
      convertForm.reset();
    } catch (error) {
      console.error(error);
      showToast('Terjadi kesalahan saat konversi.');
    } finally {
      button.disabled = false;
      button.textContent = endpointName(convertForm.dataset.endpoint);
    }
  });
});

function endpointName(endpoint) {
  return endpoint.includes('pdf-to-docx') ? 'Konversi PDF' : 'Konversi DOCX';
}

if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}
