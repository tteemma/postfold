export default {
  output: "standalone",
  devIndicators: false,
  // Reuse recently visited pages during client-side navigation.
  experimental: { staleTimes: { dynamic: 60 } },
};
