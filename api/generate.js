export default async function handler(req, res) {
    // 1. Only allow POST requests
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { prompt, width, height, model } = req.body;
    
    // 2. Read the secret key from Vercel Environment Variables
    const apiKey = process.env.POLLINATIONS_API_KEY;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    // 3. Construct the secure URL
    const seed = Math.floor(Math.random() * 1000000);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&nologo=true&private=true&enhance=true&model=${model}&seed=${seed}&token=${apiKey}`;

    try {
        // 4. Fetch the image from Pollinations
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Pollinations API error: ${response.status}`);
        }

        // 5. Send the image binary back to your frontend
        res.setHeader('Content-Type', response.headers.get('content-type') || 'image/jpeg');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        
        const arrayBuffer = await response.arrayBuffer();
        res.status(200).send(Buffer.from(arrayBuffer));

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to generate image' });
    }
}
