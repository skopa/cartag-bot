import { Telegraf } from 'telegraf';
import { defineString } from 'firebase-functions/params';

import { firestoreCtx, sessionCtx } from '../../middlewares';
import { Logger } from '../../logger';
import { Bot, BotContext } from './bot';

/**
 * Creates and configures the Fundraiser bot instance.
 */
export const createFundraiserBot = (logger: Logger): Bot => {
    const bot = new Telegraf<BotContext>(defineString('FUNDRAISER_BOT_TOKEN').value())
        .use(firestoreCtx())
        .use(sessionCtx());

    bot.catch(async (err, ctx) => {
        await logger.error('Unhandled bot error', err, {
            updateType: ctx.updateType,
            chatId: ctx.chat?.id ?? null,
            userId: ctx.from?.id ?? null,
            update: ctx.update,
        });
    });

    return bot;
};
