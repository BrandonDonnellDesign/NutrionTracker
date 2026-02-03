/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  
  // Allow cross-origin requests in development for mobile testing
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
        ],
      },
    ];
  },
  
  // Development server configuration
  ...(process.env.NODE_ENV === 'development' && {
    // Allow access from any IP in development
    devIndicators: {
      buildActivity: false,
    },
  }),
};

export default nextConfig;
