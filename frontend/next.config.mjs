/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "pub-3d56349a68674c5cb546882d82786234.r2.dev",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
