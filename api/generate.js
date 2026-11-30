export const maxDuration = 60;
export const config = { runtime: 'nodejs' };

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { prompt, width, height, model, image } = req.body;
    const apiKey = process.env.POLLINATIONS_API_KEY;

    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    const params = new URLSearchParams({
        width: width || 1024,
        height: height || 1024,
        // If an image is provided, force the 'kontext' model for editing
        model: image ? 'kontext' : (model || 'flux'),
        nologo: 'true',
        private: 'true'
    });

    // If there's a reference image, add it to the request
    if (image) {
        params.append('image', image);
    }

    const url = `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}?${params.toString()}`;

    try {
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Pollinations error ${response.status}: ${errText}`);
        }

        res.setHeader('Content-Type', response.headers.get('content-type') || 'image/jpeg');
        res.setHeader('Cache-Control', 'no-cache');
        
        const arrayBuffer = await response.arrayBuffer();
        res.status(200).send(Buffer.from(arrayBuffer));

    } catch (error) {
        console.error("Backend Error:", error.message);
        res.status(500).json({ error: 'Failed to generate image' });
    }
}
