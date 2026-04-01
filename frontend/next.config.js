/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow direct Anthropic API calls from browser in dev
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
        ],
      },
    ]
  },
}

module.exports = nextConfig
