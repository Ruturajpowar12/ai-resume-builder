function distance(pixel, background) {
  const red = pixel[0] - background[0];
  const green = pixel[1] - background[1];
  const blue = pixel[2] - background[2];
  return Math.sqrt(red * red + green * green + blue * blue);
}

function removePlainEdgeBackground(context, width, height) {
  const image = context.getImageData(0, 0, width, height);
  const pixels = image.data;
  const cornerIndexes = [0, width - 1, (height - 1) * width, height * width - 1];
  const background = [0, 0, 0];
  for (const index of cornerIndexes) {
    for (let channel = 0; channel < 3; channel += 1) background[channel] += pixels[index * 4 + channel] / 4;
  }
  const cornersAgree = cornerIndexes.every((index) => distance(pixels.subarray(index * 4, index * 4 + 3), background) < 55);
  if (!cornersAgree) return false;

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  let removed = 0;
  const add = (index) => {
    if (index < 0 || index >= width * height || visited[index]) return;
    visited[index] = 1;
    const pixelIndex = index * 4;
    if (pixels[pixelIndex + 3] === 0 || distance(pixels.subarray(pixelIndex, pixelIndex + 3), background) > 58) return;
    pixels[pixelIndex + 3] = 0;
    queue[tail++] = index;
    removed += 1;
  };

  for (let x = 0; x < width; x += 1) {
    add(x);
    add((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y += 1) {
    add(y * width);
    add(y * width + width - 1);
  }
  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    if (x > 0) add(index - 1);
    if (x < width - 1) add(index + 1);
    if (index >= width) add(index - width);
    if (index < width * (height - 1)) add(index + width);
  }

  if (removed < width * height * 0.03 || removed > width * height * 0.72) return false;
  context.putImageData(image, 0, 0);
  return true;
}

export async function processProfilePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPEG, PNG, or WebP photo.');
  }
  if (file.size > 5 * 1024 * 1024) throw new Error('Profile photos must be 5 MB or smaller.');

  const image = await createImageBitmap(file);
  const size = 400;
  const cropSize = Math.min(image.width, image.height);
  const cropX = (image.width - cropSize) / 2;
  // Bias a portrait crop upward so the face sits near the visual center.
  const cropY = (image.height - cropSize) * 0.22;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Photo processing is not available in this browser.');
  context.drawImage(image, cropX, cropY, cropSize, cropSize, 0, 0, size, size);
  image.close();
  const backgroundRemoved = removePlainEdgeBackground(context, size, size);
  return {
    dataUrl: canvas.toDataURL('image/webp', 0.86),
    backgroundRemoved,
  };
}
