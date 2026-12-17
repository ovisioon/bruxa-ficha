/**
 * Cloudinary upload helpers for Eclipse RPG character portraits.
 * Uses unsigned upload with NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.
 */

export const MAX_RETRATO_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_RETRATO_DIMENSION = 800; // max longest side in px
export const RETRATO_WEBP_QUALITY = 0.85;
export const RETRATO_JPEG_QUALITY = 0.85;

export interface ValidacaoArquivo {
  ok: boolean;
  motivo?: string;
}

export interface UploadProgresso {
  carregado: number;
  total: number;
  porcentagem: number;
}

export interface UploadResultado {
  ok: boolean;
  secure_url?: string;
  public_id?: string;
  erro?: string;
}

/**
 * Valida arquivo de retrato (tipo MIME imagem, máx 5 MB).
 */
export function validarArquivoRetrato(file: File): ValidacaoArquivo {
  if (!file.type.startsWith("image/")) {
    return { ok: false, motivo: "Selecione um arquivo de imagem válido (JPG, PNG, WebP...)." };
  }
  if (file.size > MAX_RETRATO_BYTES) {
    return { ok: false, motivo: `A imagem deve ter no máximo ${MAX_RETRATO_BYTES / 1024 / 1024} MB.` };
  }
  return { ok: true };
}

/**
 * Redimensiona imagem via canvas: lado maior ≤ maxDimension.
 * Tenta WebP (quality), cai para JPEG se WebP não suportado.
 * Retorna Blob da imagem redimensionada.
 */
export function downscaleImagem(
  file: File,
  maxDimension = MAX_RETRATO_DIMENSION,
  webpQuality = RETRATO_WEBP_QUALITY,
  jpegQuality = RETRATO_JPEG_QUALITY
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Falha ao carregar imagem para redimensionamento."));
    };
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      // Libera o object URL assim que a imagem decodifica (não vazar memória).
      URL.revokeObjectURL(objectUrl);
      const { width, height } = img;
      let novoWidth = width;
      let novoHeight = height;

      if (width > height) {
        if (width > maxDimension) {
          novoWidth = maxDimension;
          novoHeight = Math.round((height * maxDimension) / width);
        }
      } else {
        if (height > maxDimension) {
          novoHeight = maxDimension;
          novoWidth = Math.round((width * maxDimension) / height);
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = novoWidth;
      canvas.height = novoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D context não disponível."));
        return;
      }
      ctx.drawImage(img, 0, 0, novoWidth, novoHeight);

      // Tenta WebP primeiro
      canvas.toBlob(
        (blob) => {
          if (blob && blob.type === "image/webp") {
            resolve(blob);
            return;
          }
          // Fallback JPEG
          canvas.toBlob(
            (blobJpeg) => {
              if (blobJpeg) resolve(blobJpeg);
              else reject(new Error("Falha ao codificar imagem."));
            },
            "image/jpeg",
            jpegQuality
          );
        },
        "image/webp",
        webpQuality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Falha ao carregar imagem para redimensionamento."));
    };
    img.src = objectUrl;
  });
}

/**
 * Verifica se as variáveis de ambiente do Cloudinary estão presentes.
 */
function obterConfigCloudinary(): { cloudName: string; uploadPreset: string } | null {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) return null;
  return { cloudName, uploadPreset };
}

/**
 * Upload de retrato para Cloudinary via unsigned upload preset.
 * Usa XMLHttpRequest para expor progresso de upload.
 * Retorna secure_url do resultado.
 */
export function uploadRetratoCloudinary(
  file: Blob,
  onProgress?: (prog: UploadProgresso) => void
): Promise<UploadResultado> {
  const config = obterConfigCloudinary();
  if (!config) {
    return Promise.resolve({
      ok: false,
      erro: "Configuração de upload ausente (NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME / NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET).",
    });
  }

  const { cloudName, uploadPreset } = config;
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  // Nome de arquivo coerente com o tipo real do blob (evita .webp em JPEG/PNG).
  const extensao =
    file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";

  const formData = new FormData();
  formData.append("file", file, `retrato.${extensao}`);
  formData.append("upload_preset", uploadPreset);
  // opcional: tags, folder, context, etc.
  formData.append("folder", "eclipse-rpg/retratos");
  formData.append("context", `alt=retrato-personagem|origem=web`);

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress({
          carregado: evt.loaded,
          total: evt.total,
          porcentagem: Math.round((evt.loaded / evt.total) * 100),
        });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const resp = JSON.parse(xhr.responseText);
          if (resp.secure_url) {
            resolve({ ok: true, secure_url: resp.secure_url, public_id: resp.public_id });
          } else {
            resolve({ ok: false, erro: "Resposta do Cloudinary sem secure_url." });
          }
        } catch {
          resolve({ ok: false, erro: "Resposta inválida do Cloudinary." });
        }
      } else {
        let msg = `Erro no upload (HTTP ${xhr.status}).`;
        try {
          const err = JSON.parse(xhr.responseText);
          if (err.error?.message) msg += ` ${err.error.message}`;
        } catch {}
        resolve({ ok: false, erro: msg });
      }
    };

    xhr.onerror = () => {
      resolve({ ok: false, erro: "Erro de rede ao enviar a imagem. Verifique sua conexão." });
    };

    xhr.ontimeout = () => {
      resolve({ ok: false, erro: "Tempo de upload esgotado. Tente novamente." });
    };

    xhr.timeout = 120_000; // 2 min
    xhr.send(formData);
  });
}
