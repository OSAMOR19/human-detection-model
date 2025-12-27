import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
    const directoryPath = path.join(process.cwd(), 'public', 'detections');

    try {
        if (!fs.existsSync(directoryPath)) {
            return NextResponse.json({ files: [] });
        }

        const files = fs.readdirSync(directoryPath)
            .filter(file => file.endsWith('.jpg') || file.endsWith('.jpeg') || file.endsWith('.png'))
            .map(file => {
                const filePath = path.join(directoryPath, file);
                const stats = fs.statSync(filePath);

                let confidence = 0;
                try {
                    const nameWithoutExt = file.replace(/\.[^/.]+$/, "");
                    const parts = nameWithoutExt.split('_');
                    if (parts.length >= 3) {
                        const score = parseInt(parts[parts.length - 1], 10);
                        if (!isNaN(score)) confidence = score;
                    }
                } catch (e) {
                    // ignore parsing errors
                }

                return {
                    name: file,
                    time: stats.mtime,
                    path: `/detections/${file}`,
                    confidence
                };
            })
            .sort((a, b) => b.time.getTime() - a.time.getTime()); // Sort by newest first

        return NextResponse.json({ files });
    } catch (err) {
        console.error("Error reading detections directory:", err);
        return NextResponse.json({ error: 'Failed to read detections' }, { status: 500 });
    }
}
