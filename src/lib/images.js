const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`We could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new Error(
          'That file could not be opened as a photo. Use JPG, PNG or WEBP — HEIC photos from an iPhone must be exported as JPG first.',
        ),
      );
    img.src = src;
  });
}

/**
 * Downscale and compress a photo in the browser before upload so the
 * catalogue stays fast on mobile connections.
 */
export async function prepareImage(file, { maxDimension = 1600, quality = 0.86 } = {}) {
  if (!file.type.startsWith('image/')) {
    throw new Error(`${file.name} is not a photo. Choose a JPG, PNG or WEBP image.`);
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error(`${file.name} is larger than 25 MB. Please choose a smaller photo.`);
  }

  const source = await readAsDataUrl(file);
  const img = await loadImage(source);
  const widest = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height) || 1;
  const scale = Math.min(1, maxDimension / widest);
  const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot process photos. Try a different browser.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return {
    dataUrl,
    name: file.name,
    width,
    height,
    bytes: Math.round((dataUrl.length - 'data:image/jpeg;base64,'.length) * 0.75),
  };
}

export function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
