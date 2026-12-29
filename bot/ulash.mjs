// Ботни сайтга (Vercel) улашга тайёрлаш: node bot/ulash.mjs. Токен файлга ёзилмайди.
import { askToken, must, findSeller } from './umumiy.mjs';
const T = await askToken(), me = await must(T, 'getMe');
if ((await must(T, 'getWebhookInfo')).url) { console.log(`@${me.username} allaqachon ulangan. ID kerak bo‘lsa, botga /id deb yozing.`); process.exit(0); }
const id = await findSeller(T, me.username); await must(T, 'sendMessage', { chat_id: id, text: 'Siz sotuvchi sifatida tanildingiz. Endi sozlamalarni Vercel’ga qo‘ying.' });
console.log(`Tayyor. Vercel’da ikkita sozlama qo‘shing:\n\n  TELEGRAM_BOT_TOKEN  =  BotFather bergan token\n  TELEGRAM_ADMIN_ID   =  ${id}\n`);
