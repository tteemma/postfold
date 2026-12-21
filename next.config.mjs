export default {
    distDir: process.env.POSTFOLD_E2E === '1' ? '.next/playwright' : '.next',
    output: 'standalone',
    devIndicators: false,
    experimental: { staleTimes: { dynamic: 60 } },
};
