export const onRequest: PagesFunction<{ STANZE: Fetcher }> = ({ request, env }) => env.STANZE.fetch(request);
