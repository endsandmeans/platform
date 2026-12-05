export default {
  sassOptions: { quietDeps: true, silenceDeprecations: ["import"] },
  logging: { incomingRequests: { ignore: [/^\/api\/v1\/watch(?:[/?]|$)/] } },
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
