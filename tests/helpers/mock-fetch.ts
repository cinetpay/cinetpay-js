type MockResponse = {
  status?: number
  body: unknown
}

type MockRoute = {
  method: string
  path: string
  response: MockResponse
}

export function createMockFetch(routes: MockRoute[]) {
  return async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const method = init?.method ?? 'GET'

    const route = routes.find(
      (r) => method === r.method && url.includes(r.path),
    )

    if (!route) {
      return new Response(
        JSON.stringify({ code: 404, status: 'NOT_FOUND', description: 'Not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } },
      )
    }

    return new Response(JSON.stringify(route.response.body), {
      status: route.response.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
