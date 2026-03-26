import { launchBrowserSession } from "@browser-brain/browser-worker";

export interface NetworkProbeMatch {
  url: string;
  status: number | null;
  method: string | null;
  requestBody: string | null;
  responseBody: string | null;
}

export interface NetworkProbeExchange {
  phase: "request" | "response";
  url: string;
  method: string | null;
  status: number | null;
  body: string | null;
}

export async function captureFirstMatchingNetworkResponse(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  matcher: RegExp,
  timeoutMs = 15000,
): Promise<NetworkProbeMatch | null> {
  return new Promise<NetworkProbeMatch | null>((resolve) => {
    const timeout = setTimeout(() => {
      page.off("response", onResponse);
      resolve(null);
    }, timeoutMs);

    const onResponse = async (response: {
      url: () => string;
      status: () => number;
      request: () => { method: () => string; postData: () => string | null };
      text: () => Promise<string>;
    }) => {
      const url = response.url();
      if (!matcher.test(url)) {
        return;
      }
      clearTimeout(timeout);
      page.off("response", onResponse);
      resolve({
        url,
        status: response.status?.() ?? null,
        method: response.request().method?.() ?? null,
        requestBody: response.request().postData?.() ?? null,
        responseBody: await response.text().catch(() => null),
      });
    };

    page.on("response", onResponse);
  });
}

export async function captureMatchingNetworkExchanges(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  matcher: RegExp,
  action: () => Promise<void>,
  settleMs = 8000,
): Promise<NetworkProbeExchange[]> {
  const exchanges: NetworkProbeExchange[] = [];

  const onRequest = (request: { url: () => string; method: () => string; postData: () => string | null }) => {
    const url = request.url();
    if (!matcher.test(url)) {
      return;
    }
    exchanges.push({
      phase: "request",
      url,
      method: request.method?.() ?? null,
      status: null,
      body: request.postData?.() ?? null,
    });
  };

  const onResponse = async (response: {
    url: () => string;
    status: () => number;
    request: () => { method: () => string };
    text: () => Promise<string>;
  }) => {
    const url = response.url();
    if (!matcher.test(url)) {
      return;
    }
    exchanges.push({
      phase: "response",
      url,
      method: response.request().method?.() ?? null,
      status: response.status?.() ?? null,
      body: await response.text().catch(() => null),
    });
  };

  page.on("request", onRequest);
  page.on("response", onResponse);
  try {
    await action();
    await page.waitForTimeout(settleMs);
  } finally {
    page.off("request", onRequest);
    page.off("response", onResponse);
  }

  return exchanges;
}
