export const maxDuration = 60;
export const config = { runtime: 'nodejs' };

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { prompt, width, height, model } = req.body;
    const apiKey = process.env.POLLINATIONS_API_KEY;

    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    // 1. Build the request using the NEW gen.pollinations.ai gateway
    const params = new URLSearchParams({
        width: width || 1024,
        height: height || 1024,
        model: model || 'flux',
        nologo: 'true',
        private: 'true'
    });

    const url = `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}?${params.toString()}`;

    try {
        // 2. Fetch with the secret key in the Authorization header
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${apiKey}`
            }
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Pollinations error ${response.status}: ${errText}`);
        }

        // 3. Stream the binary image back to the frontend
        res.setHeader('Content-Type', response.headers.get('content-type') || 'image/jpeg');
        res.setHeader('Cache-Control', 'no-cache');
        
        const arrayBuffer = await response.arrayBuffer();
        res.status(200).send(Buffer.from(arrayBuffer));

    } catch (error) {
        console.error("Backend Error:", error.message);
        res.status(500).json({ error: 'Failed to generate image' });
    }
}
