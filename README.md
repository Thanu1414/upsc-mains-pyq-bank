# UPSC Mains PYQ Bank

A responsive, frontend-only question bank for UPSC Mains GS and Psychology Optional questions. The included 15-question archive is **illustrative sample data**, not official UPSC questions. Replace it with verified questions before relying on it.

## Run locally

```bash
python -m http.server 8000
```

Open http://localhost:8000 (fetch needs HTTP, not file://).

## Deploy

Static site: publish the repo root on GitHub Pages, Netlify or Vercel (no build command).

## Adding real questions

Edit `questions.json` (UTF-8 JSON array). Schema:

```json
{
  "id": "gs2-2025-01",
  "year": 2025,
  "paper": "GS2",
  "section": "A",
  "question_text": "Question text verified from the source paper.",
  "marks": 10,
  "word_limit": 150,
  "subject": "Polity & Constitution",
  "topic": "Constitutional design",
  "subtopics": ["federalism"],
  "tags": ["static"],
  "is_repeated_theme": false
}
```

Allowed papers: GS1, GS2, GS3, GS4, PSY1, PSY2. `section` is A, B or null. Keep `id` unique and stable. Use the exact subject taxonomy:

- GS1: Indian Heritage & Culture, Modern History, Post-Independence India, World History, Indian Society, Geography
- GS2: Polity & Constitution, Governance, Social Justice, International Relations
- GS3: Economy, Agriculture, Science & Tech, Environment, Disaster Management, Internal Security
- GS4: Ethics Theory, Attitude & Aptitude, Emotional Intelligence, Probity & Governance, Case Studies
- PSY1: Foundations, Research Methods, Cognitive Processes, Motivation & Emotion, Personality, Intelligence, Thinking, Learning
- PSY2: Psychological Measurement, Mental Health, Social Psychology, Applied Areas

Keep topic labels consistent so the frequency chart and repeated themes work. Verify each question against the official paper.
