import { Middleware } from 'telegraf';

import { BotContext } from '../bot';
import { MembersService } from './members.service';

/**
 * Registers randomizer services into the bot context.
 */
export const servicesCtx = (): Middleware<BotContext> => async (ctx, next) => {
    Object.defineProperty(ctx, 'members', { value: new MembersService(ctx.firestore) });
    return next();
};
