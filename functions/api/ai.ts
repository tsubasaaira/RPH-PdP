interface Env { GEMINI_API_KEY: string; GEMINI_MODEL?: string }
interface PagesContext<E> { request: Request; env: E }\nexport const onRequestPost = async ({request,env}: PagesContext<Env>): Promise<Response> => {
  if (!env.GEMINI_API_KEY) return Response.json({error:'GEMINI_API_KEY belum ditetapkan dalam Cloudflare Pages Secrets.'},{status:503});
  try {
    const body = await request.json() as {prompt?:string;responseMimeType?:string};
    if (!body.prompt || body.prompt.length>30000) return Response.json({error:'Prompt kosong atau terlalu panjang.'},{status:400});
    const model=env.GEMINI_MODEL||'gemini-2.0-flash';
    const generationConfig:Record<string,unknown>={temperature:0.35};
    if(body.responseMimeType==='application/json') generationConfig.responseMimeType='application/json';
    const url=`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
    const upstream=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:body.prompt}]}],generationConfig})});
    const data=await upstream.json() as any;
    if(!upstream.ok) return Response.json({error:data?.error?.message||'Ralat Gemini API.'},{status:upstream.status});
    const text=data?.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||'').join('')||'';
    return Response.json({text,candidates:data.candidates});
  } catch { return Response.json({error:'Permintaan AI tidak dapat diproses.'},{status:500}); }
};
