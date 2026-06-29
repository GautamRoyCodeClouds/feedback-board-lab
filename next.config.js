/** @type {import('next').NextConfig} */

if (!process.env.ADMIN_KEY) {
  throw new Error('ADMIN_KEY environment variable is required. Copy .env.example to .env.local and set it.');
}

const nextConfig = {};

module.exports = nextConfig;
