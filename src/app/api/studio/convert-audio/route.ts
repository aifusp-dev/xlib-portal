import { NextRequest, NextResponse } from 'next/server';
import { convertToMonoOgg } from '@/lib/audio-convert';
import { MAX_UPLOAD_BYTES } from '@/lib/bridge';

const ALLOWED_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.flac'];

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'No se ha subido ningún fichero' }, { status: 400 });
        }
        if (!ALLOWED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext))) {
            return NextResponse.json({ error: 'Formato no soportado para conversión' }, { status: 400 });
        }
        if (file.size > MAX_UPLOAD_BYTES) {
            return NextResponse.json({ error: 'Fichero demasiado grande' }, { status: 413 });
        }

        const input = Buffer.from(await file.arrayBuffer());
        const ogg = await convertToMonoOgg(input);

        return new NextResponse(new Uint8Array(ogg), {
            headers: { 'Content-Type': 'audio/ogg' },
        });
    } catch (err) {
        console.error('[Studio] Conversión de audio fallida:', err);
        return NextResponse.json({ error: 'No se ha podido convertir el audio' }, { status: 500 });
    }
}
