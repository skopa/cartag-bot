import { Telegraf } from 'telegraf';
import { defineString } from 'firebase-functions/params';

import { firestoreCtx, sessionCtx } from '../../middlewares';
import { Logger } from '../../logger';
import { Bot, BotContext } from './bot';
import { servicesCtx } from './services/middleware';
import { onRandom } from './commands';

/**
 * Creates and configures the Randomizer bot instance.
 */
export const createRandomizerBot = (logger: Logger): Bot => {
    const bot = new Telegraf<BotContext>(defineString('RANDOMIZER_BOT_TOKEN').value())
        .use(firestoreCtx())
        .use(sessionCtx())
        .use(servicesCtx());

    bot.catch(async (err, ctx) => {
        await logger.error('Unhandled bot error', err, {
            updateType: ctx.updateType,
            chatId: ctx.chat?.id ?? null,
            userId: ctx.from?.id ?? null,
            update: ctx.update,
        });
    });

    onRandom(bot);
    return bot;
};
