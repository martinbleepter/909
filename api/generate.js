export const maxDuration = 60;
export const config = { runtime: 'nodejs' };

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { prompt, width, height, model, image } = req.body;
    const apiKey = process.env.POLLINATIONS_API_KEY;

    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    // Build the base URL
    const url = new URL(`https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}`);
    url.searchParams.append('width', width || 1024);
    url.searchParams.append('height', height || 1024);
    url.searchParams.append('model', model || 'flux');
    url.searchParams.append('nologo', 'true');
    url.searchParams.append('private', 'true');

    // If an image is uploaded, append it to the URL (Pollinations accepts Base64 data URIs)
    if (image) {
        url.searchParams.append('image', image);
    }

    try {
        const response = await fetch(url.toString(), {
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
