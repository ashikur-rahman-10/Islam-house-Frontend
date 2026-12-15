// Shrinks a chosen photo before upload (max 1200 px on the long side, JPEG) so phone photos upload quickly.
// Resolves to base64 WITHOUT the "data:" prefix. Photos become JPEG with a white background; with keepAlpha (logos) PNG transparency is kept.
export const fileToUploadBase64 = (file, maxSide = 1200, quality = 0.85, keepAlpha = false) =>
    new Promise((resolve, reject) => {
        if (!file?.type?.startsWith("image/")) {
            reject(new Error("Please choose an image file (JPEG, PNG, WebP or GIF)."));
            return;
        }
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext("2d");
            if (!keepAlpha) {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve((keepAlpha ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", quality)).split(",")[1]);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Could not read this image. Try a different file."));
        };
        img.src = url;
    });
