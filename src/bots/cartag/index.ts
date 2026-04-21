import { Bot, initBot } from './bot';
import { onCommand, onPhoto, onText } from './commands';
import { Logger } from '../../logger';

/**
 * Creates and fully configures the Cartag bot instance.
 * Call once at module scope for warm-instance reuse.
 */
export const createCartagBot = (logger: Logger): Bot => {
    const bot = initBot();

    bot.catch(async (err, ctx) => {
        await logger.error('Unhandled bot error', err, {
            updateType: ctx.updateType,
            chatId: ctx.chat?.id ?? null,
            userId: ctx.from?.id ?? null,
            update: ctx.update,
        });
    });

    onCommand(bot);
    onPhoto(bot);
    onText(bot);
    return bot;
};
