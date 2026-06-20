export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { category } = req.body;

  if (!category) {
    return res.status(400).json({ error: 'Category is required' });
  }

  const GROQ_API_KEY = process.env.GROQ_API_KEY;

  if (!GROQ_API_KEY) {
    return res.status(500).json({ error: 'Server configuration error' });
  }

  const prompt = `Generate exactly 10 multiple choice trivia questions about "${category}".
Mix difficulty levels. Make them genuinely interesting and challenging.

Return ONLY a valid JSON array, no markdown, no explanation, just the raw JSON:
[
  {
    "question": "Question here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct": 0,
    "fact": "One interesting fact about the correct answer."
  }
]

Rules:
- correct is the index 0-3 of the right answer
- All options must be plausible
- Facts must be accurate and interesting
- No duplicate questions`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 2000,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: 'You are a trivia expert. Always respond with valid JSON only, no other text.'
          },
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Groq API error');
    }

    let text = data.choices[0].message.content.trim();
    text = text.replace(/```json|```/g, '').trim();
    const questions = JSON.parse(text);

    return res.status(200).json({ questions });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to generate questions' });
  }
}
