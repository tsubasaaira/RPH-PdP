
interface Env {
  GEMINI_API_KEY: string;
  GEMINI_MODEL?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.GEMINI_API_KEY) {
    return Response.json(
      { error: "GEMINI_API_KEY belum ditetapkan." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json() as {
      prompt?: string;
      responseMimeType?: string;
    };

    if (!body.prompt || body.prompt.length > 30000) {
      return Response.json(
        { error: "Prompt kosong atau terlalu panjang." },
        { status: 400 }
      );
    }

    const model = env.GEMINI_MODEL || "gemini-2.0-flash";

    const generationConfig: Record<string, unknown> = {
      temperature: 0.35
    };

    if (body.responseMimeType === "application/json") {
      generationConfig.responseMimeType = "application/json";
    }

    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: body.prompt }]
          }
        ],
        generationConfig
      })
    });

    const data: any = await response.json();

    if (!response.ok) {
      return Response.json(
        { error: data.error?.message || "Gemini API error." },
        { status: response.status }
      );
    }

    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((part: any) => part.text || "")
        .join("") || "";

    return Response.json({
      text,
      candidates: data.candidates
    });

  } catch (error) {
    return Response.json(
      { error: "Permintaan AI tidak dapat diproses." },
      { status: 500 }
    );
  }
};
