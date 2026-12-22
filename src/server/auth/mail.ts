import 'server-only';
import { mailConfig } from '../shared/config';
import { createTransport } from 'nodemailer';

/** Незашифрованный SMTP допускается только на loopback либо Mailpit при локальном HTTP. */
export async function sendRegistration(email: string, token: string | undefined, ru: boolean) {
    const { url, host, port, local, from, auth } = mailConfig();
    url.pathname = '/confirm';
    if (token) url.hash = 'confirm=' + token;
    else url.pathname = '/';
    const subject = !token
        ? 'Postfold'
        : ru
          ? 'Подтвердите регистрацию в Postfold'
          : 'Confirm your Postfold registration';
    const text = !token
        ? ru
            ? 'Этот адрес уже зарегистрирован. Войдите в Postfold со своим паролем.'
            : 'This email is already registered. Sign in with your password.'
        : ru
          ? 'Введите пароль из заявки в течение 15 минут. Если вы не регистрировались, проигнорируйте письмо.'
          : 'Enter your original password within 15 minutes. Ignore this email if you did not sign up.';
    const transport = createTransport({
        host,
        port,
        secure: port === 465,
        requireTLS: !local && port !== 465,
        ignoreTLS: local,
        auth,
        connectionTimeout: 3000,
        greetingTimeout: 3000,
        socketTimeout: 5000,
    });
    for (let attempt = 0; ; attempt++) {
        try {
            await transport.sendMail({
                from,
                to: email,
                subject,
                text: text + '\n' + url.href,
                html: '<p>' + text + '</p><a href="' + url.href + '">' + subject + '</a>',
                textEncoding: 'quoted-printable',
            });
            return;
        } catch (error) {
            if (attempt || !(error instanceof Error && 'code' in error && error.code === 'ECONNECTION')) throw error;
        }
    }
}
