import type { Config } from 'https://edge.netlify.com'
import { robotsTxt } from '../lib/seo.ts'
export default (req: Request) => new Response(robotsTxt(new URL(req.url).origin), { headers: { 'content-type': 'text/plain; charset=utf-8' } })
export const config: Config = { path: '/robots.txt' }
