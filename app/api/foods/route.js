import { NextResponse } from 'next/server';

const OPEN_FOOD_FACTS = 'https://world.openfoodfacts.org';
const REQUEST_TIMEOUT_MS = 15_000;

export async function GET(request) {
  const barcode = request.nextUrl.searchParams.get('barcode');
  let targetUrl;

  if (barcode) {
    if (!/^\d{6,18}$/.test(barcode)) {
      return NextResponse.json({ error: 'Invalid barcode' }, { status: 400 });
    }
    targetUrl = new URL(`/api/v0/product/${barcode}.json`, OPEN_FOOD_FACTS);
  } else {
    const query = request.nextUrl.searchParams.get('search_terms')?.trim();
    if (!query) {
      return NextResponse.json({ error: 'A search term is required' }, { status: 400 });
    }

    targetUrl = new URL('/cgi/search.pl', OPEN_FOOD_FACTS);
    for (const [key, value] of request.nextUrl.searchParams.entries()) {
      if (key !== 'barcode') targetUrl.searchParams.set(key, value);
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Nourish/1.0 (nutrition tracking application)'
      },
      next: { revalidate: 300 }
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Food database request failed' },
        { status: response.status }
      );
    }

    return NextResponse.json(await response.json(), {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' }
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'AbortError';
    return NextResponse.json(
      { error: timedOut ? 'Food database request timed out' : 'Food database is unavailable' },
      { status: timedOut ? 504 : 503 }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
