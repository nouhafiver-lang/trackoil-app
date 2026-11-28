let workerPromise = null;

async function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const mod = await import('tesseract.js');
      const createWorker = mod.createWorker || mod.default?.createWorker;
      if (!createWorker) throw new Error('tesseract.js createWorker not available');
      const worker = await createWorker(['eng', 'fra', 'ara'], 1, { logger: () => {} });
      return worker;
    })().catch((err) => { workerPromise = null; throw err; });
  }
  return workerPromise;
}

export async function ocrImage(fileOrUrl) {
  const worker = await getWorker();
  const { data } = await worker.recognize(fileOrUrl);
  return {
    text: String(data?.text || '').trim(),
    confidence: Number(data?.confidence || 0),
    words: Array.isArray(data?.words) ? data.words.length : 0,
  };
}

export async function ocrAvailable() {
  try { await import('tesseract.js'); return true; } catch { return false; }
}
