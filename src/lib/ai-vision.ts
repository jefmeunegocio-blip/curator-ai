// Motor de Visão Computacional Nativo (Rodando no próprio navegador!)

// 1. Detecção de Desfoque (Blur)
// Utiliza a técnica de "Variância do Laplaciano" (Filtro passa-alta para detectar bordas)
export async function detectBlur(imageSrc: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = imageSrc;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(false);

      // Reduzimos o tamanho para o processamento matemático ser instantâneo
      const maxDim = 300;
      let width = img.width;
      let height = img.height;
      if (width > height) {
        if (width > maxDim) {
          height *= maxDim / width;
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width *= maxDim / height;
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);

      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // Converter para tons de cinza (Grayscale)
      const gray = new Uint8Array(width * height);
      for (let i = 0; i < data.length; i += 4) {
        gray[i / 4] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      }

      // Aplicar Kernel Laplaciano para extrair as bordas
      const laplacian = new Int32Array(width * height);
      let sum = 0;
      let validPixels = 0;

      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x;
          const val = 
             gray[(y - 1) * width + x] + 
             gray[(y + 1) * width + x] + 
             gray[y * width + (x - 1)] + 
             gray[y * width + (x + 1)] - 
             4 * gray[idx];
          
          laplacian[idx] = val;
          sum += val;
          validPixels++;
        }
      }

      // Calcular a variância das bordas
      const mean = sum / validPixels;
      let sqSum = 0;
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x;
          const diff = laplacian[idx] - mean;
          sqSum += diff * diff;
        }
      }

      const variance = sqSum / validPixels;
      
      // Limiar de desfoque. Fotos muito borradas têm poucas bordas (variância menor que 100~150)
      resolve(variance < 150); 
    };
    img.onerror = () => resolve(false);
  });
}

// 2. Detecção de Fotos Duplicadas (dHash - Difference Hash)
// Transforma a foto numa assinatura digital baseada em contrastes de luz
export async function computeDHash(imageSrc: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = imageSrc;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve("");

      // Reduz absurdamente a foto para 9x8 pixels (apenas para comparar a "alma" da foto)
      canvas.width = 9;
      canvas.height = 8;
      ctx.drawImage(img, 0, 0, 9, 8);

      const imageData = ctx.getImageData(0, 0, 9, 8);
      const data = imageData.data;

      const gray = new Uint8Array(9 * 8);
      for (let i = 0; i < data.length; i += 4) {
        gray[i / 4] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      }

      let hash = "";
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const left = gray[y * 9 + x];
          const right = gray[y * 9 + x + 1];
          hash += left > right ? "1" : "0";
        }
      }
      resolve(hash);
    };
    img.onerror = () => resolve("");
  });
}

// Calcula o quão parecidas são duas fotos
export function hammingDistance(hash1: string, hash2: string): number {
  if (hash1.length !== hash2.length || hash1.length === 0) return 999;
  let dist = 0;
  for (let i = 0; i < hash1.length; i++) {
    if (hash1[i] !== hash2[i]) dist++;
  }
  return dist;
}

// 3. Detecção de Foto Subexposta (Muito Escura)
export async function detectUnderexposed(imageSrc: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = imageSrc;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(false);

      const maxDim = 100; 
      canvas.width = maxDim;
      canvas.height = maxDim;
      ctx.drawImage(img, 0, 0, maxDim, maxDim);

      const imageData = ctx.getImageData(0, 0, maxDim, maxDim);
      const data = imageData.data;

      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        // Luminância (brilho percebido pelo olho humano)
        sum += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      }
      const avgBrightness = sum / (maxDim * maxDim);
      
      // Se a média for muito baixa (escuridão total ou quase), marca como ruim
      resolve(avgBrightness < 30);
    };
    img.onerror = () => resolve(false);
  });
}
