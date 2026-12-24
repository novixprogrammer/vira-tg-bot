export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).send('Vira Bot is running');
  }

  const TOKEN = (process.env.BOT_TOKEN || '').trim();
  const STORAGE_CHANNEL_ID = (process.env.STORAGE_CHANNEL_ID || '').trim();
  const APK_MESSAGE_ID = (process.env.APK_MESSAGE_ID || '').trim();
  const PUBLIC_CHANNEL = (process.env.PUBLIC_CHANNEL || '').trim();

  const body = req.body || {};
  const message = body.message;
  const callback = body.callback_query;

  const chatId = message?.chat?.id || callback?.message?.chat?.id;
  const userId = message?.from?.id || callback?.from?.id;

  if (!chatId || !TOKEN) return res.status(200).send('OK');

  const tgApi = async (method, payload) => {
    const base = 'https://' + 'api.telegram.org/bot' + TOKEN + '/' + method;
    const r = await fetch(base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return r.json();
  };

  const checkSub = async () => {
    if (!PUBLIC_CHANNEL) return true;
    const data = await tgApi('getChatMember', {
      chat_id: PUBLIC_CHANNEL,
      user_id: userId,
    });
    const status = data?.result?.status;
    return ['member', 'administrator', 'creator'].includes(status);
  };

  if (callback?.data === 'check_sub') {
    await tgApi('answerCallbackQuery', { callback_query_id: callback.id });
    const isSub = await checkSub();
    if (!isSub) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '❌ Подписка пока не найдена. Подпишись на канал и нажми кнопку ещё раз!',
      });
      return res.status(200).send('OK');
    }
    await tgApi('copyMessage', {
      chat_id: chatId,
      from_chat_id: STORAGE_CHANNEL_ID,
      message_id: Number(APK_MESSAGE_ID),
    });
    return res.status(200).send('OK');
  }

  if (message?.text === '/start') {
    const isSub = await checkSub();
    if (!isSub) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: `👋 Привет! Я выдам тебе актуальный **Vira.apk** (ИИ-студия для создания вирусных видео с телефона).\n\nЧтобы забрать файл бесплатно, подпишись на наш канал: ${PUBLIC_CHANNEL}`,
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: [
            [{ text: '📢 Подписаться на канал', url: 'https://' + 't.me/' + PUBLIC_CHANNEL.replace('@', '') }],
            [{ text: '✅ Я подписался — скачать Vira.apk', callback_data: 'check_sub' }],
          ],
        },
      });
      return res.status(200).send('OK');
    }

    await tgApi('sendMessage', {
      chat_id: chatId,
      text: '🚀 Отправляю актуальную версию **Vira.apk**...',
      parse_mode: 'Markdown',
    });

    await tgApi('copyMessage', {
      chat_id: chatId,
      from_chat_id: STORAGE_CHANNEL_ID,
      message_id: Number(APK_MESSAGE_ID),
    });
  }

  return res.status(200).send('OK');
}
