import type { SelectedImage } from '../types';
import {
  computeResizedDimensions,
  estimateBase64Bytes,
  MAX_IMAGE_LONG_EDGE,
  parseDataUrl,
} from './homework';

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image file.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not load image data.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Resizes a user-picked or camera-captured image entirely on-device so the
 * long edge is at most 1024px before sending to the backend.
 */
export async function resizeImageFile(
  file: File,
  maxLongEdge: number = MAX_IMAGE_LONG_EDGE
): Promise<SelectedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPEG, PNG, or WebP).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  return resizeDataUrl(rawDataUrl, file.name || 'homework.jpg', maxLongEdge);
}

export async function resizeDataUrl(
  rawDataUrl: string,
  name: string,
  maxLongEdge: number = MAX_IMAGE_LONG_EDGE
): Promise<SelectedImage> {
  const img = await loadImageElement(rawDataUrl);
  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;
  const target = computeResizedDimensions(originalWidth, originalHeight, maxLongEdge);

  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser could not prepare the image for solving.');
  }

  // White backing prevents transparent PNGs from turning black in JPEG output.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, target.width, target.height);
  ctx.drawImage(img, 0, 0, target.width, target.height);

  const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.86);
  const { mimeType, base64 } = parseDataUrl(resizedDataUrl);

  return {
    dataUrl: resizedDataUrl,
    base64,
    mimeType,
    width: target.width,
    height: target.height,
    originalWidth,
    originalHeight,
    sizeBytes: estimateBase64Bytes(base64),
    name,
  };
}
