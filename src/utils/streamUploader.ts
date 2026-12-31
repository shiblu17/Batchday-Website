/**
 * Stream Uploader for JU 52nd Batch Day Live Stream
 * - Photos: ImgBB API (Fast, Free, Unlimited image hosting)
 * - Videos: Telegram Bot Storage (Fast, Free, 45s reels up to 20MB directly to @JU52ReelsVault)
 */

import {
  formatCloudinaryVideoUrl,
  uploadReelToCloudinaryPool,
} from "./cloudinaryReelsService";

export { formatCloudinaryVideoUrl, uploadReelToCloudinaryPool };

export const TELEGRAM_BOT_TOKEN =
  import.meta.env.VITE_TELEGRAM_BOT_TOKEN || "";

export const TELEGRAM_CHAT_ID =
  import.meta.env.VITE_TELEGRAM_CHAT_ID || "-1003827033172";

export const IMGBB_API_KEY =
  import.meta.env.VITE_IMGBB_API_KEY || "85164bf284c589b1ac8c2f2408fdc3f5";

export const CLOUDFLARE_REELS_PROXY =
  import.meta.env.VITE_CLOUDFLARE_REELS_PROXY ||
  "https://ju52-reels-cdn.atiquzzaman116592.workers.dev";

/**
 * Routes Video URLs through high-speed Cloudinary or Cloudflare Edge Cache
 */
export function formatVideoStreamingUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  if (rawUrl.includes("res.cloudinary.com")) {
    return formatCloudinaryVideoUrl(rawUrl);
  }
  if (CLOUDFLARE_REELS_PROXY && rawUrl.includes("api.telegram.org/file/")) {
    return rawUrl.replace(
      "https://api.telegram.org",
      CLOUDFLARE_REELS_PROXY.replace(/\/+$/, "")
    );
  }
  return rawUrl;
}

export interface UploadProgress {
  percent: number;
  stage: "validating" | "compressing" | "uploading" | "processing" | "done" | "error";
  message: string;
}

/**
 * Checks video duration (max 45 seconds)
 */
export async function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    const objectUrl = URL.createObjectURL(file);
    video.src = objectUrl;

    video.onloadedmetadata = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(video.duration);
    };

    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("ভিডিও ফাইলটি পড়া সম্ভব হয়নি। সঠিক MP4 বা WebM ফাইল দিন।"));
    };
  });
}

/**
 * Generates an instant lightweight first-frame JPEG thumbnail from video File
 */
export async function generateVideoThumbnail(file: File): Promise<string> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    const objectUrl = URL.createObjectURL(file);
    video.src = objectUrl;

    video.onloadeddata = () => {
      video.currentTime = 0.05;
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        const maxW = 400;
        let w = video.videoWidth || 360;
        let h = video.videoHeight || 640;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          URL.revokeObjectURL(objectUrl);
          resolve(dataUrl);
          return;
        }
      } catch {}
      URL.revokeObjectURL(objectUrl);
      resolve("");
    };

    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve("");
    };
  });
}

/**
 * Automatic Client-Side Video Compressor using HTML5 Canvas & MediaRecorder
 * Scales resolution to 720p and optimizes bitrate to ~2.2 Mbps
 * Shrinks heavy 40MB-100MB videos down to 8-15MB!
 */
export async function compressVideoInBrowser(
  file: File,
  onProgress?: (percent: number) => void
): Promise<File> {
  // If already lightweight (under 4.5MB), no compression needed
  if (file.size <= 4.5 * 1024 * 1024) {
    return file;
  }

  if (typeof window === "undefined" || !window.MediaRecorder) {
    throw new Error(
      "আপনার ব্রাউজারে ভিডিও কম্প্রেশন সমর্থন করে না। দয়া করে ২০ MB-র নিচের সাইজ সিলেক্ট করুন।"
    );
  }

  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      let width = video.videoWidth || 720;
      let height = video.videoHeight || 1280;
      const maxDim = 1280;

      // Scale down large 1080p/4K dimensions to 720p (1280px height for portrait)
      if (height > width && height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      } else if (width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      }

      width = width % 2 === 0 ? width : width - 1;
      height = height % 2 === 0 ? height : height - 1;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        URL.revokeObjectURL(video.src);
        reject(new Error("ক্যানভাস কনটেক্সট তৈরি ব্যর্থ হয়েছে"));
        return;
      }

      const stream = canvas.captureStream(30);

      // Try capturing audio track if available
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          const audioCtx = new AudioContextClass();
          const source = audioCtx.createMediaElementSource(video);
          const dest = audioCtx.createMediaStreamDestination();
          source.connect(dest);
          const audioTrack = dest.stream.getAudioTracks()[0];
          if (audioTrack) {
            stream.addTrack(audioTrack);
          }
        }
      } catch {
        // Audio capture fallback
      }

      let mimeType = "video/webm;codecs=vp8";
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        if (MediaRecorder.isTypeSupported("video/mp4")) {
          mimeType = "video/mp4";
        } else if (MediaRecorder.isTypeSupported("video/webm")) {
          mimeType = "video/webm";
        }
      }

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 1_600_000, // 1.6 Mbps target bitrate (~3.5MB for 20s, ~6MB for 30s)
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        URL.revokeObjectURL(video.src);
        const blob = new Blob(chunks, { type: mimeType });
        const compressedFile = new File(
          [blob],
          file.name.replace(/\.[^/.]+$/, "") + (mimeType.includes("mp4") ? ".mp4" : ".webm"),
          { type: mimeType }
        );
        resolve(compressedFile);
      };

      let animId: number;
      const drawFrame = () => {
        if (!video.paused && !video.ended) {
          ctx.drawImage(video, 0, 0, width, height);
          animId = requestAnimationFrame(drawFrame);
        }
      };

      video.ontimeupdate = () => {
        if (onProgress && video.duration > 0) {
          const p = Math.min(99, Math.round((video.currentTime / video.duration) * 100));
          onProgress(p);
        }
      };

      video.onended = () => {
        cancelAnimationFrame(animId);
        recorder.stop();
      };

      video.onerror = () => {
        cancelAnimationFrame(animId);
        URL.revokeObjectURL(video.src);
        reject(new Error("কম্প্রেশন প্রক্রিয়ায় সমস্যা হয়েছে।"));
      };

      recorder.start();
      video.playbackRate = 2.0; // 2x playback speed to compress in half the time
      video.play().then(() => {
        drawFrame();
      }).catch((err) => {
        URL.revokeObjectURL(video.src);
        reject(new Error("ভিডিও কম্প্রেশন শুরু হতে বাধা পেয়েছে: " + err.message));
      });
    };
  });
}

/**
 * Validates a video file duration (max 45 seconds)
 */
export async function validateVideoFile(file: File): Promise<{ duration: number; needsCompression: boolean }> {
  const duration = await getVideoDuration(file);
  if (duration > 45.5) {
    throw new Error(
      `ভিডিওর দৈর্ঘ্য সর্বোচ্চ ৪৫ সেকেন্ড হতে পারবে! (বর্তমান: ${Math.round(duration)} সেকেন্ড)`
    );
  }
  const needsCompression = file.size > 4.5 * 1024 * 1024;
  return { duration, needsCompression };
}

/**
 * Uploads a photo to ImgBB
 */
export async function uploadPhotoToImgBB(
  file: File,
  onProgress?: (progress: UploadProgress) => void
): Promise<{ url: string; thumbUrl?: string }> {
  if (onProgress) {
    onProgress({
      percent: 20,
      stage: "uploading",
      message: "ছবি ক্লাউডে আপলোড হচ্ছে...",
    });
  }

  const formData = new FormData();
  formData.append("image", file);

  const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`ছবি আপলোড ব্যর্থ হয়েছে (HTTP ${res.status})`);
  }

  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "ছবি আপলোড ব্যর্থ হয়েছে");
  }

  if (onProgress) {
    onProgress({
      percent: 100,
      stage: "done",
      message: "ছবি সফলভাবে আপলোড সম্পন্ন!",
    });
  }

  return {
    url: json.data.url,
    thumbUrl: json.data.thumb?.url || json.data.medium?.url || json.data.url,
  };
}

/**
 * Uploads a short reel video to Telegram Bot channel
 */
export async function uploadVideoToTelegram(
  file: File,
  captionText: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<{
  url: string;
  fileId: string;
  duration: number;
  telegramMessageId?: number;
}> {
  // 1. Validation
  if (onProgress) {
    onProgress({
      percent: 10,
      stage: "validating",
      message: "ভিডিওর দৈর্ঘ্য ও সাইজ যাচাই করা হচ্ছে...",
    });
  }

  const { duration } = await validateVideoFile(file);

  let fileToUpload = file;
  if (file.size > 4.5 * 1024 * 1024) {
    if (onProgress) {
      const initialMb = (file.size / (1024 * 1024)).toFixed(1);
      onProgress({
        percent: 12,
        stage: "compressing",
        message: `ভিডিও সাইজ ${initialMb} MB, এটি দ্রুত স্ট্রিমিংয়ের জন্য অপ্টিমাইজ করা হচ্ছে...`,
      });
    }
    try {
      fileToUpload = await compressVideoInBrowser(file, (p) => {
        if (onProgress) {
          onProgress({
            percent: Math.min(22, Math.round(12 + (p / 100) * 10)),
            stage: "compressing",
            message: `ভিডিও অপ্টিমাইজেশন চলছে (${p}%)...`,
          });
        }
      });
    } catch (compressErr) {
      console.warn("Client compression failed, using original:", compressErr);
      if (file.size <= 20 * 1024 * 1024) {
        fileToUpload = file;
      } else {
        throw new Error(
          "ভিডিও ফাইলটি ২০ MB-র বেশি এবং কম্প্রেশন সম্ভব হয়নি। দয়া করে একটু ছোট ভিডিও দিন।"
        );
      }
    }
  }

  // 2. Upload with XMLHttpRequest for real progress
  if (onProgress) {
    onProgress({
      percent: 25,
      stage: "uploading",
      message: "ভিডিও ক্লাউডে আপলোড হচ্ছে...",
    });
  }

  const formData = new FormData();
  if (TELEGRAM_CHAT_ID) {
    formData.append("chat_id", TELEGRAM_CHAT_ID);
  }
  formData.append("video", fileToUpload);
  formData.append("caption", captionText || "JU 52nd Batch Day Reel");
  formData.append("supports_streaming", "true");

  const sendVideoUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendVideo`;

  const uploadResult = await new Promise<any>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", sendVideoUrl);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        // Map 20% -> 85%
        const percent = Math.min(85, Math.round(20 + (e.loaded / e.total) * 65));
        onProgress({
          percent,
          stage: "uploading",
          message: `ভিডিও আপলোড হচ্ছে (${percent}%)...`,
        });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const res = JSON.parse(xhr.responseText);
          if (res.ok) {
            resolve(res.result);
          } else {
            reject(new Error(res.description || "ভিডিও সার্ভার এরর দিয়েছে।"));
          }
        } catch (err) {
          reject(new Error("রেসপন্স প্রসেস করা যায়নি।"));
        }
      } else {
        try {
          const res = JSON.parse(xhr.responseText);
          reject(new Error(res.description || `HTTP ${xhr.status} এরর`));
        } catch {
          reject(new Error(`ভিডিও আপলোডে সমস্যা (স্ট্যাটাস: ${xhr.status})`));
        }
      }
    };

    xhr.onerror = () => {
      reject(new Error("নেটওয়ার্ক সংযোগ বিঘ্নিত হয়েছে। ইন্টারনেট চেক করুন।"));
    };

    xhr.send(formData);
  });

  // Extract file_id from video, document, animation, or video_note
  const fileId =
    uploadResult.video?.file_id ||
    uploadResult.document?.file_id ||
    uploadResult.animation?.file_id ||
    uploadResult.video_note?.file_id;
  const messageId = uploadResult.message_id;

  if (!fileId) {
    console.error("Upload response missing file_id:", uploadResult);
    throw new Error("ভিডিও ফাইল প্রসেস করা সম্ভব হয়নি।");
  }

  // 3. Get direct file path
  if (onProgress) {
    onProgress({
      percent: 90,
      stage: "processing",
      message: "স্ট্রিমিং লিংক প্রস্তুত করা হচ্ছে...",
    });
  }

  const getFileUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`;
  const fileRes = await fetch(getFileUrl);
  const fileJson = await fileRes.json();

  if (!fileJson.ok || !fileJson.result?.file_path) {
    throw new Error(fileJson.description || "স্ট্রিমিং পাথ তৈরি করা সম্ভব হয়নি।");
  }

  const filePath = fileJson.result.file_path;
  const directStreamUrl = formatVideoStreamingUrl(
    `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${filePath}`
  );

  if (onProgress) {
    onProgress({
      percent: 100,
      stage: "done",
      message: "রিলস ভিডিও সফলভাবে আপলোড সম্পন্ন!",
    });
  }

  return {
    url: directStreamUrl,
    fileId,
    duration:
      uploadResult.video?.duration ||
      uploadResult.animation?.duration ||
      uploadResult.document?.duration ||
      duration,
    telegramMessageId: messageId,
  };
}

/**
 * Refreshes a Telegram file streaming URL using its persistent file_id
 */
export async function refreshTelegramFileUrl(fileId: string): Promise<string> {
  const getFileUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`;
  const res = await fetch(getFileUrl);
  const json = await res.json();
  if (json.ok && json.result?.file_path) {
    return formatVideoStreamingUrl(
      `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${json.result.file_path}`
    );
  }
  throw new Error("ফাইল রিফ্রেশ করা যায়নি");
}

/**
 * Smart Unified Reel Video Uploader:
 * 1. Primary: Cloudinary Multi-Account Pool (50GB, FastStart 720p, ~1.5MB)
 * 2. Automatic Failover: Telegram Bot Vault (if all Cloudinary accounts fail)
 */
export async function uploadReelVideo(
  file: File,
  captionText: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<{
  url: string;
  fileId: string;
  duration: number;
  provider: "cloudinary" | "telegram";
}> {
  // First, attempt Cloudinary high-speed streaming CDN pool
  try {
    const cld = await uploadReelToCloudinaryPool(file, onProgress);
    return {
      url: cld.url,
      fileId: cld.publicId,
      duration: cld.duration || 0,
      provider: "cloudinary",
    };
  } catch (cldErr) {
    if (!TELEGRAM_BOT_TOKEN) {
      throw cldErr instanceof Error
        ? cldErr
        : new Error("ভিডিও আপলোড সার্ভিস সাময়িকভাবে ব্যস্ত। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    }
    console.warn(
      "Cloudinary pool upload failed, falling back to Telegram Bot Vault:",
      cldErr
    );
    if (onProgress) {
      onProgress({
        percent: 15,
        stage: "uploading",
        message: "ব্যাকআপ ক্লাউডে ভিডিও আপলোড হচ্ছে...",
      });
    }
    const tg = await uploadVideoToTelegram(file, captionText, onProgress);
    return {
      url: tg.url,
      fileId: tg.fileId,
      duration: tg.duration,
      provider: "telegram",
    };
  }
}

