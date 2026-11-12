import { spawn } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';

/**
 * Convierte un buffer de audio (mp3, wav, etc. — cualquier cosa que ffmpeg sepa leer) a .ogg
 * mono (Vorbis). xBoomBox e ItemsAdder reproducen el sonido tal cual: subir un .mp3 estéreo sin
 * downmix deja el pitch/volumen descompensado en Minecraft (motor de sonido mono por canal).
 */
export async function convertToMonoOgg(input: Buffer): Promise<Buffer> {
    const tmpBase = path.join(os.tmpdir(), `audio-convert-${crypto.randomBytes(8).toString('hex')}`);
    const inPath = `${tmpBase}.in`;
    const outPath = `${tmpBase}.ogg`;

    await fs.writeFile(inPath, input);

    try {
        await new Promise<void>((resolve, reject) => {
            const ffmpeg = spawn('ffmpeg', [
                '-y',
                '-i', inPath,
                '-ac', '1',
                '-c:a', 'libvorbis',
                '-q:a', '5',
                outPath,
            ]);

            let stderr = '';
            ffmpeg.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
            ffmpeg.on('error', reject);
            ffmpeg.on('close', (code) => {
                if (code === 0) resolve();
                else reject(new Error(`ffmpeg salió con código ${code}: ${stderr.slice(-2000)}`));
            });
        });

        return await fs.readFile(outPath);
    } finally {
        await fs.unlink(inPath).catch(() => {});
        await fs.unlink(outPath).catch(() => {});
    }
}
