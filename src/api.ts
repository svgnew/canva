const API_BASE = 'https://svg.new';

interface VectorizeResponse {
  id: string;
  svg: string;
  metadata: {
    width: number;
    height: number;
    colors: string[];
  };
}

interface RecolorResponse {
  svg: string;
}

interface SimplifyResponse {
  svg: string;
  colors_before: number;
  colors_after: number;
}

async function request<T>(
  endpoint: string,
  apiKey: string,
  body: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API error ${res.status}: ${text || res.statusText}`);
  }

  return res.json() as Promise<T>;
}

export async function vectorize(
  apiKey: string,
  imageBase64: string
): Promise<VectorizeResponse> {
  return request<VectorizeResponse>('/api/agent/vectorize', apiKey, {
    image: imageBase64,
  });
}

export async function recolor(
  apiKey: string,
  svg: string,
  colorMap: Record<string, string>
): Promise<RecolorResponse> {
  return request<RecolorResponse>('/api/agent/edit/recolor', apiKey, {
    svg,
    color_map: colorMap,
  });
}

export async function simplify(
  apiKey: string,
  svg: string,
  maxColors: number
): Promise<SimplifyResponse> {
  return request<SimplifyResponse>('/api/agent/edit/simplify', apiKey, {
    svg,
    max_colors: maxColors,
  });
}
