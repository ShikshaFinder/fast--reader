import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { question } = await request.json();

    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { error: 'Question is required' },
        { status: 400 }
      );
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;

    if (!accountId || !apiToken) {
      return NextResponse.json(
        { error: 'Cloudflare credentials not configured' },
        { status: 500 }
      );
    }

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/responses`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiToken}`,
        },
        body: JSON.stringify({
          model: '@cf/openai/gpt-oss-120b',
          input: `${question}\n\nSTRICT INSTRUCTIONS: Provide a comprehensive but concise answer covering all key topics in short. Output MUST be PLAIN TEXT ONLY. DO NOT use Markdown, no bolding, no headers, no bullet points, no code blocks. Just natural paragraphs.`,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Cloudflare API error:', errorText);
      return NextResponse.json(
        { error: 'Failed to get AI response' },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('Cloudflare API response:', JSON.stringify(data, null, 2));

    // Extract the response text from Cloudflare's response structure
    // Try various possible response formats
    let answer: string;

    if (typeof data === 'string') {
      answer = data;
    } else if (data.output && Array.isArray(data.output)) {
      // Cloudflare's structure: output[] -> look for type: "message" -> content[] -> look for type: "output_text" -> text
      answer = '';
      for (const outputItem of data.output) {
        if (outputItem.type === 'message' && outputItem.content && Array.isArray(outputItem.content)) {
          for (const contentItem of outputItem.content) {
            if (contentItem.type === 'output_text' && contentItem.text) {
              answer = contentItem.text;
              break;
            }
          }
        }
        if (answer) break;
      }
      if (!answer) answer = 'Unable to parse AI response';
    } else if (data.result?.response) {
      answer = String(data.result.response);
    } else {
      // Fallback: stringify the whole response
      answer = JSON.stringify(data);
    }

    return NextResponse.json({ answer });
  } catch (error) {
    console.error('API route error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
