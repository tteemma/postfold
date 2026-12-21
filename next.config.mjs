import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/app/_i18n/request.ts');

export default withNextIntl({
    distDir: process.env.POSTFOLD_E2E === '1' ? '.next/playwright' : '.next',
    output: 'standalone',
    devIndicators: false,
    experimental: { staleTimes: { dynamic: 60 } },
});
