interface Env {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await request.json() as {
      prompt?: string;
      responseMimeType?: string;
      apiKey?: string;
      model?: string;
    };

    if (!body.prompt || body.prompt.length > 30000) {
      return Response.json({ error: "Prompt kosong atau terlalu panjang." }, { status: 400 });
    }

    // Use the key entered in the user's private browser; Cloudflare secret is an optional fallback.
    const apiKey = body.apiKey?.trim() || env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "Gemini API Key belum dimasukkan. Sila isi di Tetapan Gemini AI." },
        { status: 400 }
      );
    }

    const model = (body.model || env.GEMINI_MODEL || "gemini-2.0-flash").trim();
    const generationConfig: Record<string, unknown> = { temperature: 0.35 };
    if (body.responseMimeType === "application/json") {
      generationConfig.responseMimeType = "application/json";
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: body.prompt }] }],
        generationConfig
      })
    });

    const data: any = await response.json();
    if (!response.ok) {
      return Response.json(
        { error: data.error?.message || `Gemini API error (${response.status}).` },
        { status: response.status }
      );
    }

    const text = data.candidates?.[0]?.content?.parts?.map((part: any) => part.text || "").join("") || "";
    return Response.json({ text, candidates: data.candidates });
  } catch {
    return Response.json(
      { error: "Permintaan AI tidak dapat diproses. Sila cuba lagi." },
      { status: 500 }
    );
  }
};
