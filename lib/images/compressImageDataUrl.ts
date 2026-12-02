const MAX_IMAGE_DATA_URL_LENGTH = 2_500_000;

function loadImage(dataUrl: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("تعذر قراءة الصورة."));
    image.src = dataUrl;
  });
}

export async function compressImageDataUrl(dataUrl: string) {
  const image = await loadImage(dataUrl);
  const maxDimension = 768;
  const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("تعذر تجهيز الصورة في هذا المتصفح.");

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const webp = canvas.toDataURL("image/webp", 0.78);
  const optimized = webp.startsWith("data:image/webp;base64,")
    ? webp
    : canvas.toDataURL("image/jpeg", 0.78);

  if (optimized.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new Error("حجم الصورة بعد الضغط أكبر من الحد المسموح.");
  }
  return optimized;
}

export function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("تعذر قراءة ملف الصورة."));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error("تعذر قراءة ملف الصورة."));
    reader.readAsDataURL(file);
  });
}
