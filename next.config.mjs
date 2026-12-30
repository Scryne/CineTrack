/** @type {import('next').NextConfig} */
const nextConfig = {
    productionBrowserSourceMaps: false,
    compiler: {
        removeConsole: process.env.NODE_ENV === 'production'
            ? { exclude: ['error'] }
            : false,
    },
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [
                    {
                        key: "X-Frame-Options",
                        value: "SAMEORIGIN",
                    },
                    {
                        key: "X-Content-Type-Options",
                        value: "nosniff",
                    },
                    {
                        key: "X-DNS-Prefetch-Control",
                        value: "on",
                    },
                    {
                        key: "Referrer-Policy",
                        value: "strict-origin-when-cross-origin",
                    },
                ],
            },
        ];
    },
    // Afişler TMDB'nin hazır boylarından gelir (lib/imageLoader.ts); Vercel'in görsel iyileştirme kotası harcanmaz.
    images: {
        loader: 'custom',
        loaderFile: './lib/imageLoader.ts',
        deviceSizes: [500, 780, 1280],
        imageSizes: [92, 154, 185, 342],
    },
    async redirects() {
        return [
            {
                source: "/liste",
                destination: "/koleksiyon",
                permanent: true,
            },
            {
                source: "/izlendi",
                destination: "/koleksiyon?sekme=izlenen",
                permanent: true,
            },
        ];
    },
};

export default nextConfig;
