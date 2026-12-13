
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';

export async function createBackgroundProcessor(stream, mode, file) {

    const input = document.createElement('video');

    input.muted = true;
    input.playsInline = true;
    input.srcObject = stream;

    const canvas = document.createElement('canvas');

    canvas.width = 640;
    canvas.height = 360;

    const ctx = canvas.getContext('2d');

    const model = new SelfieSegmentation({
        locateFile: name =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/${name}`
    });

    let stopped = false;
    let frame = 0;
    let output;
    let bitmap;

    // Stop background processing
    const stop = () => {

        stopped = true;

        cancelAnimationFrame(frame);

        output?.getTracks().forEach(t => t.stop());

        input.pause();
        input.srcObject = null;

        bitmap?.close();

        Promise.resolve(model.close()).catch(console.error);
    };

    try {

        // Load custom background image
        if (mode === 'custom') {
            bitmap = await createImageBitmap(file);
        }

        await input.play();

        model.setOptions({
            modelSelection: 1
        });

        model.onResults(result => {

            if (stopped) return;

            const w = canvas.width;
            const h = canvas.height;

            ctx.save();

            ctx.clearRect(0, 0, w, h);

            // Separate person from background
            ctx.drawImage(
                result.segmentationMask,
                0, 0, w, h
            );

            ctx.globalCompositeOperation = 'source-in';

            ctx.drawImage(
                result.image,
                0, 0, w, h
            );

            ctx.globalCompositeOperation = 'destination-over';

            // Background blur
            if (mode === 'blur') {

                ctx.filter = 'blur(14px)';

                ctx.drawImage(
                    result.image,
                    -20,
                    -20,
                    w + 40,
                    h + 40
                );

            }

            // Custom background
            else if (bitmap) {

                const scale = Math.max(
                    w / bitmap.width,
                    h / bitmap.height
                );

                const bw = bitmap.width * scale;
                const bh = bitmap.height * scale;

                ctx.drawImage(
                    bitmap,
                    (w - bw) / 2,
                    (h - bh) / 2,
                    bw,
                    bh
                );

            }

            // Office and nature backgrounds
            else {

                const gradient = ctx.createLinearGradient(
                    0, 0, 0, h
                );

                gradient.addColorStop(
                    0,
                    mode === 'nature'
                        ? '#a5d8ed'
                        : '#dce4ed'
                );

                gradient.addColorStop(
                    1,
                    mode === 'nature'
                        ? '#315e42'
                        : '#777e89'
                );

                ctx.fillStyle = gradient;

                ctx.fillRect(0, 0, w, h);

                ctx.fillStyle =
                    mode === 'nature'
                        ? '#416b50'
                        : '#adb9c7';

                for (let i = 0; i < 5; i++) {

                    ctx.fillRect(
                        i * 145,
                        mode === 'nature'
                            ? 180 + i % 2 * 35
                            : 40,
                        110,
                        mode === 'nature'
                            ? 180
                            : 240
                    );

                }

            }

            ctx.restore();

        });

        await model.send({
            image: input
        });

        // Capture processed video at 20 FPS
        output = canvas.captureStream(20);

        let last = 0;

        const tick = async now => {

            if (stopped) return;

            if (now - last >= 50) {

                last = now;

                try {

                    await model.send({
                        image: input
                    });

                } catch (e) {

                    console.error(e);

                }

            }

            if (!stopped) {
                frame = requestAnimationFrame(tick);
            }

        };

        frame = requestAnimationFrame(tick);

        return {
            track: output.getVideoTracks()[0],
            stop
        };

    } catch (error) {

        stop();

        throw error;

    }

}
